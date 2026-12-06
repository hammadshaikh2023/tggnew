import React, { useState } from 'react';
import {
  X,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldCheck,
  User,
  Clock,
  Building,
  Key,
  LogOut,
  ArrowRight,
} from 'lucide-react';
import { badgeService } from '../../../services/frontOffice/badgeService';
import { checkInService } from '../../../services/frontOffice/checkInService';
import { appointmentService } from '../../../services/frontOffice/appointmentService';
import { studentPickupService } from '../../../services/frontOffice/studentPickupService';
import { UserSession } from '../../../types/auth';

interface QrScannerValidatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: UserSession;
  onSuccess: () => void;
}

export const QrScannerValidatorModal: React.FC<QrScannerValidatorModalProps> = ({
  isOpen,
  onClose,
  session,
  onSuccess,
}) => {
  const [tokenInput, setTokenInput] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [verificationResult, setVerificationResult] = useState<{
    status: 'IDLE' | 'VALID' | 'INVALID' | 'EXPIRED' | 'REVOKED';
    message: string;
    type?: 'BADGE' | 'APPOINTMENT' | 'RELEASE';
    data?: any;
  }>({ status: 'IDLE', message: '' });

  if (!isOpen) return null;

  const handleValidate = (tokenToTest: string) => {
    const token = tokenToTest.trim();
    if (!token) return;

    if (token.startsWith('TGG-VPASS:')) {
      const res = badgeService.validateQrToken(token, session.organizationId);
      if (!res.valid) {
        setVerificationResult({
          status: res.badge?.status === 'EXPIRED' ? 'EXPIRED' : 'INVALID',
          message: res.reason || 'Token verification failed.',
          type: 'BADGE',
          data: res.badge,
        });
      } else {
        setVerificationResult({
          status: 'VALID',
          message: 'Valid Active Visitor Pass verified by perimeter access control.',
          type: 'BADGE',
          data: res.badge,
        });
      }
    } else if (token.startsWith('TGG-VAP:')) {
      const appointments = appointmentService.getAppointments(session.organizationId);
      const appt = appointments.find((a) => a.qrToken === token);
      if (!appt) {
        setVerificationResult({
          status: 'INVALID',
          message: 'Appointment pre-registration token not found in school registry.',
          type: 'APPOINTMENT',
        });
      } else if (appt.status === 'CANCELLED') {
        setVerificationResult({
          status: 'REVOKED',
          message: `Appointment ${appt.appointmentNumber} was cancelled by administration.`,
          type: 'APPOINTMENT',
          data: appt,
        });
      } else {
        setVerificationResult({
          status: 'VALID',
          message: `Valid Pre-Registration pass for appointment ${appt.appointmentNumber}.`,
          type: 'APPOINTMENT',
          data: appt,
        });
      }
    } else if (token.startsWith('TGG-REL:')) {
      const releases = studentPickupService.getReleaseRequests(session.organizationId);
      const rel = releases.find((r) => r.qrToken === token);
      if (!rel) {
        setVerificationResult({
          status: 'INVALID',
          message: 'Student early release token not found in school registry.',
          type: 'RELEASE',
        });
      } else if (rel.status === 'REJECTED') {
        setVerificationResult({
          status: 'REVOKED',
          message: `Release pass ${rel.releaseNumber} was formally rejected by administration.`,
          type: 'RELEASE',
          data: rel,
        });
      } else if (rel.status === 'RELEASED') {
        setVerificationResult({
          status: 'INVALID',
          message: `Release pass ${rel.releaseNumber} has already been executed at the gate.`,
          type: 'RELEASE',
          data: rel,
        });
      } else {
        setVerificationResult({
          status: 'VALID',
          message: `Valid Authorized Early Release Pass for student ${rel.studentName}.`,
          type: 'RELEASE',
          data: rel,
        });
      }
    } else {
      setVerificationResult({
        status: 'INVALID',
        message: 'Unrecognized QR token prefix. Expected TGG-VPASS, TGG-VAP, or TGG-REL.',
      });
    }
  };

  const handleSimulateScan = (sampleToken: string) => {
    setIsScanning(true);
    setTokenInput(sampleToken);
    setTimeout(() => {
      setIsScanning(false);
      handleValidate(sampleToken);
    }, 600);
  };

  // Quick Action: Execute Gate Checkout
  const handleCheckoutBadgeVisitor = () => {
    if (verificationResult.type === 'BADGE' && verificationResult.data) {
      const checkIns = checkInService.getCurrentlyOnCampus(session.organizationId);
      const checkIn = checkIns.find((c) => c.badgeId === verificationResult.data.id);
      if (checkIn) {
        checkInService.checkOutVisitor(checkIn.id, {}, session);
        onSuccess();
        onClose();
      } else {
        badgeService.returnBadge(verificationResult.data.id, session);
        onSuccess();
        onClose();
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-emerald-600 rounded-lg">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold">QR Token Scanner & Access Validator</h2>
              <p className="text-xs text-slate-400">
                Verify encrypted visitor passes, pre-reg appointments, and gate release tokens
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Scanner Simulation Box */}
          <div className="relative bg-slate-950 rounded-xl p-6 border-2 border-dashed border-slate-700 flex flex-col items-center justify-center text-center overflow-hidden">
            {isScanning && (
              <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none flex flex-col items-center justify-center">
                <div className="w-full h-1 bg-emerald-400 animate-pulse shadow-[0_0_15px_#10b981]" />
              </div>
            )}

            <div className="w-20 h-20 border-2 border-emerald-400/60 rounded-xl p-2 flex items-center justify-center relative">
              <QrCode className="w-12 h-12 text-emerald-400" />
              <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-emerald-400" />
              <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
              <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-emerald-400" />
              <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-emerald-400" />
            </div>

            <p className="mt-3 text-xs text-slate-300 font-medium">
              Camera Scanner Active • Align visitor badge or mobile pass
            </p>
          </div>

          {/* Manual Input Form */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Or Enter / Paste Pass Token
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="e.g. TGG-VPASS:BDG-0142:9K8X2"
                className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white"
              />
              <button
                type="button"
                onClick={() => handleValidate(tokenInput)}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
              >
                Validate
              </button>
            </div>
          </div>

          {/* Quick Test Sample Shortcuts */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 block mb-1.5">
              Quick Test Simulation Passes:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleSimulateScan('TGG-VPASS:BDG-0142:9K8X2')}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-700 hover:border-emerald-500 hover:text-emerald-700"
              >
                Badge Pass (BDG-0142)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateScan('TGG-VAP:TGG-VAP-2026-000001:AUTH4829')}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-700 hover:border-indigo-500 hover:text-indigo-700"
              >
                Pre-Reg (VAP-000001)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateScan('TGG-REL:TGG-REL-2026-000001:REL8392')}
                className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-mono text-slate-700 hover:border-purple-500 hover:text-purple-700"
              >
                Student Release (REL-000001)
              </button>
            </div>
          </div>

          {/* Verification Results Panel */}
          {verificationResult.status !== 'IDLE' && (
            <div
              className={`p-4 rounded-xl border ${
                verificationResult.status === 'VALID'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50 border-rose-200 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-3">
                {verificationResult.status === 'VALID' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="font-bold text-sm">
                    {verificationResult.status === 'VALID' ? 'ACCESS PERMITTED' : 'VERIFICATION FAILED'}
                  </div>
                  <p className="text-xs mt-0.5 opacity-90">{verificationResult.message}</p>

                  {/* Pass Details Preview */}
                  {verificationResult.data && (
                    <div className="mt-3 p-3 bg-white/80 rounded-lg border border-slate-200/60 text-xs space-y-1">
                      {verificationResult.type === 'BADGE' && (
                        <>
                          <div className="font-bold text-slate-900">
                            {verificationResult.data.visitorName} ({verificationResult.data.badgeNumber})
                          </div>
                          <div className="text-slate-600">
                            Type: {verificationResult.data.badgeType} • Host: {verificationResult.data.hostName}
                          </div>
                          <div className="text-slate-600">
                            Permitted Zones: {verificationResult.data.allowedZones.join(', ')}
                          </div>
                          <div className="text-slate-500 text-[10px]">
                            Expiry: {new Date(verificationResult.data.expiryTime).toLocaleTimeString()}
                          </div>
                        </>
                      )}

                      {verificationResult.type === 'APPOINTMENT' && (
                        <>
                          <div className="font-bold text-slate-900">
                            Appointment #{verificationResult.data.appointmentNumber}
                          </div>
                          <div className="text-slate-600">
                            Visitor: {verificationResult.data.visitorName} • Host: {verificationResult.data.hostEmployeeName}
                          </div>
                          <div className="text-slate-600">
                            Schedule: {verificationResult.data.date} at {verificationResult.data.startTime} ({verificationResult.data.room})
                          </div>
                        </>
                      )}

                      {verificationResult.type === 'RELEASE' && (
                        <>
                          <div className="font-bold text-slate-900">
                            Student Early Release #{verificationResult.data.releaseNumber}
                          </div>
                          <div className="text-slate-600">
                            Student: {verificationResult.data.studentName} ({verificationResult.data.gradeClass})
                          </div>
                          <div className="text-slate-600">
                            Pickup Person: {verificationResult.data.pickupPersonName} ({verificationResult.data.pickupPersonRelationship})
                          </div>
                          <div className="text-slate-600">
                            Reason: {verificationResult.data.reasonCategory}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Action Shortcuts */}
                  {verificationResult.status === 'VALID' && verificationResult.type === 'BADGE' && (
                    <button
                      type="button"
                      onClick={handleCheckoutBadgeVisitor}
                      className="mt-3 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Execute Immediate Gate Checkout
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
