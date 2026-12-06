import React, { useState } from 'react';
import { User, Shield, BookOpen, Trophy, Award, Heart, Printer, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { studentLifePortfolioService } from '../../../services/studentLife/studentLifePortfolioService';
import { studentService } from '../../../services/students/studentService';
import { StudentLifePortfolio } from '../../../types/studentLife';
import { CoCurricularTranscriptModal } from '../modals/CoCurricularTranscriptModal';

export const CoCurricularPortfoliosTab: React.FC = () => {
  const allStudents = studentService.getAllStudents();
  const [selectedStudentId, setSelectedStudentId] = useState<string>(allStudents[0]?.id || 'std_001');
  const [isTranscriptModalOpen, setIsTranscriptModalOpen] = useState(false);

  const portfolio: StudentLifePortfolio | null = selectedStudentId
    ? studentLifePortfolioService.getStudentPortfolio(selectedStudentId)
    : null;

  const inactiveStudents = studentLifePortfolioService.getInactiveStudents();

  return (
    <div className="space-y-6">
      {/* Top Header & Student Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Co-Curricular Student Portfolios & Transcripts</h2>
          <p className="text-xs text-slate-500">
            Holistic non-academic student profile, leadership records, and official transcript generation
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <select
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            {allStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.admissionNumber} · {s.gradeLevel})
              </option>
            ))}
          </select>

          {portfolio && (
            <button
              onClick={() => setIsTranscriptModalOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Generate Official Transcript
            </button>
          )}
        </div>
      </div>

      {/* Pastoral Care Alert: Inactive Students with 0 Participation */}
      {inactiveStudents.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider mb-1">
            <AlertTriangle className="w-4 h-4 text-amber-700" />
            Pastoral Inclusion Alert: Disengaged Students ({inactiveStudents.length})
          </div>
          <p className="text-xs text-amber-800 mb-3">
            The following students have 0 recorded club memberships, sports participation, or community service hours this term. Recommended for advisor outreach.
          </p>
          <div className="flex flex-wrap gap-2">
            {inactiveStudents.map((st) => (
              <button
                key={st.studentId}
                onClick={() => setSelectedStudentId(st.studentId)}
                className="px-2.5 py-1 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg text-xs font-medium text-slate-800 transition-colors"
              >
                {st.studentName} ({st.gradeLevel})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Portfolio Viewer */}
      {portfolio && (
        <div className="space-y-6">
          {/* Identity & High-Level Summary Card */}
          <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-base">
                  {portfolio.studentName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{portfolio.studentName}</h3>
                  <p className="text-xs text-slate-500 font-mono">
                    Admission: {portfolio.admissionNumber} · {portfolio.gradeLevel} · {portfolio.classSectionName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {portfolio.houseMembership ? (
                  <div className="text-right">
                    <span className="text-xs text-slate-400 uppercase font-semibold">House Standing</span>
                    <div className="text-sm font-bold text-slate-900">
                      {portfolio.houseMembership.houseName}
                    </div>
                    <span className="text-xs text-slate-500 font-mono">
                      Role: {portfolio.houseMembership.role.replace('_', ' ')}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 italic">No house assigned</span>
                )}
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 text-center">
              <div>
                <span className="text-xs text-slate-500">Clubs Enrolled</span>
                <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                  {portfolio.clubMemberships.length}
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Sports Teams</span>
                <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                  {portfolio.sportsRoster.length}
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Honors & Awards</span>
                <div className="text-xl font-bold font-mono text-slate-900 tabular-nums">
                  {portfolio.achievements.length}
                </div>
              </div>
              <div>
                <span className="text-xs text-slate-500">Verified Service</span>
                <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">
                  {portfolio.communityServiceHours.totalVerifiedHours}h
                </div>
              </div>
            </div>
          </div>

          {/* Leadership Positions */}
          {portfolio.leadershipPositions.length > 0 && (
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                Leadership Positions & Student Offices
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {portfolio.leadershipPositions.map((pos, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-0.5"
                  >
                    <div className="font-bold text-slate-900">{pos.title}</div>
                    <div className="text-slate-500">Domain: {pos.domain} · Session: {pos.year}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Clubs & Sports Split */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Clubs Grid */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                Active Club Memberships
              </div>
              {portfolio.clubMemberships.length > 0 ? (
                <div className="space-y-2">
                  {portfolio.clubMemberships.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1"
                    >
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span>{c.clubName}</span>
                        <span className="text-slate-600 font-mono">{c.attendanceRate}% Attd</span>
                      </div>
                      <div className="text-slate-500">
                        Role: <span className="font-medium text-slate-800">{c.role.replace('_', ' ')}</span> · Status: {c.applicationStatus}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic py-4 text-center">
                  No club memberships recorded.
                </div>
              )}
            </div>

            {/* Sports Roster */}
            <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-2">
                <Trophy className="w-4 h-4 text-indigo-600" />
                Athletics & Teams Representation
              </div>
              {portfolio.sportsRoster.length > 0 ? (
                <div className="space-y-2">
                  {portfolio.sportsRoster.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1"
                    >
                      <div className="flex justify-between font-semibold text-slate-900">
                        <span>{s.teamName}</span>
                        <span className="font-mono text-slate-700">#{s.jerseyNumber} · {s.position}</span>
                      </div>
                      <div className="text-slate-500">
                        Clearance: <span className="text-emerald-700 font-medium">{s.medicalClearanceStatus}</span> · {s.matchesPlayed} Matches
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 italic py-4 text-center">
                  No sports rosters recorded.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transcript Modal */}
      <CoCurricularTranscriptModal
        isOpen={isTranscriptModalOpen}
        onClose={() => setIsTranscriptModalOpen(false)}
        portfolio={portfolio}
      />
    </div>
  );
};
