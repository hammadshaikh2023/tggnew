import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Printer,
  Search,
  Filter,
  QrCode,
  RotateCcw,
  Ban,
  Clock,
  User,
  AlertTriangle,
} from 'lucide-react';
import { VisitorBadge, BadgeStatus, BadgeType } from '../../../types/frontOffice';
import { badgeService } from '../../../services/frontOffice/badgeService';
import { UserSession } from '../../../types/auth';

interface BadgesTabProps {
  session: UserSession;
  onSelectBadgeToPrint: (badge: VisitorBadge) => void;
  onOpenScanner: () => void;
}

export const BadgesTab: React.FC<BadgesTabProps> = ({
  session,
  onSelectBadgeToPrint,
  onOpenScanner,
}) => {
  const organizationId = session.organizationId;
  const campusId = session.campusId;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');

  const badges = badgeService.getBadges(organizationId, {
    campusId,
    status: selectedStatus !== 'ALL' ? (selectedStatus as BadgeStatus) : undefined,
    badgeType: selectedType !== 'ALL' ? (selectedType as BadgeType) : undefined,
    searchQuery,
  });

  const totalBadges = badges.length;
  const activeBadges = badges.filter((b) => b.status === 'ACTIVE').length;
  const returnedBadges = badges.filter((b) => b.status === 'RETURNED').length;
  const revokedBadges = badges.filter((b) => b.status === 'REVOKED' || b.status === 'LOST').length;

  const handleReturn = (id: string) => {
    badgeService.returnBadge(id, session);
  };

  const handleRevoke = (id: string) => {
    const reason = window.prompt(
      'Enter administrative reason for badge revocation:',
      'Security policy violation or unescorted zone intrusion'
    );
    if (reason) {
      badgeService.revokeBadge(id, reason, session);
    }
  };

  const handleMarkLost = (id: string) => {
    if (window.confirm('Mark this physical visitor badge as LOST in registry?')) {
      badgeService.markLostBadge(id, session);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Physical & QR Visitor Badge Passes</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Registry of issued credential passes, zone permissions, printable badges, and cryptographic QR tokens
          </p>
        </div>

        <button
          onClick={onOpenScanner}
          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-2 shadow-sm self-start sm:self-auto"
        >
          <QrCode className="w-4 h-4 text-emerald-400" />
          Scan & Validate Pass
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Total Issued Passes
          </span>
          <div className="text-xl font-black text-slate-900 mt-0.5">{totalBadges}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Active In Circulation
          </span>
          <div className="text-xl font-black text-emerald-700 mt-0.5">{activeBadges}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Returned & Restocked
          </span>
          <div className="text-xl font-black text-blue-700 mt-0.5">{returnedBadges}</div>
        </div>
        <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Revoked / Lost
          </span>
          <div className="text-xl font-black text-rose-700 mt-0.5">{revokedBadges}</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by badge #, visitor name, or host..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-500 bg-white"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="RETURNED">Returned</option>
            <option value="EXPIRED">Expired</option>
            <option value="REVOKED">Revoked</option>
            <option value="LOST">Lost</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          >
            <option value="ALL">All Badge Types</option>
            <option value="STANDARD">Standard</option>
            <option value="CONTRACTOR">Contractor</option>
            <option value="OFFICIAL_GUEST">Official Guest</option>
            <option value="PARENT">Parent</option>
          </select>
        </div>
      </div>

      {/* Badges Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {badges.length === 0 ? (
          <div className="md:col-span-3 p-8 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
            <ShieldCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            <p className="text-sm font-medium">No visitor badges found.</p>
          </div>
        ) : (
          badges.map((badge) => {
            const isActive = badge.status === 'ACTIVE';
            const isRevoked = badge.status === 'REVOKED' || badge.status === 'LOST';

            return (
              <div
                key={badge.id}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-black font-mono text-slate-900 tracking-wide">
                      {badge.badgeNumber}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        isActive
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : isRevoked
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {badge.status}
                    </span>
                  </div>

                  <div className="mt-2">
                    <h3 className="font-bold text-sm text-slate-900">{badge.visitorName}</h3>
                    <p className="text-xs text-slate-500">
                      {badge.organizationOrCompany || badge.visitorType} • Type: {badge.badgeType}
                    </p>
                  </div>

                  <div className="mt-3 p-2 bg-slate-50 rounded-lg text-xs space-y-1 text-slate-600">
                    <div>
                      <span className="font-medium text-slate-500">Host:</span> {badge.hostName}
                    </div>
                    <div>
                      <span className="font-medium text-slate-500">Purpose:</span> {badge.purpose}
                    </div>
                    <div className="truncate">
                      <span className="font-medium text-slate-500">Zones:</span>{' '}
                      {badge.allowedZones.join(', ')}
                    </div>
                  </div>

                  <div className="mt-2 text-[10px] text-slate-400 flex justify-between">
                    <span>In: {new Date(badge.issueTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className={isActive ? 'text-amber-700 font-semibold' : ''}>
                      Exp: {new Date(badge.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>

                {/* Badge Bottom Action Buttons */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onSelectBadgeToPrint(badge)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print Pass
                  </button>

                  {isActive && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleReturn(badge.id)}
                        className="px-2 py-1 text-emerald-700 hover:bg-emerald-50 rounded text-xs font-semibold"
                        title="Return Physical Badge"
                      >
                        Return
                      </button>
                      <button
                        onClick={() => handleRevoke(badge.id)}
                        className="px-2 py-1 text-rose-700 hover:bg-rose-50 rounded text-xs font-semibold"
                        title="Revoke Badge Access"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
