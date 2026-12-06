/**
 * The Great Garden School OS - Post-Conversion Administrative Correction Modal
 * Allows authorized staff to correct placement attributes (Grade, Section, Roll Number) with audit trail.
 */

import React, { useState } from 'react';
import { AdmissionEnrollmentConversion, EnrollmentCorrectionRecord } from '../../../types/admissions';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { enrollmentPlacementService } from '../../../services/admissions/enrollmentPlacementService';
import { useAuth } from '../../../context/AuthContext';
import { Edit3, AlertCircle, Check, X } from 'lucide-react';

interface EnrollmentCorrectionModalProps {
  conversion: AdmissionEnrollmentConversion;
  isOpen: boolean;
  onClose: () => void;
  onCorrected: () => void;
}

export const EnrollmentCorrectionModal: React.FC<EnrollmentCorrectionModalProps> = ({
  conversion,
  isOpen,
  onClose,
  onCorrected,
}) => {
  const { session } = useAuth();
  const [fieldChanged, setFieldChanged] = useState<EnrollmentCorrectionRecord['fieldChanged']>('SECTION');
  const [newValue, setNewValue] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const availableSections = enrollmentPlacementService.getAvailableSections(conversion.targetGradeId);

  const getPreviousValue = (): string => {
    switch (fieldChanged) {
      case 'SECTION':
        return conversion.targetSectionName || conversion.targetSectionId || 'Unassigned';
      case 'ROLL_NUMBER':
        return conversion.assignedRollNumber || 'None';
      case 'GRADE':
        return conversion.targetGradeName || conversion.targetGradeId;
      default:
        return 'Current Value';
    }
  };

  const handleSaveCorrection = () => {
    if (!reason.trim()) {
      alert('A formal justification reason is required for administrative corrections.');
      return;
    }
    if (!newValue.trim()) {
      alert('Please specify the new value.');
      return;
    }

    setIsSubmitting(true);
    try {
      admissionEnrollmentConversionService.recordCorrection(
        conversion.id,
        fieldChanged,
        getPreviousValue(),
        newValue.trim(),
        reason.trim(),
        session
      );
      onCorrected();
      onClose();
    } catch (err) {
      alert(`Error recording correction: ${(err as Error).message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200">
        <div className="bg-gradient-to-r from-amber-700 to-amber-900 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Edit3 className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-base font-bold">Administrative Placement Correction</h2>
              <p className="text-[11px] text-amber-200">
                Correct section, roll number, or placement for {conversion.applicantName}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-amber-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-gray-700">
          <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start space-x-2.5">
            <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-amber-900 text-[11px]">
              Corrections maintain a permanent audit log including your user identity, previous value, new value, and
              reasoning for compliance purposes.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Field to Correct</label>
            <select
              value={fieldChanged}
              onChange={(e) => {
                setFieldChanged(e.target.value as any);
                setNewValue('');
              }}
              className="w-full p-2.5 border border-gray-300 rounded-lg text-xs font-medium"
            >
              <option value="SECTION">Class Section Assignment</option>
              <option value="ROLL_NUMBER">Assigned Roll Number</option>
              <option value="GRADE">Target Grade / Class</option>
            </select>
          </div>

          <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex justify-between items-center">
            <span className="text-gray-500 font-medium">Current Value on Record:</span>
            <span className="font-bold text-gray-900 font-mono text-xs">{getPreviousValue()}</span>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">New Value</label>
            {fieldChanged === 'SECTION' && availableSections.length > 0 ? (
              <select
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-xs"
              >
                <option value="">-- Select New Section --</option>
                {availableSections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code}) - {s.enrolledCount ?? s.studentCount ?? 0}/{s.capacity || 30} students
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={fieldChanged === 'ROLL_NUMBER' ? 'e.g. 10A-22' : 'Enter new value'}
                className="w-full p-2.5 border border-gray-300 rounded-lg text-xs"
              />
            )}
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">
              Mandatory Administrative Reason *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Section rebalance approved by Academic Head to equalize class sizes."
              rows={3}
              className="w-full p-2.5 border border-gray-300 rounded-lg text-xs focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-gray-700 font-medium text-xs hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            onClick={handleSaveCorrection}
            disabled={isSubmitting}
            className="px-4 py-1.5 bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center space-x-1.5"
          >
            <Check className="w-4 h-4" />
            <span>Apply Correction</span>
          </button>
        </div>
      </div>
    </div>
  );
};
