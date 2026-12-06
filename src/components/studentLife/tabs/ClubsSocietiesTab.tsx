import React, { useState } from 'react';
import { Users, Clock, MapPin, CheckCircle2, AlertCircle, Plus, Filter } from 'lucide-react';
import { StudentClub, ClubMembership, ClubCategory } from '../../../types/studentLife';
import { studentClubService } from '../../../services/studentLife/studentClubService';
import { UserSession } from '../../../types/auth';
import { ClubApplicationModal } from '../modals/ClubApplicationModal';
import { ClubReviewModal } from '../modals/ClubReviewModal';

interface ClubsSocietiesTabProps {
  session?: UserSession | null;
}

export const ClubsSocietiesTab: React.FC<ClubsSocietiesTabProps> = ({ session }) => {
  const [clubs, setClubs] = useState<StudentClub[]>(() => studentClubService.getAllClubs());
  const [pendingApplications, setPendingApplications] = useState<ClubMembership[]>(() =>
    studentClubService.getMemberships(undefined, undefined, 'PENDING_APPROVAL')
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedMembershipForReview, setSelectedMembershipForReview] = useState<ClubMembership | null>(null);
  const [preselectedClubId, setPreselectedClubId] = useState<string | undefined>();

  const refreshData = () => {
    setClubs(studentClubService.getAllClubs());
    setPendingApplications(studentClubService.getMemberships(undefined, undefined, 'PENDING_APPROVAL'));
  };

  const categories: { key: string; label: string }[] = [
    { key: 'ALL', label: 'All Categories' },
    { key: 'TECHNOLOGY_ROBOTICS', label: 'Robotics & STEM' },
    { key: 'DEBATING_LITERARY', label: 'Debate & MUN' },
    { key: 'ARTS_CULTURE', label: 'Arts & Culture' },
    { key: 'LEADERSHIP_ECO', label: 'Eco & Leadership' },
    { key: 'COMMUNITY_VOLUNTEERING', label: 'Service & Outreach' },
  ];

  const filteredClubs = clubs.filter((c) => {
    if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student Clubs & Societies</h2>
          <p className="text-xs text-slate-500">
            Co-curricular student organizations, membership applications, and faculty advisor reviews
          </p>
        </div>
        <button
          onClick={() => {
            setPreselectedClubId(undefined);
            setIsApplyModalOpen(true);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Apply for Club
        </button>
      </div>

      {/* Category Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {categories.map((cat) => (
          <button
            key={cat.key}
            onClick={() => setSelectedCategory(cat.key)}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat.key
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Pending Applications Queue (For Staff / Advisors) */}
      {pendingApplications.length > 0 && (
        <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                Pending Membership Applications ({pendingApplications.length})
              </h3>
            </div>
            <span className="text-xs text-amber-700 font-medium">Awaiting Faculty Advisor Review</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {pendingApplications.map((app) => (
              <div
                key={app.id}
                className="p-3 bg-white rounded-lg border border-amber-200 shadow-xs text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{app.studentName}</span>
                  <span className="font-mono text-slate-500">{app.admissionNumber}</span>
                </div>
                <div className="text-slate-600">
                  Applying for: <strong className="text-slate-800">{app.clubName}</strong>
                </div>
                {app.applicationStatement && (
                  <p className="text-slate-500 line-clamp-2 italic text-xs">
                    "{app.applicationStatement}"
                  </p>
                )}
                <button
                  onClick={() => setSelectedMembershipForReview(app)}
                  className="w-full mt-2 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                >
                  Review Application
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Club Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClubs.map((club) => {
          const occupancy = Math.round((club.currentMemberCount / club.maxCapacity) * 100);
          return (
            <div
              key={club.id}
              className="p-5 bg-white border border-slate-200 hover:border-slate-300 rounded-xl shadow-xs flex flex-col justify-between transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {club.category.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-mono font-medium text-slate-500">
                    Fee: ${club.membershipFee}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{club.clubName}</h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{club.description}</p>

                <div className="my-4 space-y-1.5 text-xs text-slate-600 border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {club.meetingSchedule.recurrence} · {club.meetingSchedule.dayOfWeek}s ({club.meetingSchedule.startTime}–{club.meetingSchedule.endTime})
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{club.meetingSchedule.roomOrFacility}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Advisor: <strong className="text-slate-700">{club.facultyAdvisorName}</strong></span>
                  </div>
                </div>
              </div>

              <div>
                {/* Capacity Progress Bar */}
                <div className="space-y-1 mb-4">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Roster Capacity</span>
                    <span className="font-mono tabular-nums font-medium text-slate-700">
                      {club.currentMemberCount} / {club.maxCapacity} ({occupancy}%)
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        occupancy >= 90 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(occupancy, 100)}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={() => {
                    setPreselectedClubId(club.id);
                    setIsApplyModalOpen(true);
                  }}
                  className="w-full py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  Join Club
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      <ClubApplicationModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        onApplied={refreshData}
        clubs={clubs}
        preselectedClubId={preselectedClubId}
        session={session}
      />

      <ClubReviewModal
        isOpen={selectedMembershipForReview !== null}
        onClose={() => setSelectedMembershipForReview(null)}
        onReviewed={refreshData}
        membership={selectedMembershipForReview}
        session={session}
      />
    </div>
  );
};
