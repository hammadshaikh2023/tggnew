/**
 * The Great Garden School OS - Phase 12A
 * Fee Structures Master Management Tab
 * Supports Line Items, Financial Precision, Versioning, Locking, and Duplication.
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Copy,
  CheckCircle2,
  Lock,
  Unlock,
  Archive,
  History,
  AlertCircle,
  FileText,
  Calendar,
  Building,
  GraduationCap,
  Trash2,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  FeeStructure,
  FeeStructureLineItem,
  FeeStructureStatus,
  BillingFrequency,
} from '../../types/finance';
import { feeStructureService } from '../../services/finance/feeStructureService';
import { feeTypeService } from '../../services/finance/feeTypeService';
import { financeSettingsService } from '../../services/finance/financeSettingsService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { MoneyUtil } from '../../utils/money';
import { UserSession } from '../../types/auth';

interface FeeStructuresTabProps {
  session?: UserSession | null;
}

export const FeeStructuresTab: React.FC<FeeStructuresTabProps> = ({ session }) => {
  const settings = financeSettingsService.getSettings();
  const [structures, setStructures] = useState<FeeStructure[]>(feeStructureService.getStructures());
  const [feeTypes] = useState(feeTypeService.getFeeTypes({ isActive: true }));
  const [academicYears] = useState(academicYearService.getAllAcademicYears());

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [academicYearFilter, setAcademicYearFilter] = useState<string>('all');

  // Selected for View / Edit Modal
  const [selectedStructure, setSelectedStructure] = useState<FeeStructure | null>(null);

  // Builder Modal State
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [isVersionModalOpen, setIsVersionModalOpen] = useState(false);
  const [isDuplicateModalOpen, setIsDuplicateModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Builder Form Fields
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formAcademicYearId, setFormAcademicYearId] = useState(
    academicYears[0]?.id || 'ay_2025_2026'
  );
  const [formCampusId, setFormCampusId] = useState('campus_tgg_main');
  const [formGradeLevel, setFormGradeLevel] = useState('Grade 1 - 5 (Primary)');
  const [formCurrency, setFormCurrency] = useState(
    settings.baseCurrency || settings.defaultCurrency || 'AED'
  );
  const [formLineItems, setFormLineItems] = useState<
    Omit<FeeStructureLineItem, 'id' | 'displayOrder'>[]
  >([]);

  // Line Item input form
  const [itemFeeTypeId, setItemFeeTypeId] = useState(feeTypes[0]?.id || '');
  const [itemAmountMajor, setItemAmountMajor] = useState<string>('5000');
  const [itemFrequency, setItemFrequency] = useState<BillingFrequency>('termly');
  const [itemIsMandatory, setItemIsMandatory] = useState(true);
  const [itemIsTaxable, setItemIsTaxable] = useState(false);

  // Versioning reason prompt
  const [versionReason, setVersionReason] = useState('Annual revision of tuition and lab fees');

  // Duplicate target states
  const [duplicateTargetAY, setDuplicateTargetAY] = useState(
    academicYears[0]?.id || 'ay_2025_2026'
  );

  const reloadStructures = () => {
    setStructures(
      feeStructureService.getStructures({
        status: statusFilter !== 'all' ? (statusFilter as FeeStructureStatus) : undefined,
        academicYearId: academicYearFilter !== 'all' ? academicYearFilter : undefined,
        search: searchQuery || undefined,
      })
    );
  };

  useEffect(() => {
    const unsub = feeStructureService.subscribe(() => {
      reloadStructures();
      if (selectedStructure) {
        const fresh = feeStructureService.getStructureById(selectedStructure.id);
        if (fresh) setSelectedStructure(fresh);
      }
    });
    return unsub;
  }, [selectedStructure]);

  useEffect(() => {
    reloadStructures();
  }, [searchQuery, statusFilter, academicYearFilter]);

  const handleAddLineItem = () => {
    if (!itemFeeTypeId) return;
    const typeObj = feeTypes.find((t) => t.id === itemFeeTypeId);
    if (!typeObj) return;

    const parsedMajor = parseFloat(itemAmountMajor);
    if (isNaN(parsedMajor) || parsedMajor <= 0) {
      alert('Please enter a valid positive amount.');
      return;
    }

    const minor = MoneyUtil.toMinor(parsedMajor, formCurrency);

    setFormLineItems([
      ...formLineItems,
      {
        feeTypeId: typeObj.id,
        feeTypeName: typeObj.name,
        feeTypeCode: typeObj.code,
        categoryName: typeObj.categoryName,
        amountMinor: minor,
        frequency: itemFrequency,
        isMandatory: itemIsMandatory,
        isTaxable: itemIsTaxable,
        taxRatePercentage: itemIsTaxable ? 5 : 0,
      },
    ]);

    // Reset line item input defaults
    setItemAmountMajor('1000');
  };

  const handleRemoveLineItem = (index: number) => {
    setFormLineItems(formLineItems.filter((_, i) => i !== index));
  };

  const handleCreateStructure = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!formName.trim() || !formCode.trim()) {
      setErrorMsg('Structure name and code are required.');
      return;
    }

    if (formLineItems.length === 0) {
      setErrorMsg('Please add at least one fee line item.');
      return;
    }

    const selectedAY = academicYears.find((ay) => ay.id === formAcademicYearId);

    try {
      const lineItemsWithOrder: FeeStructureLineItem[] = formLineItems.map((item, idx) => ({
        ...item,
        id: `fsl_${Date.now()}_${idx}`,
        displayOrder: idx + 1,
      }));

      const newStruct = feeStructureService.createStructure(
        {
          organizationId: 'org_the_great_garden',
          campusId: formCampusId,
          campusName: formCampusId === 'campus_tgg_main' ? 'Main Campus' : 'West Campus',
          academicYearId: formAcademicYearId,
          academicYearName: selectedAY ? selectedAY.name : '2025-2026 Academic Year',
          name: formName.trim(),
          code: formCode.trim().toUpperCase(),
          applicableLevel: 'grade',
          gradeLevel: formGradeLevel,
          gradeName: formGradeLevel,
          currency: formCurrency,
          billingCycle: 'termly',
          billingRules: {
            dueDayOfMonth: 5,
            gracePeriodDays: 7,
            billingCycle: 'termly',
            proRataPolicy: 'calendar_day',
            withdrawalPolicy: 'prorated_by_month',
            billingLeadDays: 15,
          },
          status: 'DRAFT',
          isLocked: false,
          effectiveFrom: '2025-09-01',
          effectiveUntil: '2026-06-30',
          lineItems: lineItemsWithOrder,
          createdById: session?.userId || 'system',
          createdByName: session?.fullName || 'System User',
        },
        session
      );

      setIsBuilderOpen(false);
      setFormName('');
      setFormCode('');
      setFormLineItems([]);
      setSelectedStructure(newStruct);
      reloadStructures();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create fee structure.');
    }
  };

  const handleActivate = (structure: FeeStructure) => {
    try {
      feeStructureService.activateStructure(structure.id, session);
      reloadStructures();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleClose = (structure: FeeStructure) => {
    if (window.confirm(`Close fee structure "${structure.name}"? New fee plans will no longer bind to it.`)) {
      feeStructureService.closeStructure(structure.id, session);
      reloadStructures();
    }
  };

  const handleDuplicate = () => {
    if (!selectedStructure) return;
    const targetAYObj = academicYears.find((ay) => ay.id === duplicateTargetAY);
    try {
      const cloned = feeStructureService.duplicateStructure(
        selectedStructure.id,
        duplicateTargetAY,
        targetAYObj ? targetAYObj.name : 'Target Academic Year',
        selectedStructure.campusId,
        selectedStructure.campusName,
        session
      );
      setIsDuplicateModalOpen(false);
      setSelectedStructure(cloned);
      reloadStructures();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleCreateNewVersion = () => {
    if (!selectedStructure) return;
    try {
      const res = feeStructureService.updateOrVersionStructure(
        selectedStructure.id,
        {
          name: selectedStructure.name,
          lineItems: selectedStructure.lineItems,
        },
        versionReason,
        session
      );
      setIsVersionModalOpen(false);
      setSelectedStructure(res.structure);
      reloadStructures();
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Compute live mandatory total of form
  const formMandatoryTotalMinor = formLineItems.reduce((acc, item) => {
    if (!item.isMandatory) return acc;
    const mult =
      item.frequency === 'monthly'
        ? 12
        : item.frequency === 'termly'
        ? 3
        : item.frequency === 'semester'
        ? 2
        : item.frequency === 'quarterly'
        ? 4
        : 1;
    return acc + item.amountMinor * mult;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Fee Structures & Pricing Matrix</h3>
            <Badge variant="emerald" size="sm">
              Phase 12A Verified
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Institutional fee catalogs, grade-level pricing matrices, version-controlled adjustments, and line items.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setFormLineItems([]);
              setIsBuilderOpen(true);
            }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Fee Structure
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search structure name, code, or grade..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap justify-end">
          <select
            value={academicYearFilter}
            onChange={(e) => setAcademicYearFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Academic Years</option>
            {academicYears.map((ay) => (
              <option key={ay.id} value={ay.id}>
                {ay.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="DRAFT">Draft</option>
            <option value="CLOSED">Closed (Archived)</option>
          </select>
        </div>
      </div>

      {/* Fee Structures Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {structures.map((s) => {
          const mandatoryAnnual = feeStructureService.calculateAnnualMandatoryTotal(s);
          const mandatoryCount = s.lineItems.filter((i) => i.isMandatory).length;
          const optionalCount = s.lineItems.filter((i) => !i.isMandatory).length;

          return (
            <div
              key={s.id}
              onClick={() => setSelectedStructure(s)}
              className={`bg-white rounded-2xl border p-5 transition-all cursor-pointer hover:shadow-md relative ${
                selectedStructure?.id === s.id
                  ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Top Tags */}
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {s.code}
                  </span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                    v{s.version}
                  </span>
                  {s.isLocked && (
                    <span
                      className="text-slate-400 p-0.5"
                      title="Locked - Modifications will create a new version"
                    >
                      <Lock className="w-3.5 h-3.5 text-amber-600" />
                    </span>
                  )}
                </div>

                <Badge
                  variant={
                    s.status === 'ACTIVE' ? 'emerald' : s.status === 'DRAFT' ? 'blue' : 'gray'
                  }
                  size="sm"
                >
                  {s.status}
                </Badge>
              </div>

              {/* Title & Level */}
              <h4 className="text-sm font-bold text-slate-900 line-clamp-1">{s.name}</h4>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1">
                <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                <span>{s.gradeLevel || 'Standard Grade'}</span>
              </div>

              {/* Campus & Year */}
              <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-2 pb-3 border-b border-slate-100">
                <span className="inline-flex items-center gap-1">
                  <Building className="w-3 h-3 text-slate-400" />
                  {s.campusName || 'All Campuses'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  {s.academicYearName}
                </span>
              </div>

              {/* Mandatory Annual Amount Callout */}
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <div className="text-[10px] uppercase font-semibold text-slate-400">
                    Mandatory Annual Total
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {MoneyUtil.formatMajor(mandatoryAnnual, s.currency)}
                  </div>
                </div>

                <div className="text-right text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">{mandatoryCount}</span> mandatory •{' '}
                  <span className="font-semibold text-slate-700">{optionalCount}</span> optional
                </div>
              </div>

              {/* Footer Indicator */}
              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-emerald-700 font-medium">
                <span>Inspect Line Items</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Structure Detail Drawer / Modal */}
      {selectedStructure && (
        <Modal
          isOpen={!!selectedStructure}
          onClose={() => setSelectedStructure(null)}
          title={`${selectedStructure.name} (${selectedStructure.code})`}
          description={`Version ${selectedStructure.version} • ${selectedStructure.academicYearName} • ${selectedStructure.currency}`}
          size="lg"
        >
          <div className="space-y-5 text-xs">
            {/* Status & Version Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    selectedStructure.status === 'ACTIVE'
                      ? 'emerald'
                      : selectedStructure.status === 'DRAFT'
                      ? 'blue'
                      : 'gray'
                  }
                  size="md"
                >
                  Status: {selectedStructure.status}
                </Badge>
                <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">
                  Version {selectedStructure.version}
                </span>
                {selectedStructure.isLocked ? (
                  <span className="inline-flex items-center gap-1 text-amber-700 font-medium bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    <Lock className="w-3 h-3" /> Locked for Historical Integrity
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-600 bg-slate-200 px-2 py-0.5 rounded">
                    <Unlock className="w-3 h-3" /> Draft Editable
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {selectedStructure.status === 'DRAFT' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleActivate(selectedStructure)}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Activate Structure
                  </Button>
                )}
                {selectedStructure.status === 'ACTIVE' && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsVersionModalOpen(true)}
                      leftIcon={<History className="w-3.5 h-3.5" />}
                    >
                      Create Next Version
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleClose(selectedStructure)}
                    >
                      Close
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDuplicateModalOpen(true)}
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                >
                  Duplicate
                </Button>
              </div>
            </div>

            {/* Line Items Table */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Itemized Fee Heads ({selectedStructure.lineItems.length})
                </h5>
                <div className="text-slate-500 font-medium">
                  Currency:{' '}
                  <span className="font-mono font-bold text-slate-800">
                    {selectedStructure.currency}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-700 font-semibold">
                    <tr>
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Fee Head</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Frequency</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Nature</th>
                      <th className="py-2.5 px-3">Tax</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {selectedStructure.lineItems.map((item, idx) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-800">{item.feeTypeName}</div>
                          <div className="font-mono text-[10px] text-slate-400">{item.feeTypeCode}</div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{item.categoryName}</td>
                        <td className="py-2.5 px-3 capitalize text-slate-700">
                          {item.frequency.replace('_', ' ')}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          {MoneyUtil.formatMajor(item.amountMinor, selectedStructure.currency)}
                        </td>
                        <td className="py-2.5 px-3">
                          {item.isMandatory ? (
                            <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                              Mandatory
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold">
                              Optional
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-500">
                          {item.isTaxable ? `VAT ${item.taxRatePercentage}%` : '0%'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Version Audit History Trail */}
            <div>
              <h5 className="font-bold text-slate-800 text-xs uppercase tracking-wider mb-2">
                Version Audit Log ({selectedStructure.versionHistory.length} Versions)
              </h5>
              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {selectedStructure.versionHistory.map((v) => (
                  <div
                    key={v.version}
                    className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-semibold text-slate-800">
                        <span>Version {v.version}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(v.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">{v.reason}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-slate-700">
                        {MoneyUtil.formatMajor(v.totalAnnualMandatoryMinor, selectedStructure.currency)}
                      </div>
                      <div className="text-[10px] text-slate-400">{v.lineItemsCount} items</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Structure Builder Modal */}
      <Modal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        title="Create Academic Fee Structure"
        description="Configure standard mandatory and optional line items for an academic level and term."
        size="lg"
      >
        <form onSubmit={handleCreateStructure} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Structure Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Primary School Standard (Grades 1-5)"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Structure Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. FS-PRI-2025"
                value={formCode}
                onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Academic Year</label>
              <select
                value={formAcademicYearId}
                onChange={(e) => setFormAcademicYearId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {academicYears.map((ay) => (
                  <option key={ay.id} value={ay.id}>
                    {ay.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">Campus</label>
              <select
                value={formCampusId}
                onChange={(e) => setFormCampusId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="campus_tgg_main">Main Campus</option>
                <option value="campus_tgg_west">West Campus</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-medium mb-1">Applicable Grade Level</label>
              <input
                type="text"
                value={formGradeLevel}
                onChange={(e) => setFormGradeLevel(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
          </div>

          {/* Line Items Builder Section */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">Add Line Items</span>
              <span className="text-[11px] text-slate-500">
                Mandatory Annual Sum:{' '}
                <strong className="text-slate-900">
                  {MoneyUtil.formatMajor(formMandatoryTotalMinor, formCurrency)}
                </strong>
              </span>
            </div>

            <div className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-4">
                <label className="block text-[11px] text-slate-600 mb-1">Fee Head</label>
                <select
                  value={itemFeeTypeId}
                  onChange={(e) => setItemFeeTypeId(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  {feeTypes.map((ft) => (
                    <option key={ft.id} value={ft.id}>
                      {ft.name} ({ft.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] text-slate-600 mb-1">
                  Amount ({formCurrency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={itemAmountMajor}
                  onChange={(e) => setItemAmountMajor(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs font-mono"
                />
              </div>

              <div className="col-span-2">
                <label className="block text-[11px] text-slate-600 mb-1">Frequency</label>
                <select
                  value={itemFrequency}
                  onChange={(e) => setItemFrequency(e.target.value as BillingFrequency)}
                  className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="termly">Termly</option>
                  <option value="semester">Semester</option>
                  <option value="annual">Annual</option>
                  <option value="one_time">One-Time</option>
                </select>
              </div>

              <div className="col-span-2 flex items-center gap-2 pb-2">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemIsMandatory}
                    onChange={(e) => setItemIsMandatory(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  <span className="text-[11px] font-medium text-slate-700">Mandatory</span>
                </label>
              </div>

              <div className="col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddLineItem}
                  className="w-full"
                >
                  + Add Line
                </Button>
              </div>
            </div>

            {/* Line Items List */}
            {formLineItems.length > 0 && (
              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-100 font-semibold text-slate-600">
                    <tr>
                      <th className="p-2">Fee Head</th>
                      <th className="p-2">Frequency</th>
                      <th className="p-2">Amount</th>
                      <th className="p-2">Type</th>
                      <th className="p-2 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {formLineItems.map((item, idx) => (
                      <tr key={idx}>
                        <td className="p-2 font-medium text-slate-800">{item.feeTypeName}</td>
                        <td className="p-2 capitalize text-slate-600">{item.frequency}</td>
                        <td className="p-2 font-mono font-bold text-slate-900">
                          {MoneyUtil.formatMajor(item.amountMinor, formCurrency)}
                        </td>
                        <td className="p-2">
                          {item.isMandatory ? (
                            <span className="text-blue-700 font-bold">Mandatory</span>
                          ) : (
                            <span className="text-amber-700 font-bold">Optional</span>
                          )}
                        </td>
                        <td className="p-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveLineItem(idx)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsBuilderOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Create Structure (Draft)
            </Button>
          </div>
        </form>
      </Modal>

      {/* Version Reason Prompt Modal */}
      <Modal
        isOpen={isVersionModalOpen}
        onClose={() => setIsVersionModalOpen(false)}
        title="Create Next Fee Structure Version"
        description="Preserves historical auditability by generating an immutable new version."
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-600">
            Current version is <strong>v{selectedStructure?.version}</strong>. Creating a new version
            will increment to <strong>v{(selectedStructure?.version || 1) + 1}</strong> and archive
            the previous version without breaking active student fee plans.
          </p>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Reason for Revision *</label>
            <textarea
              rows={3}
              required
              value={versionReason}
              onChange={(e) => setVersionReason(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              placeholder="e.g. Mid-year inflation adjustment or Board of Governors approved rate changes"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setIsVersionModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateNewVersion}>
              Proceed with Versioning
            </Button>
          </div>
        </div>
      </Modal>

      {/* Duplicate Structure Modal */}
      <Modal
        isOpen={isDuplicateModalOpen}
        onClose={() => setIsDuplicateModalOpen(false)}
        title="Duplicate Fee Structure"
        description="Clone this fee structure to a target academic year or campus."
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-700 font-medium mb-1">Target Academic Year</label>
            <select
              value={duplicateTargetAY}
              onChange={(e) => setDuplicateTargetAY(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
            >
              {academicYears.map((ay) => (
                <option key={ay.id} value={ay.id}>
                  {ay.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <Button variant="outline" size="sm" onClick={() => setIsDuplicateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleDuplicate}>
              Confirm Clone
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
