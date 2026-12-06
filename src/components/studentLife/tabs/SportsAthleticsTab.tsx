import React, { useState } from 'react';
import { Trophy, Activity, Calendar, ShieldCheck, Plus, CheckCircle, AlertCircle } from 'lucide-react';
import { SportsTeam, SportsRosterMember, SportsFixture } from '../../../types/studentLife';
import { studentSportsService } from '../../../services/studentLife/studentSportsService';
import { UserSession } from '../../../types/auth';
import { SportsRosterModal } from '../modals/SportsRosterModal';

interface SportsAthleticsTabProps {
  session?: UserSession | null;
}

export const SportsAthleticsTab: React.FC<SportsAthleticsTabProps> = ({ session }) => {
  const [teams, setTeams] = useState<SportsTeam[]>(() => studentSportsService.getAllTeams());
  const [selectedTeamId, setSelectedTeamId] = useState<string>(teams[0]?.id || '');
  const [fixtures, setFixtures] = useState<SportsFixture[]>(() => studentSportsService.getFixtures());
  const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId);
  const rosterMembers = studentSportsService.getRoster(selectedTeamId);

  const refreshData = () => {
    setTeams(studentSportsService.getAllTeams());
    setFixtures(studentSportsService.getFixtures());
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Athletics, Teams & Match Fixtures</h2>
          <p className="text-xs text-slate-500">
            Varsity rosters, Health 17B medical clearance validation, practices, and league results
          </p>
        </div>
        <button
          onClick={() => setIsRosterModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Enroll Athlete on Roster
        </button>
      </div>

      {/* Team Selection Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {teams.map((t) => {
          const isSelected = t.id === selectedTeamId;
          return (
            <button
              key={t.id}
              onClick={() => setSelectedTeamId(t.id)}
              className={`p-4 text-left rounded-xl border transition-all ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/40 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {t.sportType} · {t.division}
                </span>
                <span className="text-xs font-mono font-bold text-indigo-700">
                  {t.wins}W - {t.losses}L{t.draws ? ` - ${t.draws}D` : ''}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{t.teamName}</h3>
              <p className="text-xs text-slate-500 mt-0.5">Coach: {t.headCoachName}</p>
              <div className="mt-2 text-xs text-slate-600 font-medium">
                Roster: <span className="font-mono tabular-nums">{t.rosterCount}</span>/{t.maxRosterSize}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Team Details & Roster Grid */}
      {selectedTeam && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {selectedTeam.teamName} — Active Roster
              </h3>
              <p className="text-xs text-slate-500">
                Practices: {selectedTeam.practiceSchedule.days.join(', ')} ({selectedTeam.practiceSchedule.time}) · {selectedTeam.practiceSchedule.facility}
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600 font-mono">
              Season: {selectedTeam.season} · Academic Year: {selectedTeam.academicYear}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">#</th>
                  <th className="py-2.5 px-4">Athlete Name</th>
                  <th className="py-2.5 px-4">Position</th>
                  <th className="py-2.5 px-4">Grade</th>
                  <th className="py-2.5 px-4">Health 17B Clearance</th>
                  <th className="py-2.5 px-4">Parent Consent</th>
                  <th className="py-2.5 px-4 text-right">Matches</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rosterMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      #{member.jerseyNumber}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {member.studentName}{' '}
                      <span className="text-slate-400 font-mono font-normal">
                        ({member.admissionNumber})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{member.position}</td>
                    <td className="py-3 px-4 text-slate-600">{member.gradeLevel}</td>
                    <td className="py-3 px-4">
                      {member.medicalClearanceStatus === 'CLEARED' ? (
                        <div className="flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Cleared</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 text-amber-700 font-medium">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{member.medicalClearanceStatus}</span>
                        </div>
                      )}
                      {member.medicalNotes && (
                        <p className="text-[11px] text-slate-500 truncate max-w-xs">{member.medicalNotes}</p>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-medium ${
                          member.parentalConsentStatus === 'GRANTED'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {member.parentalConsentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {member.matchesPlayed}
                    </td>
                  </tr>
                ))}
                {rosterMembers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                      No athletes currently enrolled on this roster.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Match Fixtures & Results Ledger */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Recent Results & Upcoming Fixtures</h3>
          <p className="text-xs text-slate-500">Official inter-school league schedule and outcomes</p>
        </div>

        <div className="divide-y divide-slate-100">
          {fixtures.map((fix) => (
            <div key={fix.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-semibold text-slate-900">{fix.teamName}</span>
                  <span className="text-slate-400">vs</span>
                  <span className="font-semibold text-slate-900">{fix.opponent}</span>
                  <span className="text-slate-400">({fix.venueType})</span>
                </div>
                <div className="text-slate-500">
                  Venue: {fix.venue} · {new Date(fix.dateTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
                {fix.matchReport && (
                  <p className="text-slate-600 mt-1 italic">{fix.matchReport}</p>
                )}
              </div>

              <div className="text-right sm:self-center">
                {fix.result === 'UPCOMING' ? (
                  <span className="px-2.5 py-1 text-xs font-semibold rounded-md bg-slate-100 text-slate-700">
                    Upcoming Match
                  </span>
                ) : (
                  <div>
                    <div className="font-mono text-base font-bold tabular-nums text-slate-900">
                      {fix.scoreHome} - {fix.scoreAway}
                    </div>
                    <span
                      className={`text-xs font-bold ${
                        fix.result === 'WIN'
                          ? 'text-emerald-700'
                          : fix.result === 'LOSS'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {fix.result}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Sports Roster Modal */}
      <SportsRosterModal
        isOpen={isRosterModalOpen}
        onClose={() => setIsRosterModalOpen(false)}
        onMemberAdded={refreshData}
        teams={teams}
        preselectedTeamId={selectedTeamId}
        session={session}
      />
    </div>
  );
};
