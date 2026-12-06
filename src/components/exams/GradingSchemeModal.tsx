/**
 * The Great Garden School OS - Grading Scheme Modal (Phase 11A)
 * Create and edit reusable grading schemes and granular grade bands with real-time overlap validation.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Save,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import {
  GradingScheme,
  GradeBand,
  GradingMethod,
  CreateGradingSchemePayload,
  UpdateGradingSchemePayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { gradingSchemeService } from '../../services/exams/gradingSchemeService';
import { useToast } from '../ui/Toast';

interface GradingSchemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  schemeToEdit?: GradingScheme | null;
  session: UserSession;
  onSuccess: (saved: GradingScheme) => void;
}

export const GradingSchemeModal: React.FC<GradingSchemeModalProps> = ({
  isOpen,
  onClose,
  schemeToEdit,
  session,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const isEditing = Boolean(schemeToEdit);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [method, setMethod] = useState<GradingMethod>('LETTER_GRADE');
  const [maxGpa, setMaxGpa] = useState<number | undefined>(4.0);
  const [isDefault, setIsDefault] = useState(false);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const [bands, setBands] = useState<Array<Omit<GradeBand, 'id'> & { id?: string }>>([]);
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean;
    errors: string[];
    warnings: string[];
  }>({ isValid: true, errors: [], warnings: [] });

  useEffect(() => {
    if (schemeToEdit) {
      setName(schemeToEdit.name);
      setCode(schemeToEdit.code);
      setDescription(schemeToEdit.description || '');
      setMethod(schemeToEdit.method);
      setMaxGpa(schemeToEdit.maxGpa);
      setIsDefault(schemeToEdit.isDefault);
      setStatus(schemeToEdit.status);
      setBands(schemeToEdit.bands.map((b) => ({ ...b })));
    } else {
      setName('');
      setCode('');
      setDescription('');
      setMethod('LETTER_GRADE');
      setMaxGpa(4.0);
      setIsDefault(false);
      setStatus('active');
      // Default 4-band starter
      setBands([
        { gradeCode: 'A', gradeName: 'Excellent', minPercentage: 80, maxPercentage: 100, gradePoint: 4.0, isPassing: true, color: '#10b981', displayOrder: 1 },
        { gradeCode: 'B', gradeName: 'Good', minPercentage: 65, maxPercentage: 79.99, gradePoint: 3.0, isPassing: true, color: '#0284c7', displayOrder: 2 },
        { gradeCode: 'C', gradeName: 'Pass', minPercentage: 50, maxPercentage: 64.99, gradePoint: 2.0, isPassing: true, color: '#d97706', displayOrder: 3 },
        { gradeCode: 'F', gradeName: 'Fail', minPercentage: 0, maxPercentage: 49.99, gradePoint: 0.0, isPassing: false, color: '#ef4444', displayOrder: 4 },
      ]);
    }
  }, [schemeToEdit, isOpen]);

  // Live validate bands on change
  useEffect(() => {
    if (bands.length > 0) {
      const res = gradingSchemeService.validateGradeBands(bands);
      setValidationResult(res);
    } else {
      setValidationResult({ isValid: false, errors: ['At least one grade band is required.'], warnings: [] });
    }
  }, [bands]);

  if (!isOpen) return null;

  const handleAddBand = () => {
    const newOrder = bands.length + 1;
    setBands([
      ...bands,
      {
        gradeCode: `G${newOrder}`,
        gradeName: 'New Grade Band',
        minPercentage: 0,
        maxPercentage: 20,
        gradePoint: 1.0,
        isPassing: true,
        color: '#64748b',
        displayOrder: newOrder,
      },
    ]);
  };

  const handleUpdateBand = (index: number, field: string, value: any) => {
    const updated = [...bands];
    (updated[index] as any)[field] = value;
    setBands(updated);
  };

  const handleRemoveBand = (index: number) => {
    setBands(bands.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      addToast('Grading Scheme Name is required.', 'error');
      return;
    }
    if (!code.trim()) {
      addToast('Grading Scheme Code is required.', 'error');
      return;
    }
    if (!validationResult.isValid) {
      addToast(`Band errors: ${validationResult.errors.join('; ')}`, 'error');
      return;
    }

    try {
      if (isEditing && schemeToEdit) {
        const payload: UpdateGradingSchemePayload = {
          name,
          code,
          description,
          method,
          maxGpa: method === 'GPA' ? Number(maxGpa) : undefined,
          isDefault,
          status,
          bands: bands as GradeBand[],
        };
        const updated = gradingSchemeService.updateGradingScheme(schemeToEdit.id, payload, session);
        addToast(`Grading scheme "${updated.name}" updated successfully.`, 'success');
        onSuccess(updated);
      } else {
        const payload: CreateGradingSchemePayload = {
          name,
          code,
          description,
          method,
          maxGpa: method === 'GPA' ? Number(maxGpa) : undefined,
          isDefault,
          bands: bands as GradeBand[],
        };
        const created = gradingSchemeService.createGradingScheme(payload, session);
        addToast(`Grading scheme "${created.name}" created successfully.`, 'success');
        onSuccess(created);
      }
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Failed to save grading scheme.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-600/30 border border-emerald-400/40 rounded-lg text-emerald-300">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                {isEditing ? 'Edit Grading Scheme' : 'Create Master Grading Scheme'}
              </h2>
              <p className="text-xs text-slate-300">
                Phase 11A — Letter bands, GPA thresholds, and pass/fail boundaries
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white rounded-lg p-1 hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* General info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Scheme Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Cambridge International Scale (A*–U)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Official Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g., CAMB_A_STAR"
                className="w-full px-3 py-2 text-sm uppercase font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Grading Evaluation Model
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as GradingMethod)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              >
                <option value="LETTER_GRADE">Letter Grade (e.g., A+, B, C)</option>
                <option value="GPA">GPA Point Scale (e.g., 4.0 Max)</option>
                <option value="PERCENTAGE">Percentage Mastery Tier</option>
                <option value="PASS_FAIL">Pass / Fail Competency</option>
              </select>
            </div>

            {method === 'GPA' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Maximum GPA Ceiling
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={1.0}
                  max={10.0}
                  value={maxGpa || 4.0}
                  onChange={(e) => setMaxGpa(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            )}

            <div className="flex items-center space-x-4 pt-6">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isDefault}
                  onChange={(e) => setIsDefault(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-slate-300"
                />
                <span className="text-sm font-medium text-slate-700">Set as System Default</span>
              </label>
            </div>
          </div>

          {/* Band Validation status */}
          <div className="p-3 rounded-lg border text-xs">
            {validationResult.isValid ? (
              <div className="flex items-center space-x-2 text-emerald-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium">
                  Grade bands are mathematically valid. No intervals overlap.
                </span>
              </div>
            ) : (
              <div className="space-y-1 text-red-700">
                <div className="flex items-center space-x-2 font-semibold">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Validation Blockers Detected:</span>
                </div>
                <ul className="list-disc pl-5 space-y-0.5">
                  {validationResult.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {validationResult.warnings.length > 0 && (
              <div className="mt-2 text-amber-700 space-y-0.5 border-t border-amber-200 pt-1">
                <div className="flex items-center space-x-1 font-medium">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Coverage Warnings:</span>
                </div>
                <ul className="list-disc pl-5">
                  {validationResult.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Grade Bands Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
                Grade Bands Specification ({bands.length})
              </h3>
              <button
                type="button"
                onClick={handleAddBand}
                className="px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg flex items-center space-x-1 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Grade Band</span>
              </button>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="p-2.5 w-20">Grade Code</th>
                    <th className="p-2.5">Band Title</th>
                    <th className="p-2.5 w-24">Min %</th>
                    <th className="p-2.5 w-24">Max %</th>
                    <th className="p-2.5 w-20">Grade Pt</th>
                    <th className="p-2.5 w-20">Passing?</th>
                    <th className="p-2.5 w-16">Color</th>
                    <th className="p-2.5 w-10 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bands.map((band, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-2">
                        <input
                          type="text"
                          value={band.gradeCode}
                          onChange={(e) => handleUpdateBand(idx, 'gradeCode', e.target.value.toUpperCase())}
                          className="w-full px-2 py-1 uppercase font-bold border border-slate-200 rounded text-xs"
                          placeholder="A+"
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={band.gradeName}
                          onChange={(e) => handleUpdateBand(idx, 'gradeName', e.target.value)}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                          placeholder="Distinction"
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={100}
                          value={band.minPercentage}
                          onChange={(e) => handleUpdateBand(idx, 'minPercentage', Number(e.target.value))}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          max={100}
                          value={band.maxPercentage}
                          onChange={(e) => handleUpdateBand(idx, 'maxPercentage', Number(e.target.value))}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                          required
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          max={10}
                          value={band.gradePoint}
                          onChange={(e) => handleUpdateBand(idx, 'gradePoint', Number(e.target.value))}
                          className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <input
                          type="checkbox"
                          checked={band.isPassing}
                          onChange={(e) => handleUpdateBand(idx, 'isPassing', e.target.checked)}
                          className="w-4 h-4 text-emerald-600 rounded border-slate-300"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="color"
                          value={band.color || '#10b981'}
                          onChange={(e) => handleUpdateBand(idx, 'color', e.target.value)}
                          className="w-8 h-7 p-0.5 border border-slate-200 rounded cursor-pointer"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveBand(idx)}
                          className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                          title="Remove band"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-slate-200 flex justify-end space-x-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!validationResult.isValid}
              className="px-5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg flex items-center space-x-2 transition-colors shadow-sm"
            >
              <Save className="w-4 h-4" />
              <span>{isEditing ? 'Save Scheme Changes' : 'Create Grading Scheme'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
