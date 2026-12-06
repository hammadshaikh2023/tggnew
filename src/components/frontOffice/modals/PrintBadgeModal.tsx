import React from 'react';
import {
  X,
  Printer,
  ShieldCheck,
  Building,
  Calendar,
  Clock,
  User,
  AlertCircle,
  QrCode,
} from 'lucide-react';
import { VisitorBadge } from '../../../types/frontOffice';

interface PrintBadgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  badge: VisitorBadge | null;
}

export const PrintBadgeModal: React.FC<PrintBadgeModalProps> = ({
  isOpen,
  onClose,
  badge,
}) => {
  if (!isOpen || !badge) return null;

  const handlePrint = () => {
    window.print();
  };

  const getBadgeColor = (type: string) => {
    switch (type) {
      case 'CONTRACTOR':
        return 'border-amber-500 bg-amber-500 text-white';
      case 'OFFICIAL_GUEST':
        return 'border-purple-600 bg-purple-600 text-white';
      case 'PARENT':
        return 'border-emerald-600 bg-emerald-600 text-white';
      default:
        return 'border-blue-600 bg-blue-600 text-white';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8 print:shadow-none print:border-none print:w-full">
        {/* Modal Toolbar (hidden when printing) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h2 className="text-sm font-bold tracking-wide uppercase">
              Visitor Pass Printing Station
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Pass
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Pass Card Body */}
        <div className="p-8 print:p-6 bg-slate-50 flex flex-col items-center">
          <div className="w-full max-w-sm bg-white rounded-2xl border-2 border-slate-300 shadow-lg overflow-hidden flex flex-col print:border-slate-800 print:shadow-none">
            {/* Badge Top Banner */}
            <div className={`px-4 py-3 text-center ${getBadgeColor(badge.badgeType)}`}>
              <div className="text-[10px] uppercase tracking-widest font-black opacity-90">
                The Great Garden School
              </div>
              <div className="text-base font-extrabold tracking-tight">
                VISITOR CAMPUS PASS
              </div>
              <div className="inline-block mt-1 px-2.5 py-0.5 bg-white/20 rounded-full text-[11px] font-bold tracking-wider">
                {badge.badgeType}
              </div>
            </div>

            {/* Badge Content */}
            <div className="p-5 flex flex-col items-center text-center space-y-4">
              {/* Photo / Avatar Placeholder */}
              <div className="w-20 h-20 rounded-full bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 relative">
                <User className="w-10 h-10 text-slate-400" />
                <span className="absolute -bottom-1 px-2 py-0.5 bg-slate-800 text-[9px] font-bold text-white rounded-full uppercase">
                  Photo ID
                </span>
              </div>

              {/* Visitor Details */}
              <div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">
                  {badge.visitorName}
                </h3>
                {badge.organizationOrCompany && (
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">
                    {badge.organizationOrCompany}
                  </p>
                )}
                <div className="mt-2 text-2xl font-mono font-black text-slate-900 tracking-wider">
                  {badge.badgeNumber}
                </div>
              </div>

              {/* QR Code Render */}
              <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-inner flex flex-col items-center">
                {/* SVG QR Code Simulation */}
                <div className="w-32 h-32 bg-slate-900 p-2 rounded-lg flex items-center justify-center">
                  <div className="w-full h-full bg-white p-1 rounded grid grid-cols-6 gap-0.5">
                    {Array.from({ length: 36 }).map((_, i) => {
                      // Deterministic checker pattern from token
                      const fill = (badge.qrToken.charCodeAt(i % badge.qrToken.length) + i) % 2 === 0;
                      return (
                        <div
                          key={i}
                          className={`${fill ? 'bg-slate-950' : 'bg-transparent'} rounded-[1px]`}
                        />
                      );
                    })}
                  </div>
                </div>
                <span className="mt-1 text-[9px] font-mono text-slate-500 max-w-[180px] truncate">
                  {badge.qrToken}
                </span>
              </div>

              {/* Host & Purpose */}
              <div className="w-full text-left bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Host Employee:</span>
                  <span className="font-bold text-slate-800">{badge.hostName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Campus:</span>
                  <span className="font-bold text-slate-800">{badge.campusName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Purpose:</span>
                  <span className="font-bold text-slate-800 truncate max-w-[160px]">
                    {badge.purpose}
                  </span>
                </div>
                {badge.escortRequired && (
                  <div className="p-1.5 bg-amber-50 border border-amber-200 rounded text-amber-800 text-[10px] font-bold text-center">
                    MANDATORY STAFF ESCORT REQUIRED
                  </div>
                )}
              </div>

              {/* Permitted Zones */}
              <div className="w-full text-left">
                <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Permitted Access Zones:
                </div>
                <div className="flex flex-wrap gap-1">
                  {badge.allowedZones.map((zone) => (
                    <span
                      key={zone}
                      className="px-2 py-0.5 bg-slate-200 text-slate-800 rounded text-[10px] font-mono font-bold"
                    >
                      {zone}
                    </span>
                  ))}
                </div>
              </div>

              {/* Timestamps */}
              <div className="w-full flex justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-200">
                <div>
                  <span className="font-semibold">Issued:</span>{' '}
                  {new Date(badge.issueTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div>
                  <span className="font-semibold text-rose-600">Expires:</span>{' '}
                  {new Date(badge.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>

              {/* Bottom Notice */}
              <div className="text-[9px] text-slate-400 italic">
                Please wear visibly at all times. Return pass to security desk upon departure.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
