/**
 * The Great Garden School OS - Enrollment Data Quality & Diagnostic Scanner
 * Inspects integrity anomalies across offers, conversion records, students, and canonical invoices.
 */

import React, { useState, useEffect } from 'react';
import { EnrollmentQualityIssue, enrollmentDataQualityService } from '../../../services/admissions/enrollmentDataQualityService';
import { ShieldAlert, AlertTriangle, CheckCircle2, RefreshCw, X, ArrowRight } from 'lucide-react';

interface EnrollmentDataQualityModalProps {
  isOpen: boolean;
  onClose: () => void;
  campusId?: string;
  onNavigateToApp?: (applicationId: string) => void;
}

export const EnrollmentDataQualityModal: React.FC<EnrollmentDataQualityModalProps> = ({
  isOpen,
  onClose,
  campusId,
  onNavigateToApp,
}) => {
  const [issues, setIssues] = useState<EnrollmentQualityIssue[]>([]);
  const [isScanning, setIsScanning] = useState(false);

  const runScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const results = enrollmentDataQualityService.runDiagnostics(campusId);
      setIssues(results);
      setIsScanning(false);
    }, 400);
  };

  useEffect(() => {
    if (isOpen) {
      runScan();
    }
  }, [isOpen, campusId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden border border-gray-200">
        <div className="bg-gradient-to-r from-gray-900 to-gray-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <ShieldAlert className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold">Enrollment Data Quality Diagnostics</h2>
              <p className="text-xs text-gray-300">Automated consistency scanner for intake conversion integrity</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <span className="font-semibold text-gray-700">Diagnostic Inspection Results</span>
            <button
              onClick={runScan}
              disabled={isScanning}
              className="text-xs text-emerald-700 font-bold hover:underline flex items-center space-x-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Re-run Scanner</span>
            </button>
          </div>

          {issues.length === 0 ? (
            <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <p className="font-bold text-emerald-900 text-sm">All Enrollment Data Healthy</p>
              <p className="text-xs text-emerald-700">
                No unlinked offers, orphaned invoices, or missing student identity mappings detected.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {issues.map((issue) => (
                <div
                  key={issue.id}
                  className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                    issue.severity === 'CRITICAL'
                      ? 'border-rose-200 bg-rose-50/70'
                      : issue.severity === 'WARNING'
                      ? 'border-amber-200 bg-amber-50/70'
                      : 'border-blue-200 bg-blue-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {issue.severity === 'CRITICAL' ? (
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      )}
                      <span className="font-bold text-gray-900">{issue.title}</span>
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        issue.severity === 'CRITICAL'
                          ? 'bg-rose-200 text-rose-900'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {issue.severity}
                    </span>
                  </div>

                  <p className="text-gray-700 text-[11px]">{issue.description}</p>
                  <div className="pt-1 flex items-center justify-between text-[11px] text-gray-500">
                    <span>
                      Suggested Action: <strong className="text-gray-800">{issue.suggestedAction}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-xs rounded-xl transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
