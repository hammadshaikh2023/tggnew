import React, { useState } from 'react';
import { Shield, Award, Sparkles, Users, Plus, Trophy } from 'lucide-react';
import { StudentHouse, HousePointTransaction } from '../../../types/studentLife';
import { studentHouseService } from '../../../services/studentLife/studentHouseService';
import { UserSession } from '../../../types/auth';
import { AwardHousePointsModal } from '../modals/AwardHousePointsModal';

interface HouseSystemTabProps {
  session?: UserSession | null;
}

export const HouseSystemTab: React.FC<HouseSystemTabProps> = ({ session }) => {
  const [houses, setHouses] = useState<StudentHouse[]>(() => studentHouseService.getAllHouses());
  const [transactions, setTransactions] = useState<HousePointTransaction[]>(() =>
    studentHouseService.getPointTransactions()
  );
  const [selectedHouseFilter, setSelectedHouseFilter] = useState<string>('all');
  const [isAwardModalOpen, setIsAwardModalOpen] = useState(false);
  const [preselectedHouseId, setPreselectedHouseId] = useState<string | undefined>();

  const refreshData = () => {
    setHouses(studentHouseService.getAllHouses());
    setTransactions(studentHouseService.getPointTransactions());
  };

  const filteredTransactions = transactions.filter((t) => {
    if (selectedHouseFilter !== 'all' && t.houseId !== selectedHouseFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Student House System & Standings</h2>
          <p className="text-xs text-slate-500">
            Real-time inter-house merit standings, historical point ledger, and leadership captains
          </p>
        </div>
        <button
          onClick={() => {
            setPreselectedHouseId(undefined);
            setIsAwardModalOpen(true);
          }}
          className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Award House Points
        </button>
      </div>

      {/* House Standings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {houses.map((house) => {
          const isLeader = house.rank === 1;
          return (
            <div
              key={house.id}
              className={`p-5 rounded-xl border transition-all ${
                isLeader
                  ? 'border-amber-300 bg-amber-50/30 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: house.primaryColor }}
                  />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Rank #{house.rank}
                  </span>
                </div>
                {isLeader && (
                  <span className="text-xs font-bold text-amber-700 flex items-center gap-1">
                    <Trophy className="w-3.5 h-3.5" />
                    Championship Leader
                  </span>
                )}
              </div>

              <h3 className="text-base font-bold text-slate-900">{house.houseName}</h3>
              <p className="text-xs text-slate-500 italic mt-0.5 line-clamp-1">{house.motto}</p>

              <div className="my-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
                    {house.totalPoints}
                  </span>
                  <span className="text-xs text-slate-500 ml-1 font-medium">pts</span>
                </div>
                <div className="text-xs text-slate-600 font-medium flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono tabular-nums">{house.memberCount}</span> members
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <div className="truncate">
                  <span className="text-slate-400">Master:</span> {house.houseMasterName}
                </div>
                {house.headBoyName && (
                  <div className="truncate">
                    <span className="text-slate-400">Captain:</span> {house.headBoyName}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setPreselectedHouseId(house.id);
                  setIsAwardModalOpen(true);
                }}
                className="w-full mt-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Award Points
              </button>
            </div>
          );
        })}
      </div>

      {/* Point Transactions Ledger */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Live Merit & Point Transaction Ledger</h3>
            <p className="text-xs text-slate-500">Chronological history of inter-house point awards</p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Filter House:</span>
            <select
              value={selectedHouseFilter}
              onChange={(e) => setSelectedHouseFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            >
              <option value="all">All Houses</option>
              {houses.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.houseName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">House</th>
                <th className="py-2.5 px-4">Points</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Reason / Citation</th>
                <th className="py-2.5 px-4">Student Credited</th>
                <th className="py-2.5 px-4">Awarded By</th>
                <th className="py-2.5 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">{tx.houseName}</td>
                  <td className="py-3 px-4 font-mono font-bold tabular-nums">
                    <span className={tx.points >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                      {tx.points >= 0 ? `+${tx.points}` : tx.points}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{tx.category.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-slate-800 font-medium max-w-xs truncate">{tx.reason}</td>
                  <td className="py-3 px-4 text-slate-700">
                    {tx.awardedToStudentName ? tx.awardedToStudentName : <span className="text-slate-400">—</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-600">{tx.awardedByUserName}</td>
                  <td className="py-3 px-4 text-right font-mono text-slate-500 whitespace-nowrap">
                    {new Date(tx.timestamp).toLocaleDateString()}{' '}
                    {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                </tr>
              ))}
              {filteredTransactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    No house point transactions match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Award Points Modal */}
      <AwardHousePointsModal
        isOpen={isAwardModalOpen}
        onClose={() => setIsAwardModalOpen(false)}
        onPointsAwarded={refreshData}
        houses={houses}
        preselectedHouseId={preselectedHouseId}
        session={session}
      />
    </div>
  );
};
