/**
 * The Great Garden School OS - Assessment Setup Wizard (Phase 11A)
 * Canonical 6-step assessment creation & configuration workflow with
 * Master Exam Type binding, cohort scoping, subject participation,
 * component breakdown, and live readiness audit.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  ChevronRight,
  ChevronLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Award,
  Calendar,
  Layers,
  BookOpen,
  Sliders,
  ShieldCheck,
  Plus,
  Trash2,
  Lock,
  FileCheck2,
} from 'lucide-react';
import {
  AssessmentModel,
  AssessmentScopeType,
  GradingMethod,
  ResultCalculationMode,
  SubjectAssessmentConfig,
  AssessmentComponent,
  CreateAssessmentPayload,
  UpdateAssessmentPayload,
} from '../../types/exam';
import { UserSession } from '../../types/auth';
import { examTypeService } from '../../services/exams/examTypeService';
import { gradingSchemeService } from '../../services/exams/gradingSchemeService';
import { assessmentTemplateService } from '../../services/exams/assessmentTemplateService';
import { assessmentService } from '../../services/exams/assessmentService';
import { assessmentReadinessService } from '../../services/exams/assessmentReadinessService';
import { academicYearService } from '../../services/academic/academicYearService';
import { classSectionService } from '../../services/academic/classSectionService';
import { subjectService } from '../../services/academic/subjectService';
import { useToast } from '../ui/Toast';

interface AssessmentSetupWizardProps {
  isOpen: boolean;
  onClose: () => void;
  assessmentToEdit?: AssessmentModel | null;
  session: UserSession;
  onSuccess: (saved: AssessmentModel) => void;
}

const STEPS = [
  { step: 1, title: 'Exam Type & Info', icon: Award },
  { step: 2, title: 'Scope & Cohort', icon: Layers },
  { step: 3, title: 'Schedule & Grading', icon: Sliders },
  { step: 4, title: 'Subject Config', icon: BookOpen },
  { step: 5, title: 'Component Breakdown', icon: FileCheck2 },
  { step: 6, title: 'Review & Readiness', icon: ShieldCheck },
];

export const AssessmentSetupWizard: React.FC<AssessmentSetupWizardProps> = ({
  isOpen,
  onClose,
  assessmentToEdit,
  session,
  onSuccess,
}) => {
  const { addToast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);

  // Form Data State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [examTypeId, setExamTypeId] = useState('');
  const [academicYearId, setAcademicYearId] = useState('');
  const [termId, setTermId] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [templateId, setTemplateId] = useState('');

  const [scopeType, setScopeType] = useState<AssessmentScopeType>('ENTIRE_CLASS');
  const [academicLevelId, setAcademicLevelId] = useState('');
  const [classId, setClassId] = useState('');
  const [selectedSectionIds, setSelectedSectionIds] = useState<string[]>([]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [gradingMethod, setGradingMethod] = useState<GradingMethod>('LETTER_GRADE');
  const [gradingSchemeId, setGradingSchemeId] = useState('');
  const [resultCalculationMode, setResultCalculationMode] = useState<ResultCalculationMode>('WEIGHTED_COMPONENTS');
  const [weight, setWeight] = useState<number>(30);

  const [subjects, setSubjects] = useState<SubjectAssessmentConfig[]>([]);

  // Catalogs
  const examTypes = examTypeService.getExamTypes({ status: 'active' }, session);
  const gradingSchemes = gradingSchemeService.getGradingSchemes({ status: 'active' }, session);
  const templates = assessmentTemplateService.getTemplates({ status: 'active' }, session);
  const academicYears = academicYearService.getAcademicYears(session);
  const classes = classSectionService.getClasses(session.campusId);
  const allMasterSubjects = subjectService.getSubjects();

  // Initialize or load edit data
  useEffect(() => {
    if (assessmentToEdit) {
      setName(assessmentToEdit.name);
      setCode(assessmentToEdit.code);
      setExamTypeId(assessmentToEdit.examTypeId);
      setAcademicYearId(assessmentToEdit.academicYearId);
      setTermId(assessmentToEdit.termId || '');
      setDescription(assessmentToEdit.description || '');
      setInstructions(assessmentToEdit.instructions || '');
      setTemplateId(assessmentToEdit.templateId || '');
      setScopeType(assessmentToEdit.scopeType);
      setAcademicLevelId(assessmentToEdit.academicLevelId || '');
      setClassId(assessmentToEdit.classId || '');
      setSelectedSectionIds(assessmentToEdit.sectionIds || []);
      setStartDate(assessmentToEdit.startDate);
      setEndDate(assessmentToEdit.endDate);
      setGradingMethod(assessmentToEdit.gradingMethod);
      setGradingSchemeId(assessmentToEdit.gradingSchemeId || '');
      setResultCalculationMode(assessmentToEdit.resultCalculationMode || 'WEIGHTED_COMPONENTS');
      setWeight(assessmentToEdit.weight || 30);
      setSubjects(assessmentToEdit.subjects ? JSON.parse(JSON.stringify(assessmentToEdit.subjects)) : []);
    } else {
      // Default initialization
      const defaultYear = academicYears[0];
      const defaultExamType = examTypes[0];
      const defaultScheme = gradingSchemeService.getDefaultGradingScheme(session.organizationId);

      setName('');
      setCode(`EXAM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`);
      setExamTypeId(defaultExamType?.id || '');
      setAcademicYearId(defaultYear?.id || '');
      setTermId(defaultYear?.terms?.[0]?.id || '');
      setDescription('');
      setInstructions('1. Students must arrive 15 minutes before scheduled start time.\n2. Standard writing and calculation tools permitted as per subject syllabus.');
      setTemplateId('');
      setScopeType('ENTIRE_CLASS');
      setAcademicLevelId('');
      setClassId(classes[0]?.id || '');
      setSelectedSectionIds([]);
      setStartDate(new Date().toISOString().split('T')[0]);
      const endD = new Date();
      endD.setDate(endD.getDate() + 10);
      setEndDate(endD.toISOString().split('T')[0]);
      setGradingMethod('LETTER_GRADE');
      setGradingSchemeId(defaultScheme?.id || '');
      setResultCalculationMode('WEIGHTED_COMPONENTS');
      setWeight(30);
      setSubjects([]);
    }
    setCurrentStep(1);
  }, [assessmentToEdit, isOpen]);

  // When class changes, populate initial subjects from master catalog if empty
  useEffect(() => {
    if (classId && subjects.length === 0) {
      const initialSubjects: SubjectAssessmentConfig[] = allMasterSubjects.slice(0, 5).map((s, idx) => ({
        id: `asub_new_${idx}_${Date.now()}`,
        assessmentId: '',
        subjectId: s.id,
        subjectName: s.name,
        subjectCode: s.code,
        departmentId: s.departmentId,
        departmentName: s.departmentName,
        maximumMarks: 100,
        passingMarks: 40,
        weight: 100,
        gradingMethod,
        isCompulsory: true,
        isOptional: false,
        included: true,
        componentMode: 'WITH_COMPONENTS',
        displayOrder: idx + 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        components: [
          {
            id: `cmp_th_${idx}_${Date.now()}`,
            assessmentId: '',
            subjectId: s.id,
            name: 'Paper 1 — Written Theory',
            code: 'TH',
            componentType: 'THEORY',
            maximumMarks: 70,
            passingMarks: 28,
            weight: 70,
            duration: 90,
            sequence: 1,
            isRequired: true,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          {
            id: `cmp_pr_${idx}_${Date.now()}`,
            assessmentId: '',
            subjectId: s.id,
            name: 'Paper 2 — Practical / Lab',
            code: 'PR',
            componentType: 'PRACTICAL',
            maximumMarks: 30,
            passingMarks: 12,
            weight: 30,
            duration: 60,
            sequence: 2,
            isRequired: false,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
      }));
      setSubjects(initialSubjects);
    }
  }, [classId]);

  // When exam type changes, auto-fill defaults
  const handleExamTypeChange = (typeId: string) => {
    setExamTypeId(typeId);
    const found = examTypes.find((t) => t.id === typeId);
    if (found) {
      setGradingMethod(found.defaultGradingMethod);
      if (found.category === 'FORMATIVE') setWeight(15);
      if (found.category === 'SUMMATIVE') setWeight(found.code === 'FINAL' ? 50 : 30);
    }
  };

  // When template selected, apply blueprint
  const handleTemplateSelect = (tplId: string) => {
    setTemplateId(tplId);
    const tpl = templates.find((t) => t.id === tplId);
    if (!tpl) return;

    setExamTypeId(tpl.examTypeId);
    setGradingMethod(tpl.gradingMethod);
    if (tpl.gradingSchemeId) setGradingSchemeId(tpl.gradingSchemeId);
    setResultCalculationMode(tpl.resultCalculationMode);
    if (tpl.defaultWeight) setWeight(tpl.defaultWeight);

    // Apply components blueprint to all subjects
    if (tpl.defaultComponents?.length) {
      setSubjects((prev) =>
        prev.map((s) => ({
          ...s,
          componentMode: 'WITH_COMPONENTS',
          maximumMarks: tpl.defaultMaximumMarks || 100,
          passingMarks: tpl.defaultPassingMarks || 40,
          components: tpl.defaultComponents.map((dc, cIdx) => ({
            id: `cmp_${Date.now()}_${cIdx}`,
            assessmentId: '',
            subjectId: s.subjectId,
            name: dc.name,
            code: dc.code,
            componentType: dc.componentType,
            maximumMarks: dc.maximumMarks,
            passingMarks: dc.passingMarks,
            weight: dc.weight,
            duration: dc.duration,
            sequence: dc.sequence,
            isRequired: dc.isRequired,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          })),
        }))
      );
      addToast(`Applied template blueprint "${tpl.name}".`, 'info');
    }
  };

  if (!isOpen) return null;

  // Selected class and sections
  const currentClassObj = classes.find((c) => c.id === classId);
  const availableSections = currentClassObj
    ? classSectionService.getSections(session.campusId).filter((s) => s.classId === currentClassObj.id)
    : [];

  // Temporary assessment object for live readiness check
  const previewAssessment: AssessmentModel = {
    id: assessmentToEdit?.id || 'temp_preview_id',
    organizationId: session.organizationId,
    campusId: session.campusId,
    academicYearId,
    academicYearName: academicYears.find((y) => y.id === academicYearId)?.name || 'Selected Year',
    termId,
    termName: academicYears.find((y) => y.id === academicYearId)?.terms?.find((t) => t.id === termId)?.name,
    examTypeId,
    examTypeName: examTypes.find((t) => t.id === examTypeId)?.name || 'Exam Type',
    name,
    code,
    description,
    instructions,
    scopeType,
    academicLevelId,
    classId,
    className: currentClassObj?.name,
    sectionIds: selectedSectionIds,
    startDate,
    endDate,
    gradingMethod,
    gradingSchemeId,
    gradingSchemeName: gradingSchemes.find((g) => g.id === gradingSchemeId)?.name,
    resultCalculationMode,
    weight,
    status: 'CONFIGURING',
    isLocked: false,
    subjects,
    totalMaximumMarks: subjects.filter((s) => s.included).reduce((sum, s) => sum + (s.maximumMarks || 0), 0),
    totalPassingMarks: subjects.filter((s) => s.included).reduce((sum, s) => sum + (s.passingMarks || 0), 0),
    subjectsCount: subjects.filter((s) => s.included).length,
    componentsCount: subjects.filter((s) => s.included).reduce((sum, s) => sum + (s.components?.length || 1), 0),
    eligibleStudentsCount: currentClassObj?.studentsCount || 60,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: session.userId,
    createdByName: session.fullName || 'Administrator',
  };

  const readiness = assessmentReadinessService.evaluateReadiness(previewAssessment);

  const handleSave = (targetStatus: 'DRAFT' | 'CONFIGURING' | 'READY_AND_LOCKED') => {
    if (!name.trim()) {
      addToast('Assessment name is required.', 'error');
      setCurrentStep(1);
      return;
    }
    if (!code.trim()) {
      addToast('Assessment code is required.', 'error');
      setCurrentStep(1);
      return;
    }

    if (targetStatus === 'READY_AND_LOCKED' && !readiness.isReady) {
      addToast(`Cannot lock assessment. Fix blockers: ${readiness.blockers.map((b) => b.message).join('; ')}`, 'error');
      return;
    }

    try {
      const selectedYear = academicYears.find((y) => y.id === academicYearId);
      const selectedTerm = selectedYear?.terms?.find((t) => t.id === termId);
      const selectedClass = classes.find((c) => c.id === classId);
      const selectedSecNames = availableSections
        .filter((s) => selectedSectionIds.includes(s.id))
        .map((s) => s.name);

      const payload: CreateAssessmentPayload = {
        campusId: session.campusId,
        academicYearId,
        academicYearName: selectedYear?.name,
        termId: termId || undefined,
        termName: selectedTerm?.name,
        examTypeId,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        description: description?.trim(),
        instructions: instructions?.trim(),
        scopeType,
        academicLevelId: academicLevelId || undefined,
        classId: classId || undefined,
        className: selectedClass?.name,
        sectionIds: selectedSectionIds,
        sectionNames: selectedSecNames,
        startDate,
        endDate,
        gradingMethod,
        gradingSchemeId: gradingSchemeId || undefined,
        resultCalculationMode,
        weight: Number(weight),
        templateId: templateId || undefined,
        subjects,
      };

      let saved: AssessmentModel;
      if (assessmentToEdit) {
        const updatePayload: UpdateAssessmentPayload = {
          name: payload.name,
          code: payload.code,
          description: payload.description,
          instructions: payload.instructions,
          termId: payload.termId,
          startDate: payload.startDate,
          endDate: payload.endDate,
          gradingMethod: payload.gradingMethod,
          gradingSchemeId: payload.gradingSchemeId,
          resultCalculationMode: payload.resultCalculationMode,
          weight: payload.weight,
          scopeType: payload.scopeType,
          academicLevelId: payload.academicLevelId,
          classId: payload.classId,
          sectionIds: payload.sectionIds,
          subjects: subjects.map((s) => ({
            id: s.id,
            subjectId: s.subjectId,
            maximumMarks: s.maximumMarks || 100,
            passingMarks: s.passingMarks || 40,
            weight: s.weight || 100,
            gradingMethod: s.gradingMethod || gradingMethod,
            isCompulsory: s.isCompulsory !== undefined ? s.isCompulsory : true,
            isOptional: s.isOptional !== undefined ? s.isOptional : false,
            included: s.included !== undefined ? s.included : true,
            componentMode: s.componentMode || 'STANDALONE',
            components: s.components || [],
          })),
        };
        saved = assessmentService.updateAssessment(assessmentToEdit.id, updatePayload, session);
        addToast(`Assessment "${saved.name}" updated.`, 'success');
      } else {
        saved = assessmentService.createAssessment(payload, session);
        addToast(`Assessment "${saved.name}" initialized.`, 'success');
      }

      if (targetStatus === 'READY_AND_LOCKED') {
        const lockRes = assessmentService.lockAssessment(saved.id, session);
        saved = lockRes.assessment;
        addToast(`Assessment "${saved.name}" validated and locked for examination.`, 'success');
      }

      onSuccess(saved);
      onClose();
    } catch (err: any) {
      addToast(err.message || 'Failed to save assessment.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-5xl w-full overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Wizard Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-purple-600/30 border border-purple-400/40 rounded-xl text-purple-300">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">
                {assessmentToEdit ? 'Configure Assessment' : 'New Assessment Setup Wizard'}
              </h2>
              <p className="text-xs text-slate-400">
                Phase 11A — Canonical multi-level assessment definition and readiness engine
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

        {/* Wizard Stepper */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between overflow-x-auto shrink-0">
          {STEPS.map((s, idx) => {
            const Icon = s.icon;
            const isActive = currentStep === s.step;
            const isCompleted = currentStep > s.step;
            return (
              <React.Fragment key={s.step}>
                <button
                  type="button"
                  onClick={() => setCurrentStep(s.step)}
                  className={`flex items-center space-x-2 text-xs py-1 px-2.5 rounded-lg transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-purple-600 text-white font-bold shadow-xs'
                      : isCompleted
                      ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      : 'text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      isActive
                        ? 'bg-white text-purple-700'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {isCompleted ? '✓' : s.step}
                  </span>
                  <span>{s.title}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <span className="text-slate-300 mx-1 hidden sm:inline">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Wizard Step Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* STEP 1: GENERAL INFO & EXAM TYPE */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Step 1: General Information & Master Exam Classification
                </h3>
                {templates.length > 0 && (
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-slate-500">Apply Template:</span>
                    <select
                      value={templateId}
                      onChange={(e) => handleTemplateSelect(e.target.value)}
                      className="px-2.5 py-1 text-xs border border-purple-300 rounded-lg bg-purple-50/50 text-purple-900"
                    >
                      <option value="">Choose blueprint template...</option>
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.examTypeName})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Assessment Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Term 1 Mid-Term Examination — Grade 10"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Official Assessment Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="e.g., AY26-T1-MID-G10"
                    className="w-full px-3 py-2 text-sm uppercase font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Master Exam Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={examTypeId}
                    onChange={(e) => handleExamTypeChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-medium"
                    required
                  >
                    <option value="">Select Exam Type...</option>
                    {examTypes.map((et) => (
                      <option key={et.id} value={et.id}>
                        {et.name} ({et.code}) - {et.category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Academic Year <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={academicYearId}
                    onChange={(e) => {
                      setAcademicYearId(e.target.value);
                      setTermId('');
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Select Year...</option>
                    {academicYears.map((ay) => (
                      <option key={ay.id} value={ay.id}>
                        {ay.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Term / Semester
                  </label>
                  <select
                    value={termId}
                    onChange={(e) => setTermId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="">All Terms / Not bound</option>
                    {(academicYears.find((y) => y.id === academicYearId)?.terms || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Description & Context
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="Overview of curriculum units evaluated and institutional objectives..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Invigilation Guidelines & Student Instructions
                </label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  placeholder="1. Permitted apparatus (calculators, geometry boxes).&#10;2. Arrival timing and reporting procedures..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          )}

          {/* STEP 2: SCOPE & COHORT */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Step 2: Target Cohort Scoping & Class Assignment
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Assessment Scope Level
                  </label>
                  <select
                    value={scopeType}
                    onChange={(e) => setScopeType(e.target.value as AssessmentScopeType)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="ENTIRE_CLASS">Entire Academic Class / Grade</option>
                    <option value="SPECIFIC_SECTION">Specific Section(s)</option>
                    <option value="ACADEMIC_LEVEL">Academic Level (e.g., Secondary School)</option>
                    <option value="WHOLE_SCHOOL">Whole Campus / School-Wide</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Academic Class / Grade <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={classId}
                    onChange={(e) => {
                      setClassId(e.target.value);
                      setSelectedSectionIds([]);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 font-medium"
                    required
                  >
                    <option value="">Select target class...</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.studentsCount || 0} students enrolled)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Sections Selector */}
              {availableSections.length > 0 && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Sections Participation ({selectedSectionIds.length === 0 ? 'All Sections' : `${selectedSectionIds.length} Selected`})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedSectionIds(
                          selectedSectionIds.length === availableSections.length
                            ? []
                            : availableSections.map((s) => s.id)
                        )
                      }
                      className="text-xs text-purple-700 hover:underline font-medium"
                    >
                      {selectedSectionIds.length === availableSections.length
                        ? 'Deselect All'
                        : 'Select All Sections'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {availableSections.map((sec) => {
                      const isChecked = selectedSectionIds.includes(sec.id);
                      return (
                        <label
                          key={sec.id}
                          className={`p-2.5 rounded-lg border text-xs flex items-center space-x-2 cursor-pointer transition-colors ${
                            isChecked
                              ? 'bg-purple-50 border-purple-300 text-purple-900 font-semibold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedSectionIds([...selectedSectionIds, sec.id]);
                              } else {
                                setSelectedSectionIds(selectedSectionIds.filter((id) => id !== sec.id));
                              }
                            }}
                            className="w-4 h-4 text-purple-600 rounded border-slate-300"
                          />
                          <span>{sec.name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 3: SCHEDULE & GRADING */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Step 3: Schedule, Assessment Windows & Grading Framework
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Examination Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Examination End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Grading Method
                  </label>
                  <select
                    value={gradingMethod}
                    onChange={(e) => setGradingMethod(e.target.value as GradingMethod)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  >
                    <option value="LETTER_GRADE">Letter Grade (A*–U)</option>
                    <option value="GPA">Grade Point Average (GPA)</option>
                    <option value="PERCENTAGE">Percentage Only (%)</option>
                    <option value="MARKS_ONLY">Raw Marks Only</option>
                    <option value="PASS_FAIL">Competency Pass / Fail</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Master Grading Scheme <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={gradingSchemeId}
                    onChange={(e) => setGradingSchemeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    required
                  >
                    <option value="">Select Grading Scheme...</option>
                    {gradingSchemes.map((gs) => (
                      <option key={gs.id} value={gs.id}>
                        {gs.name} ({gs.method}) {gs.isDefault ? '— Default' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Overall Weight in Term Result (%)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={weight}
                      onChange={(e) => setWeight(Number(e.target.value))}
                      className="w-full px-3 py-2 pr-8 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    />
                    <span className="absolute right-3 top-2 text-xs text-slate-400 font-bold">%</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Result Calculation Mode
                </label>
                <select
                  value={resultCalculationMode}
                  onChange={(e) => setResultCalculationMode(e.target.value as ResultCalculationMode)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="WEIGHTED_COMPONENTS">
                    Weighted Components Aggregation (Components contribute by defined % weights)
                  </option>
                  <option value="SIMPLE_SUM">
                    Simple Mark Sum (Direct addition of theory + practical marks)
                  </option>
                  <option value="BEST_OF_COMPONENTS">
                    Best of Components (Highest score among component attempts)
                  </option>
                </select>
              </div>
            </div>
          )}

          {/* STEP 4: SUBJECT PARTICIPATION */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                    Step 4: Participating Subjects Configuration
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enable subjects for this assessment and establish maximum and passing marks.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const availableToAdd = allMasterSubjects.filter(
                      (ms) => !subjects.some((s) => s.subjectId === ms.id)
                    );
                    if (availableToAdd.length > 0) {
                      const next = availableToAdd[0];
                      setSubjects([
                        ...subjects,
                        {
                          id: `asub_${Date.now()}`,
                          assessmentId: '',
                          subjectId: next.id,
                          subjectName: next.name,
                          subjectCode: next.code,
                          departmentId: next.departmentId,
                          departmentName: next.departmentName,
                          maximumMarks: 100,
                          passingMarks: 40,
                          weight: 100,
                          gradingMethod,
                          isCompulsory: true,
                          isOptional: false,
                          included: true,
                          componentMode: 'STANDALONE',
                          displayOrder: subjects.length + 1,
                          createdAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString(),
                          components: [],
                        },
                      ]);
                    } else {
                      addToast('All catalog subjects are already added.', 'info');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg flex items-center space-x-1 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Subject from Catalog</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-3 w-16 text-center">Include</th>
                      <th className="p-3">Subject Name & Code</th>
                      <th className="p-3 w-28">Requirement</th>
                      <th className="p-3 w-24">Max Marks</th>
                      <th className="p-3 w-24">Pass Marks</th>
                      <th className="p-3 w-36">Component Mode</th>
                      <th className="p-3 w-12 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {subjects.map((subj, idx) => (
                      <tr key={subj.id || idx} className={subj.included ? 'hover:bg-slate-50' : 'bg-slate-50/60 opacity-60'}>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={subj.included}
                            onChange={(e) => {
                              const updated = [...subjects];
                              updated[idx].included = e.target.checked;
                              setSubjects(updated);
                            }}
                            className="w-4 h-4 text-purple-600 rounded border-slate-300"
                          />
                        </td>
                        <td className="p-3">
                          <span className="font-semibold text-slate-800 block">{subj.subjectName}</span>
                          <span className="font-mono text-[10px] text-slate-500">{subj.subjectCode}</span>
                        </td>
                        <td className="p-3">
                          <select
                            value={subj.isCompulsory ? 'compulsory' : 'optional'}
                            onChange={(e) => {
                              const updated = [...subjects];
                              updated[idx].isCompulsory = e.target.value === 'compulsory';
                              updated[idx].isOptional = e.target.value === 'optional';
                              setSubjects(updated);
                            }}
                            className="px-2 py-1 border border-slate-200 rounded text-xs"
                          >
                            <option value="compulsory">Compulsory</option>
                            <option value="optional">Optional</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={subj.maximumMarks}
                            onChange={(e) => {
                              const updated = [...subjects];
                              updated[idx].maximumMarks = Number(e.target.value);
                              setSubjects(updated);
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs font-semibold"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min={0}
                            max={subj.maximumMarks}
                            value={subj.passingMarks}
                            onChange={(e) => {
                              const updated = [...subjects];
                              updated[idx].passingMarks = Number(e.target.value);
                              setSubjects(updated);
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs font-semibold"
                          />
                        </td>
                        <td className="p-3">
                          <select
                            value={subj.componentMode}
                            onChange={(e) => {
                              const updated = [...subjects];
                              const newMode = e.target.value as 'STANDALONE' | 'WITH_COMPONENTS';
                              updated[idx].componentMode = newMode;
                              if (newMode === 'WITH_COMPONENTS' && (!updated[idx].components || updated[idx].components.length === 0)) {
                                updated[idx].components = [
                                  {
                                    id: `cmp_${Date.now()}_1`,
                                    assessmentId: '',
                                    subjectId: subj.subjectId,
                                    name: 'Paper 1 Theory',
                                    code: 'TH',
                                    componentType: 'THEORY',
                                    maximumMarks: Math.round(subj.maximumMarks * 0.7),
                                    passingMarks: Math.round(subj.passingMarks * 0.7),
                                    weight: 70,
                                    duration: 90,
                                    sequence: 1,
                                    isRequired: true,
                                    status: 'active',
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString(),
                                  },
                                  {
                                    id: `cmp_${Date.now()}_2`,
                                    assessmentId: '',
                                    subjectId: subj.subjectId,
                                    name: 'Paper 2 Practical',
                                    code: 'PR',
                                    componentType: 'PRACTICAL',
                                    maximumMarks: Math.round(subj.maximumMarks * 0.3),
                                    passingMarks: Math.round(subj.passingMarks * 0.3),
                                    weight: 30,
                                    duration: 60,
                                    sequence: 2,
                                    isRequired: true,
                                    status: 'active',
                                    createdAt: new Date().toISOString(),
                                    updatedAt: new Date().toISOString(),
                                  },
                                ];
                              }
                              setSubjects(updated);
                            }}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                          >
                            <option value="STANDALONE">Single Paper (Standalone)</option>
                            <option value="WITH_COMPONENTS">Multiple Sub-Components</option>
                          </select>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => setSubjects(subjects.filter((_, i) => i !== idx))}
                            className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* STEP 5: COMPONENT BREAKDOWN */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Step 5: Component Breakdown by Subject
                </h3>
                <p className="text-xs text-slate-500">
                  Configure theory, practical, oral, and coursework components with their respective weights and time limits.
                </p>
              </div>

              {subjects.filter((s) => s.included && s.componentMode === 'WITH_COMPONENTS').length === 0 ? (
                <div className="p-6 bg-slate-50 border border-dashed border-slate-300 rounded-xl text-center">
                  <p className="text-xs text-slate-600 font-medium">
                    All participating subjects are currently set to <strong>Single Paper (Standalone)</strong> mode.
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    To break down a subject into Theory, Lab, or Viva components, set its Component Mode to "Multiple Sub-Components" in Step 4.
                  </p>
                </div>
              ) : (
                subjects
                  .filter((s) => s.included && s.componentMode === 'WITH_COMPONENTS')
                  .map((subj, sIdx) => {
                    const subComponentSum = (subj.components || []).reduce(
                      (acc, c) => acc + (c.maximumMarks || 0),
                      0
                    );
                    const sumMatches = subComponentSum === subj.maximumMarks;

                    return (
                      <div key={subj.id || sIdx} className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <div>
                            <span className="font-bold text-slate-800 text-sm">{subj.subjectName}</span>
                            <span className="ml-2 font-mono text-xs text-slate-500">[{subj.subjectCode}]</span>
                            <span className="ml-3 text-xs text-purple-700 font-semibold">
                              Target Subject Max: {subj.maximumMarks}m
                            </span>
                          </div>

                          <div className="flex items-center space-x-3">
                            <span
                              className={`text-xs px-2 py-0.5 rounded font-medium ${
                                sumMatches
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}
                            >
                              Components Sum: {subComponentSum} / {subj.maximumMarks}m
                            </span>

                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...subjects];
                                const currentList = updated.find((x) => x.subjectId === subj.subjectId)?.components || [];
                                const newSeq = currentList.length + 1;
                                currentList.push({
                                  id: `cmp_${Date.now()}_${newSeq}`,
                                  assessmentId: '',
                                  subjectId: subj.subjectId,
                                  name: `Component ${newSeq}`,
                                  code: `C${newSeq}`,
                                  componentType: 'THEORY',
                                  maximumMarks: 50,
                                  passingMarks: 20,
                                  weight: 50,
                                  duration: 60,
                                  sequence: newSeq,
                                  isRequired: true,
                                  status: 'active',
                                  createdAt: new Date().toISOString(),
                                  updatedAt: new Date().toISOString(),
                                });
                                setSubjects(updated);
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg flex items-center space-x-1"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add Sub-Component</span>
                            </button>
                          </div>
                        </div>

                        {/* Components mini-table */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-xs text-left border-collapse">
                            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                              <tr>
                                <th className="p-2 w-20">Code</th>
                                <th className="p-2">Component Name</th>
                                <th className="p-2 w-32">Type</th>
                                <th className="p-2 w-20">Max Marks</th>
                                <th className="p-2 w-20">Pass Marks</th>
                                <th className="p-2 w-20">Weight %</th>
                                <th className="p-2 w-20">Duration</th>
                                <th className="p-2 w-10 text-center">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {(subj.components || []).map((cmp, cIdx) => (
                                <tr key={cmp.id || cIdx} className="hover:bg-slate-50">
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={cmp.code}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].code = e.target.value.toUpperCase();
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 font-mono uppercase font-bold border border-slate-200 rounded text-xs"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={cmp.name}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].name = e.target.value;
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-2 py-1 border border-slate-200 rounded text-xs"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <select
                                      value={cmp.componentType}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].componentType = e.target.value as any;
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs"
                                    >
                                      <option value="THEORY">Theory / Written</option>
                                      <option value="PRACTICAL">Practical / Lab</option>
                                      <option value="ORAL">Oral / Viva</option>
                                      <option value="PROJECT">Project / Artifact</option>
                                      <option value="COURSEWORK">Coursework</option>
                                      <option value="MCQ">MCQ / Computer-Based</option>
                                    </select>
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      min={1}
                                      value={cmp.maximumMarks}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].maximumMarks = Number(e.target.value);
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs font-semibold"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      min={0}
                                      value={cmp.passingMarks}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].passingMarks = Number(e.target.value);
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs font-semibold"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      min={1}
                                      max={100}
                                      value={cmp.weight}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].weight = Number(e.target.value);
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      min={5}
                                      value={cmp.duration || 60}
                                      onChange={(e) => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components[cIdx].duration = Number(e.target.value);
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="w-full px-1.5 py-1 border border-slate-200 rounded text-xs"
                                    />
                                  </td>
                                  <td className="p-2 text-center">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...subjects];
                                        const targetSub = updated.find((x) => x.subjectId === subj.subjectId);
                                        if (targetSub && targetSub.components) {
                                          targetSub.components = targetSub.components.filter((_, i) => i !== cIdx);
                                        }
                                        setSubjects(updated);
                                      }}
                                      className="text-slate-400 hover:text-red-600 p-1"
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
                    );
                  })
              )}
            </div>
          )}

          {/* STEP 6: REVIEW & READINESS AUDIT */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                  Step 6: Final Review & Readiness Engine Audit
                </h3>
                <p className="text-xs text-slate-500">
                  Inspect overall assessment totals, audit verification results, and choose whether to save as draft or lock.
                </p>
              </div>

              {/* Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs text-slate-500 uppercase tracking-wider block font-medium">
                    Total Maximum Marks
                  </span>
                  <div className="text-2xl font-bold text-slate-800 mt-1">
                    {previewAssessment.totalMaximumMarks}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Pass Boundary: {previewAssessment.totalPassingMarks} marks
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs text-slate-500 uppercase tracking-wider block font-medium">
                    Included Subjects
                  </span>
                  <div className="text-2xl font-bold text-slate-800 mt-1">
                    {previewAssessment.subjectsCount}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {previewAssessment.componentsCount} total sub-components
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs text-slate-500 uppercase tracking-wider block font-medium">
                    Examination Window
                  </span>
                  <div className="text-sm font-bold text-slate-800 mt-1">
                    {previewAssessment.startDate} → {previewAssessment.endDate}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Cohort: {previewAssessment.className || 'General'}
                  </span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-xs text-slate-500 uppercase tracking-wider block font-medium">
                    Grading Framework
                  </span>
                  <div className="text-sm font-bold text-purple-700 mt-1">
                    {previewAssessment.gradingMethod}
                  </div>
                  <span className="text-[11px] text-slate-500 truncate block">
                    {previewAssessment.gradingSchemeName || 'Not bound'}
                  </span>
                </div>
              </div>

              {/* Readiness Banner */}
              <div
                className={`p-4 rounded-xl border flex items-center space-x-3 ${
                  readiness.isReady
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                {readiness.isReady ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-red-600 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-sm">
                    {readiness.isReady
                      ? 'Readiness Check Passed: Ready for Examination Locking'
                      : `Readiness Blockers Detected (${readiness.blockers.length} issues)`}
                  </h4>
                  <p className="text-xs mt-0.5">
                    {readiness.isReady
                      ? 'All structural parameters, subject weights, and sub-components are mathematically valid.'
                      : 'You can save as Draft or Configuring, but the assessment cannot be locked until blockers are resolved.'}
                  </p>
                </div>
              </div>

              {/* Blockers list */}
              {readiness.blockers.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-red-700 uppercase tracking-wider">
                    Unresolved Blockers
                  </h4>
                  <div className="space-y-1.5">
                    {readiness.blockers.map((b, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-red-50/60 border border-red-200 rounded-lg flex items-start space-x-2 text-xs text-red-800"
                      >
                        <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold mr-1">[{b.code}]</span>
                          <span>{b.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Warnings list */}
              {readiness.warnings.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold text-amber-700 uppercase tracking-wider">
                    Warnings & Advisories
                  </h4>
                  <div className="space-y-1.5">
                    {readiness.warnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-amber-50/60 border border-amber-200 rounded-lg flex items-start space-x-2 text-xs text-amber-800"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold mr-1">[{w.code}]</span>
                          <span>{w.message}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Wizard Footer Navigation */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg flex items-center space-x-1 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Step</span>
              </button>
            )}
          </div>

          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => handleSave('DRAFT')}
              className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg transition-colors"
            >
              Save as Draft
            </button>

            {currentStep < 6 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep + 1)}
                className="px-5 py-2 text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 rounded-lg flex items-center space-x-1.5 transition-colors shadow-sm"
              >
                <span>Continue to Step {currentStep + 1}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('CONFIGURING')}
                  className="px-4 py-2 text-xs font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-lg flex items-center space-x-1.5 transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Setup (In Progress)</span>
                </button>

                <button
                  type="button"
                  disabled={!readiness.isReady}
                  onClick={() => handleSave('READY_AND_LOCKED')}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg flex items-center space-x-1.5 transition-colors shadow-sm"
                >
                  <Lock className="w-4 h-4" />
                  <span>Save & Lock for Examination</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
