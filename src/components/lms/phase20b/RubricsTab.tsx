import React, { useState, useEffect } from 'react';
import {
  FileCheck2,
  Plus,
  Search,
  CheckCircle2,
  Star,
  Award,
  ChevronDown,
  ChevronUp,
  X,
  Save,
  UserCheck,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  RubricTemplate,
  RubricAssessment,
  RubricCriterion,
  CriterionAssessmentScore,
} from '../../../types/learningOutcomes';
import { rubricService } from '../../../services/lms/rubricService';

interface RubricsTabProps {
  session: UserSession;
}

interface SelectedScoreEntry {
  levelId: string;
  points: number;
  feedback: string;
}

export const RubricsTab: React.FC<RubricsTabProps> = ({ session }) => {
  const [templates, setTemplates] = useState<RubricTemplate[]>([]);
  const [assessments, setAssessments] = useState<RubricAssessment[]>([]);
  const [search, setSearch] = useState('');
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);

  // Assess Student Modal
  const [evaluatingTemplate, setEvaluatingTemplate] = useState<RubricTemplate | null>(null);
  const [evalStudentName, setEvalStudentName] = useState('Alex Morgan');
  const [evalStudentId, setEvalStudentId] = useState('usr-student-alex');
  const [selectedScores, setSelectedScores] = useState<Record<string, SelectedScoreEntry>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [nextSteps, setNextSteps] = useState('');

  // Create Template Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDesc, setNewTemplateDesc] = useState('');
  const [newSubject, setNewSubject] = useState('Integrated Sciences');
  const [newGrade, setNewGrade] = useState('Grade 8');

  const loadData = () => {
    const list = rubricService.getAllTemplates(session.organizationId, session.campusId, {
      search: search.trim() || undefined,
    });
    setTemplates(list);

    const asmts = rubricService.getAllAssessments(session.organizationId, session.campusId);
    setAssessments(asmts);

    if (list.length > 0 && !expandedTemplateId) {
      setExpandedTemplateId(list[0].id);
    }
  };

  useEffect(() => {
    loadData();
  }, [session, search]);

  const handleOpenEvaluate = (template: RubricTemplate) => {
    setEvaluatingTemplate(template);
    // Initialize criteria selections
    const initial: Record<string, SelectedScoreEntry> = {};
    template.criteria.forEach((crit) => {
      const defaultLevel = crit.levels[crit.levels.length - 2] || crit.levels[0];
      initial[crit.id] = {
        levelId: defaultLevel.id,
        points: defaultLevel.points,
        feedback: '',
      };
    });
    setSelectedScores(initial);
    setOverallFeedback('');
    setNextSteps('');
  };

  const handleSelectLevel = (critId: string, levelId: string, points: number) => {
    setSelectedScores((prev) => ({
      ...prev,
      [critId]: {
        ...prev[critId],
        levelId,
        points,
      },
    }));
  };

  const handleCritFeedbackChange = (critId: string, text: string) => {
    setSelectedScores((prev) => ({
      ...prev,
      [critId]: {
        ...prev[critId],
        feedback: text,
      },
    }));
  };

  const calculateTotal = (): number => {
    let sum = 0;
    for (const key of Object.keys(selectedScores)) {
      sum += selectedScores[key]?.points || 0;
    }
    return sum;
  };

  const handleSaveEvaluation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evaluatingTemplate) return;

    const total = calculateTotal();
    const criteriaScores: CriterionAssessmentScore[] = evaluatingTemplate.criteria.map((crit) => {
      const sel = selectedScores[crit.id];
      const levelObj = crit.levels.find((l) => l.id === sel?.levelId) || crit.levels[0];
      const maxPts = Math.max(...crit.levels.map((l) => l.points));
      return {
        criterionId: crit.id,
        criterionTitle: crit.title,
        selectedLevelId: levelObj.id,
        levelName: levelObj.name,
        levelNumber: levelObj.levelNumber,
        pointsAwarded: sel?.points || levelObj.points,
        maxPoints: maxPts,
        qualitativeFeedback: sel?.feedback || 'Demonstrated criteria benchmark expectations.',
      };
    });

    rubricService.createAssessment(
      {
        organizationId: session.organizationId,
        campusId: session.campusId || 'campus-main',
        templateId: evaluatingTemplate.id,
        templateName: evaluatingTemplate.name,
        studentId: evalStudentId,
        studentName: evalStudentName,
        teacherId: session.userId,
        teacherName: session.fullName || 'Teacher Evaluator',
        courseId: 'crs-sci-801',
        activityTitle: 'Lab / Performance Observation Evaluation',
        criteriaScores,
        totalScore: total,
        maxScore: evaluatingTemplate.maxScore,
        overallFeedback: overallFeedback.trim() || 'Thorough work meeting designated learning standards.',
        nextSteps: nextSteps.trim() || 'Review feedback notes to deepen analytical justifications.',
        dateAssessed: new Date().toISOString(),
        status: 'PUBLISHED',
      },
      session
    );

    setEvaluatingTemplate(null);
    loadData();
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTemplateName.trim()) return;

    const defaultCriteria: RubricCriterion[] = [
      {
        id: `crit-${Date.now()}-1`,
        code: 'CRIT-01',
        title: 'Conceptual Comprehension & Execution',
        description: 'Clarity, accuracy, and depth of foundational principles.',
        weight: 50,
        levels: [
          { id: 'l1', levelNumber: 1, name: 'Beginning', points: 1, description: 'Basic familiarity with evident gaps.', descriptorGuidance: 'Review basic terms.' },
          { id: 'l2', levelNumber: 2, name: 'Developing', points: 2, description: 'Satisfactory understanding with minor inconsistencies.', descriptorGuidance: 'Enhance consistency.' },
          { id: 'l3', levelNumber: 3, name: 'Proficient', points: 3, description: 'Solid mastery meeting curriculum benchmarks.', descriptorGuidance: 'Expected benchmark.' },
          { id: 'l4', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Deep insight exceeding grade-level expectations.', descriptorGuidance: 'Superior demonstration.' },
        ],
      },
      {
        id: `crit-${Date.now()}-2`,
        code: 'CRIT-02',
        title: 'Methodology & Communication Clarity',
        description: 'Systematic approach, precision of vocabulary, and evidence-based justification.',
        weight: 50,
        levels: [
          { id: 'l5', levelNumber: 1, name: 'Beginning', points: 1, description: 'Unstructured presentation or missing steps.', descriptorGuidance: 'Structure method.' },
          { id: 'l6', levelNumber: 2, name: 'Developing', points: 2, description: 'Understandable structure but sparse justification.', descriptorGuidance: 'Support with evidence.' },
          { id: 'l7', levelNumber: 3, name: 'Proficient', points: 3, description: 'Well-reasoned argumentation with correct terminology.', descriptorGuidance: 'Clear communication.' },
          { id: 'l8', levelNumber: 4, name: 'Exemplary', points: 4, description: 'Eloquent, rigorous defense with publication-grade clarity.', descriptorGuidance: 'Mastery in communication.' },
        ],
      },
    ];

    rubricService.createTemplate(
      {
        organizationId: session.organizationId,
        campusId: session.campusId || 'campus-main',
        name: newTemplateName.trim(),
        description: newTemplateDesc.trim() || 'Standardized rubric for formative assessment.',
        subjectId: 'sub-science-08',
        subjectName: newSubject,
        gradeId: 'grade-08',
        gradeName: newGrade,
        status: 'ACTIVE',
        scoringType: 'ANALYTIC',
        maxScore: 8,
        criteria: defaultCriteria,
        createdBy: session.fullName || session.userId,
      },
      session
    );

    setIsCreateModalOpen(false);
    setNewTemplateName('');
    setNewTemplateDesc('');
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                <FileCheck2 className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Multi-Criteria Rubric Templates & Assessments
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Construct standards-aligned rubrics with transparent performance levels (Beginning to Exemplary) and evaluate student work.
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Create Rubric Template
          </button>
        </div>
      </div>

      {/* Search Toolbar */}
      <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rubric templates by name or description..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-violet-500"
          />
        </div>
      </div>

      {/* Rubric Templates Accordions */}
      <div className="space-y-4">
        {templates.map((tpl) => {
          const isExpanded = expandedTemplateId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs"
            >
              <div
                onClick={() => setExpandedTemplateId(isExpanded ? null : tpl.id)}
                className="p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-violet-700 dark:text-violet-300">
                      {tpl.templateNumber}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      v{tpl.version}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      {tpl.scoringType}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {tpl.name}
                  </h3>
                  <p className="text-xs text-slate-500">{tpl.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEvaluate(tpl);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Evaluate Student
                  </button>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </div>

              {/* Expanded Criteria Matrix */}
              {isExpanded && (
                <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                    <span>Performance Criteria Matrix ({tpl.criteria.length} Criteria, Max {tpl.maxScore} Pts)</span>
                  </div>

                  <div className="space-y-4">
                    {tpl.criteria.map((crit) => (
                      <div
                        key={crit.id}
                        className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-mono text-xs font-bold text-slate-400 mr-2">
                              {crit.code}
                            </span>
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {crit.title}
                            </span>
                            <p className="text-xs text-slate-500 mt-0.5">{crit.description}</p>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            Weight: {crit.weight}%
                          </span>
                        </div>

                        {/* Level Columns */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                          {crit.levels.map((lvl) => (
                            <div
                              key={lvl.id}
                              className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                                  {lvl.name}
                                </span>
                                <span className="text-xs font-mono font-bold text-violet-600 dark:text-violet-400">
                                  {lvl.points} pts
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-tight">
                                {lvl.description}
                              </p>
                              <span className="text-[10px] text-slate-400 italic block pt-1">
                                {lvl.descriptorGuidance}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Recent Evaluations History */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-600" />
          Recorded Rubric Assessments ({assessments.length})
        </h3>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {assessments.map((a) => (
            <div key={a.id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold text-slate-400">{a.assessmentNumber}</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{a.studentName}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-semibold">
                    {a.masteryLevel} ({a.percentageScore}%)
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Rubric: <strong>{a.templateName}</strong> | Evaluated by: {a.teacherName} on {new Date(a.dateAssessed).toLocaleDateString()}
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 italic">
                  "{a.overallFeedback}"
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className="text-sm font-bold font-mono text-slate-800 dark:text-slate-100">
                  {a.totalScore} / {a.maxScore} Pts
                </span>
                <span className="block text-[10px] text-slate-400">Status: {a.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* EVALUATION MODAL */}
      {evaluatingTemplate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-4xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-violet-600" />
                  Evaluate Student Work: {evaluatingTemplate.name}
                </h3>
                <span className="text-xs text-slate-500">Click rubric descriptor levels to assign marks and constructive feedback.</span>
              </div>
              <button
                onClick={() => setEvaluatingTemplate(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEvaluation} className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Student Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Select Student *
                  </label>
                  <select
                    value={evalStudentId}
                    onChange={(e) => {
                      setEvalStudentId(e.target.value);
                      const name = e.target.value === 'usr-student-alex' ? 'Alex Morgan' : e.target.value === 'usr-student-maya' ? 'Maya Lin' : 'Jordan Patel';
                      setEvalStudentName(name);
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="usr-student-alex">Alex Morgan (08-A-01)</option>
                    <option value="usr-student-maya">Maya Lin (08-A-02)</option>
                    <option value="usr-student-jordan">Jordan Patel (08-A-03)</option>
                  </select>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-6 sm:pt-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Total Score</span>
                    <span className="text-2xl font-bold font-mono text-violet-600 dark:text-violet-400">
                      {calculateTotal()} / {evaluatingTemplate.maxScore}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-500 block">Calculated %</span>
                    <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {Math.round((calculateTotal() / (evaluatingTemplate.maxScore || 1)) * 100)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Criteria Scoring Blocks */}
              <div className="space-y-4">
                {evaluatingTemplate.criteria.map((crit) => {
                  const sel = selectedScores[crit.id];
                  return (
                    <div
                      key={crit.id}
                      className="p-4 bg-white dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-mono text-xs font-bold text-slate-400 mr-2">{crit.code}</span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{crit.title}</span>
                        </div>
                        <span className="text-xs font-bold text-violet-600 dark:text-violet-400 font-mono">
                          Awarded: {sel?.points || 0} pts
                        </span>
                      </div>

                      {/* Level Selection Cards */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                        {crit.levels.map((lvl) => {
                          const isSelected = sel?.levelId === lvl.id;
                          return (
                            <button
                              type="button"
                              key={lvl.id}
                              onClick={() => handleSelectLevel(crit.id, lvl.id, lvl.points)}
                              className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                                isSelected
                                  ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/60 ring-2 ring-violet-500'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-100'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className={`text-xs font-bold ${isSelected ? 'text-violet-700 dark:text-violet-300' : 'text-slate-700 dark:text-slate-300'}`}>
                                  {lvl.name}
                                </span>
                                <span className="text-xs font-mono font-bold text-slate-500">
                                  {lvl.points}p
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-tight">
                                {lvl.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div>
                        <input
                          type="text"
                          value={sel?.feedback || ''}
                          onChange={(e) => handleCritFeedbackChange(crit.id, e.target.value)}
                          placeholder={`Add qualitative teacher notes for ${crit.title}...`}
                          className="w-full px-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Overall Narrative Feedback */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Overall Constructive Teacher Feedback *
                  </label>
                  <textarea
                    rows={3}
                    value={overallFeedback}
                    onChange={(e) => setOverallFeedback(e.target.value)}
                    placeholder="Provide supportive, growth-oriented feedback on student mastery and effort..."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Recommended Next Steps & Pedagogical Guidance
                  </label>
                  <input
                    type="text"
                    value={nextSteps}
                    onChange={(e) => setNextSteps(e.target.value)}
                    placeholder="e.g. Focus on quantitative error analysis in next laboratory investigation."
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setEvaluatingTemplate(null)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-700 text-white cursor-pointer shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  Save Assessment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TEMPLATE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-violet-600" />
                Create Rubric Template
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTemplate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Rubric Name *
                </label>
                <input
                  type="text"
                  required
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="e.g. Scientific Inquiry & Experimental Report Rubric"
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newTemplateDesc}
                  onChange={(e) => setNewTemplateDesc(e.target.value)}
                  placeholder="Articulate purpose and performance expectations..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Grade Level
                  </label>
                  <input
                    type="text"
                    value={newGrade}
                    onChange={(e) => setNewGrade(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-700 text-white cursor-pointer shadow-sm"
                >
                  Create Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
