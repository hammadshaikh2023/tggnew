import React, { useState } from 'react';
import { Award, Shield, FileCheck2, Plus, Sparkles, Filter } from 'lucide-react';
import { StudentAchievement, AchievementCategory } from '../../../types/studentLife';
import { studentAchievementService } from '../../../services/studentLife/studentAchievementService';
import { studentService } from '../../../services/students/studentService';
import { UserSession } from '../../../types/auth';

interface AchievementsAwardsTabProps {
  session?: UserSession | null;
}

export const AchievementsAwardsTab: React.FC<AchievementsAwardsTabProps> = ({ session }) => {
  const [achievements, setAchievements] = useState<StudentAchievement[]>(() =>
    studentAchievementService.getAllAchievements()
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form states for adding achievement
  const [studentId, setStudentId] = useState('std_001');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AchievementCategory>('STEM');
  const [awardLevel, setAwardLevel] = useState<StudentAchievement['awardLevel']>('REGIONAL');
  const [dateAwarded, setDateAwarded] = useState(new Date().toISOString().split('T')[0]);
  const [awardingBody, setAwardingBody] = useState('');
  const [description, setDescription] = useState('');
  const [pointsToAwardHouse, setPointsToAwardHouse] = useState(50);
  const [error, setError] = useState<string | null>(null);

  const allStudents = studentService.getAllStudents();

  const refreshData = () => {
    setAchievements(studentAchievementService.getAllAchievements());
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !awardingBody.trim()) {
      setError('Please provide title and awarding body.');
      return;
    }

    try {
      studentAchievementService.createAchievement(
        {
          studentId,
          title: title.trim(),
          category,
          awardLevel,
          dateAwarded,
          awardingBody: awardingBody.trim(),
          description: description.trim(),
          pointsToAwardHouse: Number(pointsToAwardHouse),
        },
        session
      );
      refreshData();
      setIsAddModalOpen(false);
      setTitle('');
      setAwardingBody('');
      setDescription('');
    } catch (err: any) {
      setError(err.message || 'Failed to award achievement.');
    }
  };

  const filteredAchievements = achievements.filter((a) => {
    if (selectedCategory !== 'ALL' && a.category !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student Honors, Awards & Distinctions</h2>
          <p className="text-xs text-slate-500">
            Co-curricular accolades, regional championships, Phase 17C certificate linkage, and house points
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Confer Achievement
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {['ALL', 'SPORTS', 'STEM', 'LEADERSHIP', 'ARTS', 'COMMUNITY_SERVICE'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {cat === 'ALL' ? 'All Accolades' : cat.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* Achievements Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredAchievements.map((ach) => (
          <div
            key={ach.id}
            className="p-5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl shadow-xs space-y-3 transition-all"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {ach.category} · {ach.awardLevel}
              </span>
              <span className="text-xs font-mono font-bold text-emerald-700">
                +{ach.pointsContributedToHouse} pts
              </span>
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900">{ach.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Laureate: <strong className="text-slate-800">{ach.studentName}</strong> ({ach.admissionNumber})
              </p>
            </div>

            <p className="text-xs text-slate-600 line-clamp-3">{ach.description}</p>

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
              <div>Awarding Body: <span className="text-slate-700">{ach.awardingBody}</span></div>
              <div className="flex items-center justify-between">
                <span>Conferred: <span className="font-mono text-slate-700">{ach.dateAwarded}</span></span>
                {ach.certificateReferenceId && (
                  <span className="font-mono text-[11px] text-blue-600 flex items-center gap-1">
                    <FileCheck2 className="w-3 h-3" />
                    Phase 17C Cert
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Confer Achievement Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                  <Award className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Confer Student Achievement</h2>
                  <p className="text-xs text-slate-500">Record official honor and credit house points</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Recipient Student
                </label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
                >
                  {allStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Award / Distinction Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 1st Place Gold Medal - Regional Robotics Grand Prix"
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AchievementCategory)}
                    className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
                  >
                    <option value="STEM">STEM & Robotics</option>
                    <option value="SPORTS">Sports & Athletics</option>
                    <option value="ARTS">Arts & Culture</option>
                    <option value="LEADERSHIP">Leadership & MUN</option>
                    <option value="COMMUNITY_SERVICE">Community Service</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Award Level
                  </label>
                  <select
                    value={awardLevel}
                    onChange={(e) => setAwardLevel(e.target.value as StudentAchievement['awardLevel'])}
                    className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 bg-white"
                  >
                    <option value="SCHOOL">School Level</option>
                    <option value="INTER_SCHOOL">Inter-School</option>
                    <option value="REGIONAL">Regional</option>
                    <option value="NATIONAL">National</option>
                    <option value="INTERNATIONAL">International</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    Awarding Body / Organization
                  </label>
                  <input
                    type="text"
                    value={awardingBody}
                    onChange={(e) => setAwardingBody(e.target.value)}
                    placeholder="e.g. Pacific Robotics Association"
                    className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                    House Points to Credit
                  </label>
                  <input
                    type="number"
                    value={pointsToAwardHouse}
                    onChange={(e) => setPointsToAwardHouse(Number(e.target.value))}
                    className="w-full text-sm font-mono tabular-nums px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                    min="0"
                    step="5"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                  Detailed Description & Citation
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Citation details..."
                  className="w-full text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-900 resize-none"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Confer & Attribute Points
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
