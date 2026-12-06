import React from 'react';
import {
  FileText,
  Award,
  CreditCard,
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { studentLifecycleTransitionService } from '../../services/students/studentLifecycleTransitionService';
import { studentOfficialDocumentService } from '../../services/students/studentOfficialDocumentService';
import { studentClearanceService } from '../../services/students/studentClearanceService';

export const OfficialRecordsAnalyticsTab: React.FC = () => {
  const metrics = studentLifecycleTransitionService.getDashboardMetrics();
  const expiringInfo = studentOfficialDocumentService.getExpiringDocuments(60);
  const clearances = studentClearanceService.getClearances();

  // Compute clearance department breakdown
  const pendingByDept = {
    finance: clearances.filter((c) => c.departments.finance.status === 'pending' || c.departments.finance.status === 'blocked').length,
    transport: clearances.filter((c) => c.departments.transport.status === 'pending' || c.departments.transport.status === 'blocked').length,
    library: clearances.filter((c) => c.departments.library.status === 'pending' || c.departments.library.status === 'blocked').length,
    academic: clearances.filter((c) => c.departments.academic.status === 'pending' || c.departments.academic.status === 'blocked').length,
    administration: clearances.filter((c) => c.departments.administration.status === 'pending' || c.departments.administration.status === 'blocked').length,
  };

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Compliance Rate</span>
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {metrics.complianceRatePercentage}%
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.totalOfficialDocuments - metrics.documentsPendingVerification} of {metrics.totalOfficialDocuments} docs verified
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Certificates Issued</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {metrics.totalCertificatesIssued}
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.certificatesRevoked} revoked / cancelled
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Active ID Cards</span>
            <CreditCard className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {metrics.activeIdCards}
          </div>
          <p className="text-[11px] text-slate-500">
            {metrics.idCardsReplaced} replaced / reprinted
          </p>
        </Card>

        <Card className="p-4 space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-medium">Alumni Registered</span>
            <TrendingUp className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">
            {metrics.totalAlumniRegistered}
          </div>
          <p className="text-[11px] text-slate-500">
            Active post-graduate network
          </p>
        </Card>
      </div>

      {/* Two Column Diagnostic Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Document Expiry Warnings Monitor */}
        <Card>
          <CardHeader className="py-4 px-6 border-b border-slate-100">
            <CardTitle className="text-sm font-bold flex items-center justify-between">
              <span>Document Expiry Monitor (Next 60 Days)</span>
              <span className="text-xs text-amber-700 font-mono font-normal">
                {expiringInfo.expiringSoon.length} Approaching Expiry
              </span>
            </CardTitle>
            <CardDescription className="text-xs">
              Configurable windows (90d, 60d, 30d, 14d, 7d). Expired records remain preserved historically.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {expiringInfo.expiringSoon.length > 0 ? (
              expiringInfo.expiringSoon.map((doc) => (
                <div
                  key={doc.id}
                  className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-amber-950 block">{doc.title}</span>
                    <span className="text-[11px] text-amber-800">
                      {doc.studentName} ({doc.admissionNumber}) · {doc.documentTypeName}
                    </span>
                  </div>
                  <div className="text-right font-mono text-[11px]">
                    <span className="text-amber-900 font-bold block">Expires: {doc.expiryDate}</span>
                    <span className="text-[10px] text-amber-700">Notice Dispatched</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                All mandatory credentials and identity documents are within current validity windows.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Departure Clearance Bottleneck Analyzer */}
        <Card>
          <CardHeader className="py-4 px-6 border-b border-slate-100">
            <CardTitle className="text-sm font-bold flex items-center justify-between">
              <span>Clearance Bottlenecks by Department</span>
              <span className="text-xs text-slate-500 font-mono font-normal">
                {clearances.length} Active Requests
              </span>
            </CardTitle>
            <CardDescription className="text-xs">
              Identifies departmental friction delaying student transfers or formal departures.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            {[
              { label: 'Finance & Tuition Settlements', count: pendingByDept.finance, total: clearances.length },
              { label: 'Transport Seat & Route Surrenders', count: pendingByDept.transport, total: clearances.length },
              { label: 'Library Circulations & Fine Overdues', count: pendingByDept.library, total: clearances.length },
              { label: 'Academic & Laboratory Assessments', count: pendingByDept.academic, total: clearances.length },
              { label: 'Administration & Permanent Archiving', count: pendingByDept.administration, total: clearances.length },
            ].map((item, idx) => {
              const pct = clearances.length > 0 ? Math.round((item.count / clearances.length) * 100) : 0;
              return (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-800">{item.label}</span>
                    <span className="font-mono text-slate-600">
                      {item.count} pending ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        item.count > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(5, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
