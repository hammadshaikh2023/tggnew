import React from 'react';
import { X, Printer, Award, Shield, BookOpen, Trophy, Heart } from 'lucide-react';
import { StudentLifePortfolio } from '../../../types/studentLife';

interface CoCurricularTranscriptModalProps {
  isOpen: boolean;
  onClose: () => void;
  portfolio: StudentLifePortfolio | null;
}

export const CoCurricularTranscriptModal: React.FC<CoCurricularTranscriptModalProps> = ({
  isOpen,
  onClose,
  portfolio,
}) => {
  if (!isOpen || !portfolio) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Official Co-Curricular Transcript</h2>
            <p className="text-xs text-slate-500 font-mono">
              {portfolio.studentName} · {portfolio.admissionNumber}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-8 overflow-y-auto space-y-6 text-slate-900 font-sans print:p-0">
          {/* Institutional Letterhead */}
          <div className="text-center border-b border-slate-300 pb-5">
            <div className="text-xl font-bold tracking-tight text-slate-950 uppercase font-serif">
              The Great Garden School
            </div>
            <div className="text-xs tracking-wider text-slate-600 uppercase mt-0.5">
              Office of Student Life & Co-Curricular Development
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Official Holistic Student Co-Curricular & Leadership Transcript · Academic Session {portfolio.academicYear}
            </div>
          </div>

          {/* Student Profile Identity Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs">
            <div>
              <span className="text-slate-500 block">Student Name</span>
              <span className="font-semibold text-slate-900">{portfolio.studentName}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Admission Number</span>
              <span className="font-mono font-semibold text-slate-900">{portfolio.admissionNumber}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Grade Level</span>
              <span className="font-semibold text-slate-900">{portfolio.gradeLevel}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Class Section</span>
              <span className="font-semibold text-slate-900">{portfolio.classSectionName}</span>
            </div>
          </div>

          {/* 1. House System & Leadership */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
              <Shield className="w-4 h-4 text-blue-600" />
              1. House Affiliation & Point Contribution
            </div>
            {portfolio.houseMembership ? (
              <div className="p-3 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900">{portfolio.houseMembership.houseName}</span>
                  <span className="text-slate-500 ml-2">· Role: {portfolio.houseMembership.role.replace('_', ' ')}</span>
                </div>
                <div className="font-mono text-slate-700">
                  Points Contributed: <span className="font-bold text-slate-900 tabular-nums">{portfolio.houseMembership.pointsContributed}</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">No house membership on record.</div>
            )}
          </div>

          {/* 2. Clubs & Societies */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
              <BookOpen className="w-4 h-4 text-emerald-600" />
              2. Clubs & Societies Participation
            </div>
            {portfolio.clubMemberships.length > 0 ? (
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Club / Society</th>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Role</th>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Status</th>
                    <th className="text-right py-2 px-3 font-semibold text-slate-700">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portfolio.clubMemberships.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-3 font-medium text-slate-900">{c.clubName}</td>
                      <td className="py-2 px-3 text-slate-600">{c.role.replace('_', ' ')}</td>
                      <td className="py-2 px-3 text-slate-600">{c.applicationStatus}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">{c.attendanceRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-xs text-slate-500 italic">No club memberships enrolled.</div>
            )}
          </div>

          {/* 3. Athletics & Sports Teams */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
              <Trophy className="w-4 h-4 text-indigo-600" />
              3. Athletics & Sports Representation
            </div>
            {portfolio.sportsRoster.length > 0 ? (
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Team / Sport</th>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Jersey #</th>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Position</th>
                    <th className="text-left py-2 px-3 font-semibold text-slate-700">Medical Clearance</th>
                    <th className="text-right py-2 px-3 font-semibold text-slate-700">Matches</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portfolio.sportsRoster.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2 px-3 font-medium text-slate-900">{s.teamName}</td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700">#{s.jerseyNumber}</td>
                      <td className="py-2 px-3 text-slate-600">{s.position}</td>
                      <td className="py-2 px-3 text-slate-600">{s.medicalClearanceStatus}</td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800">{s.matchesPlayed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-xs text-slate-500 italic">No sports teams registered.</div>
            )}
          </div>

          {/* 4. Honors, Awards & Distinctions */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
              <Award className="w-4 h-4 text-amber-600" />
              4. Honors, Awards & Distinctions
            </div>
            {portfolio.achievements.length > 0 ? (
              <div className="space-y-2">
                {portfolio.achievements.map((a) => (
                  <div key={a.id} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{a.title}</span>
                      <span className="text-slate-500 font-mono">{a.dateAwarded}</span>
                    </div>
                    <div className="text-slate-600">
                      Level: <span className="font-medium text-slate-800">{a.awardLevel}</span> · Awarded By: {a.awardingBody}
                    </div>
                    <p className="text-slate-600 text-xs">{a.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">No individual honors logged for this term.</div>
            )}
          </div>

          {/* 5. Community Service & Volunteerism */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-1.5 mb-3">
              <Heart className="w-4 h-4 text-rose-600" />
              5. Community Service & Volunteering Records
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs flex justify-between mb-3">
              <span>
                Verified Service Hours:{' '}
                <strong className="text-slate-900 tabular-nums">
                  {portfolio.communityServiceHours.totalVerifiedHours}
                </strong>{' '}
                hrs
              </span>
              <span>
                Pending Verification:{' '}
                <span className="text-slate-700 tabular-nums">
                  {portfolio.communityServiceHours.totalPendingHours}
                </span>{' '}
                hrs
              </span>
              <span>
                Graduation Milestone:{' '}
                <span className="font-semibold text-slate-900">
                  {portfolio.communityServiceHours.totalVerifiedHours >=
                  portfolio.communityServiceHours.graduationRequirementTarget
                    ? 'Met (Requirement Complete)'
                    : `${portfolio.communityServiceHours.graduationRequirementTarget - portfolio.communityServiceHours.totalVerifiedHours} hrs remaining`}
                </span>
              </span>
            </div>

            {portfolio.communityServiceHours.records.length > 0 ? (
              <div className="space-y-2">
                {portfolio.communityServiceHours.records.map((r) => (
                  <div key={r.id} className="p-3 border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">{r.activityTitle} ({r.organizationServed})</span>
                      <span className="font-mono text-slate-700 font-bold tabular-nums">{r.hours} Hours · {r.verificationStatus}</span>
                    </div>
                    <p className="text-slate-600">{r.description}</p>
                    <div className="text-slate-500 italic">Reflection: {r.learningOutcomes}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 italic">No community service records logged.</div>
            )}
          </div>

          {/* Institutional Sign-off Footer */}
          <div className="pt-10 border-t border-slate-300 grid grid-cols-2 gap-8 text-xs text-slate-600">
            <div>
              <div className="border-b border-slate-400 w-48 mb-1"></div>
              <div className="font-semibold text-slate-900">Director of Student Life</div>
              <div>The Great Garden School OS</div>
            </div>
            <div className="text-right">
              <div className="border-b border-slate-400 w-48 ml-auto mb-1"></div>
              <div className="font-semibold text-slate-900">Office of the Principal & Registrar</div>
              <div>Certified Co-Curricular Record</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
