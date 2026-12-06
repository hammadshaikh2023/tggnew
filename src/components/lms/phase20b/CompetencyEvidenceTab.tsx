import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  Paperclip,
  CheckCircle2,
  Clock,
  MessageCircle,
  FileText,
  User,
  Star,
  X,
  Save,
  Send,
  ExternalLink,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  CompetencyEvidence,
  EvidenceType,
  EvidenceStatus,
  MasteryScale,
} from '../../../types/learningOutcomes';
import { competencyEvidenceService } from '../../../services/lms/competencyEvidenceService';
import { learningOutcomeService } from '../../../services/lms/learningOutcomeService';

interface CompetencyEvidenceTabProps {
  session: UserSession;
}

const EVIDENCE_TYPES: EvidenceType[] = [
  'WORK_SAMPLE',
  'OBSERVATION',
  'AUDIO_VIDEO',
  'ARTIFACT',
  'SELF_REFLECTION',
  'QUIZ_RESULT',
  'PROJECT',
  'PERFORMANCE',
];

export const CompetencyEvidenceTab: React.FC<CompetencyEvidenceTabProps> = ({ session }) => {
  const [evidenceList, setEvidenceList] = useState<CompetencyEvidence[]>([]);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<EvidenceType | 'ALL'>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<EvidenceStatus | 'ALL'>('ALL');

  // Detail Modal
  const [viewingEvidence, setViewingEvidence] = useState<CompetencyEvidence | null>(null);
  const [replyFeedback, setReplyFeedback] = useState('');
  const [newMastery, setNewMastery] = useState<MasteryScale>('PROFICIENT');

  // Student Reflection Modal / Box
  const [isAddingReflection, setIsAddingReflection] = useState(false);
  const [reflectionText, setReflectionText] = useState('');
  const [confidenceScore, setConfidenceScore] = useState(4);
  const [questionsRaised, setQuestionsRaised] = useState('');

  // Create Evidence Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createStudentName, setCreateStudentName] = useState('Alex Morgan');
  const [createStudentId, setCreateStudentId] = useState('usr-student-alex');
  const [createTitle, setCreateTitle] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createNotes, setCreateNotes] = useState('');
  const [createType, setCreateType] = useState<EvidenceType>('WORK_SAMPLE');
  const [createMastery, setCreateMastery] = useState<MasteryScale>('PROFICIENT');
  const [createOutcomeId, setCreateOutcomeId] = useState('lo-sci-001');

  const loadData = () => {
    const list = competencyEvidenceService.getAllEvidence(session.organizationId, session.campusId, {
      evidenceType: selectedType === 'ALL' ? undefined : selectedType,
      status: selectedStatus === 'ALL' ? undefined : selectedStatus,
      search: search.trim() || undefined,
    });
    setEvidenceList(list);
  };

  useEffect(() => {
    loadData();
  }, [session, selectedType, selectedStatus, search]);

  const handleOpenDetail = (evd: CompetencyEvidence) => {
    setViewingEvidence(evd);
    setReplyFeedback(evd.teacherFeedback || '');
    setNewMastery(evd.masteryDemonstrated);
    setIsAddingReflection(false);
  };

  const handleSaveFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingEvidence) return;

    const updated = competencyEvidenceService.addTeacherFeedback(
      viewingEvidence.id,
      replyFeedback.trim(),
      newMastery,
      session
    );
    setViewingEvidence(updated);
    loadData();
  };

  const handleSubmitStudentReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingEvidence || !reflectionText.trim()) return;

    const updated = competencyEvidenceService.addStudentReflection(
      viewingEvidence.id,
      {
        submittedAt: new Date().toISOString(),
        reflectionText: reflectionText.trim(),
        confidenceRating: confidenceScore,
        questionsRaised: questionsRaised.trim() || undefined,
      },
      session
    );

    setViewingEvidence(updated);
    setIsAddingReflection(false);
    loadData();
  };

  const handleCreateEvidence = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createTitle.trim()) return;

    competencyEvidenceService.createEvidence(
      {
        organizationId: session.organizationId,
        campusId: session.campusId || 'campus-main',
        studentId: createStudentId,
        studentName: createStudentName,
        teacherId: session.userId,
        teacherName: session.fullName || 'Teacher Observer',
        subjectId: 'sub-science-08',
        subjectName: 'Integrated Sciences',
        gradeId: 'grade-08',
        gradeName: 'Grade 8',
        courseId: 'crs-sci-801',
        outcomeIds: [createOutcomeId],
        title: createTitle.trim(),
        description: createDesc.trim() || 'Authentic work sample observed during class session.',
        observationNotes: createNotes.trim() || 'Demonstrated consistent procedural competence.',
        evidenceType: createType,
        attachments: [
          {
            id: `att-${Date.now()}`,
            fileName: 'authentic_student_work.pdf',
            fileType: 'application/pdf',
            fileSize: '1.8 MB',
            url: '#',
          },
        ],
        masteryDemonstrated: createMastery,
        teacherFeedback: 'Commendable application of core principles.',
        dateObserved: new Date().toISOString(),
        status: 'VERIFIED',
      },
      session
    );

    setIsCreateModalOpen(false);
    setCreateTitle('');
    setCreateDesc('');
    setCreateNotes('');
    loadData();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400">
                <Sparkles className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Authentic Competency Evidence & Observations
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Capture student work samples, experimental recordings, lab journals, teacher observation notes, and self-reflections.
            </p>
          </div>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Upload Evidence Sample
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, title, or observation notes..."
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-hidden focus:ring-2 focus:ring-cyan-500"
          />
        </div>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value as EvidenceType | 'ALL')}
          aria-label="Filter by evidence type"
          className="text-sm px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
        >
          <option value="ALL">All Evidence Types</option>
          {EVIDENCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value as EvidenceStatus | 'ALL')}
          aria-label="Filter by review status"
          className="text-sm px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-medium"
        >
          <option value="ALL">All Review Statuses</option>
          <option value="VERIFIED">VERIFIED</option>
          <option value="PENDING_REVIEW">PENDING REVIEW</option>
          <option value="MODERATED">MODERATED</option>
          <option value="ARCHIVED">ARCHIVED</option>
        </select>
      </div>

      {/* Evidence Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {evidenceList.map((evd) => (
          <div
            key={evd.id}
            onClick={() => handleOpenDetail(evd)}
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 hover:border-cyan-400 dark:hover:border-cyan-600 transition-all cursor-pointer flex flex-col justify-between shadow-2xs group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold text-slate-400">
                  {evd.evidenceNumber}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-cyan-100 dark:bg-cyan-950/70 text-cyan-700 dark:text-cyan-300">
                  {evd.evidenceType.replace('_', ' ')}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors line-clamp-1">
                  {evd.title}
                </h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                  {evd.description}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Student:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{evd.studentName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Demonstrated:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    {evd.masteryDemonstrated}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Observed By:</span>
                  <span className="text-slate-700 dark:text-slate-300">{evd.teacherName}</span>
                </div>
              </div>

              {evd.attachments.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>{evd.attachments.length} attachment(s)</span>
                </div>
              )}

              {evd.studentReflection && (
                <div className="text-[11px] bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 p-2 rounded-lg text-amber-800 dark:text-amber-300">
                  <span className="font-bold">Student Reflection: </span>
                  <span className="italic line-clamp-1">"{evd.studentReflection.reflectionText}"</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400 mt-4">
              <span>{new Date(evd.dateObserved).toLocaleDateString()}</span>
              <span className="font-semibold text-cyan-600 dark:text-cyan-400 group-hover:underline">
                View & Feedback &rarr;
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* DETAIL & FEEDBACK MODAL */}
      {viewingEvidence && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div>
                <span className="text-xs font-mono font-bold text-cyan-600 dark:text-cyan-400">
                  {viewingEvidence.evidenceNumber}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {viewingEvidence.title}
                </h3>
              </div>
              <button
                onClick={() => setViewingEvidence(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              {/* Evidence Overview */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs">
                <div>
                  <span className="text-slate-500 block">Student</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {viewingEvidence.studentName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Observer / Teacher</span>
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    {viewingEvidence.teacherName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Demonstrated Tier</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                    {viewingEvidence.masteryDemonstrated}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Observed Date</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {new Date(viewingEvidence.dateObserved).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Description & Observation Notes */}
              <div className="space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Context & Description
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {viewingEvidence.description}
                  </p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Detailed Observation Notes
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700">
                    {viewingEvidence.observationNotes}
                  </p>
                </div>
              </div>

              {/* Attachments */}
              {viewingEvidence.attachments.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Evidence Artifacts & Attachments ({viewingEvidence.attachments.length})
                  </h4>
                  <div className="space-y-2">
                    {viewingEvidence.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="p-3 rounded-lg bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Paperclip className="w-4 h-4 text-indigo-500" />
                          <div>
                            <span className="font-bold text-slate-800 dark:text-slate-100 block">
                              {att.fileName}
                            </span>
                            <span className="text-[10px] text-slate-400">{att.fileSize} • {att.fileType}</span>
                          </div>
                        </div>
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
                        >
                          View Artifact <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Student Self-Reflection Section */}
              <div className="p-4 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                    <Star className="w-4 h-4 text-amber-500" />
                    Student Self-Reflection
                  </h4>
                  {!viewingEvidence.studentReflection && !isAddingReflection && (
                    <button
                      onClick={() => setIsAddingReflection(true)}
                      className="text-xs text-amber-700 dark:text-amber-400 font-semibold hover:underline cursor-pointer"
                    >
                      + Add Reflection
                    </button>
                  )}
                </div>

                {viewingEvidence.studentReflection ? (
                  <div className="space-y-2 text-xs">
                    <p className="text-amber-900 dark:text-amber-200 italic">
                      "{viewingEvidence.studentReflection.reflectionText}"
                    </p>
                    <div className="flex items-center gap-4 text-[11px] text-amber-700 dark:text-amber-400">
                      <span>Confidence Level: <strong>{viewingEvidence.studentReflection.confidenceRating}/5</strong></span>
                      {viewingEvidence.studentReflection.questionsRaised && (
                        <span>Question Raised: <em>{viewingEvidence.studentReflection.questionsRaised}</em></span>
                      )}
                    </div>
                  </div>
                ) : isAddingReflection ? (
                  <form onSubmit={handleSubmitStudentReflection} className="space-y-3 pt-2">
                    <textarea
                      required
                      rows={3}
                      value={reflectionText}
                      onChange={(e) => setReflectionText(e.target.value)}
                      placeholder="What challenged you during this activity? What did you discover?"
                      className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Confidence Rating (1 to 5)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="5"
                          value={confidenceScore}
                          onChange={(e) => setConfidenceScore(Number(e.target.value))}
                          className="w-full px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Curiosity / Questions Raised
                        </label>
                        <input
                          type="text"
                          value={questionsRaised}
                          onChange={(e) => setQuestionsRaised(e.target.value)}
                          placeholder="e.g. Can we test this with saltwater?"
                          className="w-full px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAddingReflection(false)}
                        className="px-3 py-1 text-xs text-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded cursor-pointer"
                      >
                        Submit Reflection
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-amber-700 dark:text-amber-400 italic">
                    Student has not yet submitted a reflective commentary for this evidence.
                  </p>
                )}
              </div>

              {/* Teacher Feedback & Calibration Form */}
              <form onSubmit={handleSaveFeedback} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl space-y-4">
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 text-cyan-600" />
                  Teacher Feedback & Mastery Calibration
                </h4>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Calibrate Demonstrated Mastery Tier
                  </label>
                  <select
                    value={newMastery}
                    onChange={(e) => setNewMastery(e.target.value as MasteryScale)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="ADVANCED">ADVANCED (Exceeds expectations)</option>
                    <option value="PROFICIENT">PROFICIENT (Solid mastery)</option>
                    <option value="DEVELOPING">DEVELOPING (Needs guidance)</option>
                    <option value="EMERGING">EMERGING (Early attempts)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Qualitative Feedback for Student & Family
                  </label>
                  <textarea
                    rows={3}
                    value={replyFeedback}
                    onChange={(e) => setReplyFeedback(e.target.value)}
                    placeholder="Provide specific, actionable, encouraging feedback on student evidence..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer shadow-sm"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Teacher Feedback
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* CREATE EVIDENCE MODAL */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-600" />
                Record Competency Evidence
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateEvidence} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Student *
                  </label>
                  <select
                    value={createStudentId}
                    onChange={(e) => {
                      setCreateStudentId(e.target.value);
                      const name = e.target.value === 'usr-student-alex' ? 'Alex Morgan' : e.target.value === 'usr-student-maya' ? 'Maya Lin' : 'Jordan Patel';
                      setCreateStudentName(name);
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-semibold"
                  >
                    <option value="usr-student-alex">Alex Morgan (08-A-01)</option>
                    <option value="usr-student-maya">Maya Lin (08-A-02)</option>
                    <option value="usr-student-jordan">Jordan Patel (08-A-03)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Evidence Type *
                  </label>
                  <select
                    value={createType}
                    onChange={(e) => setCreateType(e.target.value as EvidenceType)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {EVIDENCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Evidence Title *
                </label>
                <input
                  type="text"
                  required
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  placeholder="e.g. Photosynthesis Rate Curve Graph"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Observation Notes & Empirical Context *
                </label>
                <textarea
                  required
                  rows={3}
                  value={createNotes}
                  onChange={(e) => setCreateNotes(e.target.value)}
                  placeholder="Note specific laboratory technique, mathematical calculation accuracy, or student defense..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Initial Mastery Tier
                  </label>
                  <select
                    value={createMastery}
                    onChange={(e) => setCreateMastery(e.target.value as MasteryScale)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="ADVANCED">ADVANCED</option>
                    <option value="PROFICIENT">PROFICIENT</option>
                    <option value="DEVELOPING">DEVELOPING</option>
                    <option value="EMERGING">EMERGING</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Associated Learning Outcome
                  </label>
                  <select
                    value={createOutcomeId}
                    onChange={(e) => setCreateOutcomeId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="lo-sci-001">SCI-8-LO-01 (Cellular Respiration)</option>
                    <option value="lo-sci-002">SCI-8-LO-02 (Controlled Lab Investigation)</option>
                    <option value="lo-math-001">MATH-8-LO-01 (Linear Modeling)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white cursor-pointer shadow-sm"
                >
                  Save Evidence
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
