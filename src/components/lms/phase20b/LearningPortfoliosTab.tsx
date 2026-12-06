import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  Award,
  CheckCircle2,
  Clock,
  Sparkles,
  Target,
  Plus,
  BookOpen,
  Quote,
  Calendar,
  X,
  Save,
  User,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentLearningPortfolio,
  PortfolioGoal,
} from '../../../types/learningOutcomes';
import { learningPortfolioService } from '../../../services/lms/learningPortfolioService';

interface LearningPortfoliosTabProps {
  session: UserSession;
}

export const LearningPortfoliosTab: React.FC<LearningPortfoliosTabProps> = ({ session }) => {
  const [selectedStudentId, setSelectedStudentId] = useState('usr-student-alex');
  const [portfolio, setPortfolio] = useState<StudentLearningPortfolio | null>(null);

  // New Goal Modal
  const [isAddGoalModalOpen, setIsAddGoalModalOpen] = useState(false);
  const [goalText, setGoalText] = useState('');
  const [goalOutcomeCode, setGoalOutcomeCode] = useState('SCI-8-LO-02');
  const [goalTargetDate, setGoalTargetDate] = useState('2026-03-15');

  const loadData = () => {
    const p = learningPortfolioService.getPortfolioForStudent(
      selectedStudentId,
      session.organizationId,
      session.campusId || 'campus-main'
    );
    setPortfolio(p);
  };

  useEffect(() => {
    loadData();
  }, [selectedStudentId, session]);

  const handleToggleGoal = (goalId: string) => {
    learningPortfolioService.toggleGoalAchievement(selectedStudentId, goalId);
    loadData();
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalText.trim()) return;

    learningPortfolioService.addPortfolioGoal(
      selectedStudentId,
      {
        outcomeId: 'lo-sci-002',
        outcomeCode: goalOutcomeCode,
        goalText: goalText.trim(),
        targetDate: goalTargetDate,
      },
      session
    );

    setIsAddGoalModalOpen(false);
    setGoalText('');
    loadData();
  };

  if (!portfolio) return null;

  return (
    <div className="space-y-6">
      {/* Student Selector Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-rose-500 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-amber-500/20">
              {portfolio.studentName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {portfolio.studentName}
                </h2>
                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold">
                  {portfolio.gradeName} • {portfolio.sectionName}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {portfolio.bio || 'Continuous learner cultivating authentic competencies and reflective practices.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="text-xs font-semibold text-slate-500">Student Portfolio:</label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3 py-2 text-xs font-bold rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
            >
              <option value="usr-student-alex">Alex Morgan (Grade 8)</option>
              <option value="usr-student-maya">Maya Lin (Grade 8)</option>
              <option value="usr-student-jordan">Jordan Patel (Grade 8)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Grid: Goals & Badges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Learning Goals */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-rose-500" />
              Personal Growth Goals ({portfolio.goals.length})
            </h3>
            <button
              onClick={() => setIsAddGoalModalOpen(true)}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Goal
            </button>
          </div>

          <div className="space-y-3">
            {portfolio.goals.map((goal) => (
              <div
                key={goal.id}
                onClick={() => handleToggleGoal(goal.id)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  goal.achieved
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="pt-0.5">
                    {goal.achieved ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border-2 border-slate-300 dark:border-slate-600" />
                    )}
                  </div>
                  <div className="space-y-1 flex-1">
                    <span className="font-mono text-[10px] font-bold text-slate-400">
                      Target: {goal.outcomeCode}
                    </span>
                    <p
                      className={`text-xs ${
                        goal.achieved
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'font-semibold text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {goal.goalText}
                    </p>
                    <span className="text-[10px] text-slate-400 block">
                      Target Date: {goal.targetDate}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Center Column: Competency Badges & Endorsements */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-6">
          {/* Badges */}
          <div className="space-y-3">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              Earned Competency Badges ({portfolio.badges.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {portfolio.badges.map((bdg) => (
                <div
                  key={bdg.id}
                  className="p-3 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-800 dark:to-slate-800/50 rounded-xl border border-amber-200/80 dark:border-amber-900/40 space-y-1 text-center"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {bdg.title}
                  </h4>
                  <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">
                    {bdg.description}
                  </p>
                  <span className="text-[9px] font-mono text-amber-700 dark:text-amber-400 block pt-1">
                    Earned {bdg.earnedDate}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Endorsements */}
          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Quote className="w-4 h-4 text-indigo-500" />
              Teacher Endorsements
            </h3>
            <div className="space-y-3">
              {portfolio.endorsements.map((end) => (
                <div
                  key={end.id}
                  className="p-3.5 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-100 dark:border-indigo-900/40 space-y-1 text-xs"
                >
                  <p className="text-slate-700 dark:text-slate-300 italic">
                    "{end.comment}"
                  </p>
                  <div className="flex items-center justify-between text-[11px] text-indigo-700 dark:text-indigo-400 font-semibold pt-1">
                    <span>— {end.teacherName}</span>
                    <span className="font-mono text-slate-400 font-normal">{end.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Evidence Timeline */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-600" />
            Evidence Timeline ({portfolio.evidenceTimeline.length})
          </h3>

          <div className="relative pl-4 space-y-4 before:absolute before:left-1.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {portfolio.evidenceTimeline.map((evd) => (
              <div key={evd.id} className="relative space-y-1 text-xs">
                <div className="absolute -left-4 top-1 w-2.5 h-2.5 rounded-full bg-cyan-500 ring-4 ring-white dark:ring-slate-900" />
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {evd.title}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {new Date(evd.dateObserved).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-500 line-clamp-2">{evd.description}</p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                    {evd.masteryDemonstrated}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {evd.evidenceType}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CREATE GOAL MODAL */}
      {isAddGoalModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Target className="w-4 h-4 text-rose-500" />
                Add Learning Growth Goal
              </h3>
              <button
                onClick={() => setIsAddGoalModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Outcome Code
                </label>
                <input
                  type="text"
                  required
                  value={goalOutcomeCode}
                  onChange={(e) => setGoalOutcomeCode(e.target.value)}
                  placeholder="e.g. SCI-8-LO-02"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Specific Learning Goal Statement *
                </label>
                <textarea
                  required
                  rows={3}
                  value={goalText}
                  onChange={(e) => setGoalText(e.target.value)}
                  placeholder="Articulate what you plan to accomplish or master..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Milestone Date
                </label>
                <input
                  type="date"
                  required
                  value={goalTargetDate}
                  onChange={(e) => setGoalTargetDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddGoalModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
                >
                  Save Goal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
