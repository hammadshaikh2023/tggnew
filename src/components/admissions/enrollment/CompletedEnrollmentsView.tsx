/**
 * The Great Garden School OS - Completed Enrollments Register & Corrections
 * Authoritative historical register of all converted students with audit trails and administrative corrections.
 */

import React, { useState, useEffect } from 'react';
import {
  AdmissionEnrollmentConversion,
  EnrollmentCorrectionRecord,
} from '../../../types/admissions';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { EnrollmentCorrectionModal } from './EnrollmentCorrectionModal';
import {
  GraduationCap,
  Search,
  CheckCircle2,
  Edit3,
  Receipt,
  Users,
  Calendar,
  Building,
  History,
  ExternalLink,
} from 'lucide-react';

interface CompletedEnrollmentsViewProps {
  campusId?: string;
  onOpenStudentDossier?: (conversion: AdmissionEnrollmentConversion) => void;
}

export const CompletedEnrollmentsView: React.FC<CompletedEnrollmentsViewProps> = ({
  campusId,
  onOpenStudentDossier,
}) => {
  const [conversions, setConversions] = useState<AdmissionEnrollmentConversion[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCorrectionConv, setSelectedCorrectionConv] = useState<AdmissionEnrollmentConversion | null>(null);
  const [viewHistoryConv, setViewHistoryConv] = useState<AdmissionEnrollmentConversion | null>(null);
  const [correctionHistory, setCorrectionHistory] = useState<EnrollmentCorrectionRecord[]>([]);

  const reloadData = () => {
    const list = admissionEnrollmentConversionService.getConversions({ campusId });
    setConversions(list.filter((c) => c.conversionStatus === 'COMPLETED'));
  };

  useEffect(() => {
    reloadData();
    const unsub = admissionEnrollmentConversionService.subscribe(reloadData);
    return () => unsub();
  }, [campusId]);

  const handleOpenHistory = (conv: AdmissionEnrollmentConversion) => {
    const records = admissionEnrollmentConversionService.getCorrectionsForConversion(conv.id);
    setCorrectionHistory(records);
    setViewHistoryConv(conv);
  };

  const filteredConversions = conversions.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      c.applicantName.toLowerCase().includes(q) ||
      (c.studentAdmissionNumber && c.studentAdmissionNumber.toLowerCase().includes(q)) ||
      c.applicationNumber.toLowerCase().includes(q) ||
      c.targetGradeName.toLowerCase().includes(q) ||
      (c.primaryGuardianName && c.primaryGuardianName.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Enrolled Students Register & Corrections</h1>
          <p className="text-xs text-gray-500 mt-1">
            Authoritative registry of students converted from admissions with full academic placement, billing provenance, and audited post-conversion administrative corrections.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search enrolled students, admission #..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider font-semibold">
              <tr>
                <th className="py-3.5 px-4">Student & Admission #</th>
                <th className="py-3.5 px-4">Academic Placement</th>
                <th className="py-3.5 px-4">Primary Guardian</th>
                <th className="py-3.5 px-4">Admission Fee Status</th>
                <th className="py-3.5 px-4">Converted Date & By</th>
                <th className="py-3.5 px-4 text-right">Administrative Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredConversions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400">
                    No converted student records found matching filter.
                  </td>
                </tr>
              ) : (
                filteredConversions.map((conv) => {
                  return (
                    <tr key={conv.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900">{conv.applicantName}</div>
                        <div className="flex items-center space-x-1.5 mt-0.5">
                          <span className="font-mono text-emerald-800 font-bold bg-emerald-50 px-1.5 py-0.5 rounded text-[11px]">
                            {conv.studentAdmissionNumber}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">({conv.applicationNumber})</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-800">{conv.targetGradeName}</div>
                        <div className="text-[11px] text-gray-500">
                          {conv.targetSectionName || 'Unassigned Section'} • Roll:{' '}
                          <span className="font-mono font-medium text-gray-700">
                            {conv.assignedRollNumber || 'N/A'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-900">{conv.primaryGuardianName || 'Primary Guardian'}</div>
                        <div className="text-[11px] text-gray-500">{conv.targetCampusName}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-1.5">
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                              conv.billingStatus === 'PAID'
                                ? 'bg-emerald-100 text-emerald-800'
                                : conv.billingStatus === 'PARTIALLY_PAID'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {conv.billingStatus.replace('_', ' ')}
                          </span>
                          {conv.invoiceNumber && (
                            <span className="font-mono text-[11px] text-gray-500">{conv.invoiceNumber}</span>
                          )}
                        </div>
                        {conv.invoiceAmountMinor && (
                          <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                            {conv.invoiceCurrency || 'PKR'} {(conv.invoiceAmountMinor / 100).toFixed(2)}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-gray-900 font-medium">
                          {conv.completedAt ? new Date(conv.completedAt).toLocaleDateString() : 'N/A'}
                        </div>
                        <div className="text-[11px] text-gray-500">By: {conv.initiatedByUserName}</div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <button
                            onClick={() => handleOpenHistory(conv)}
                            title="View Correction History"
                            className="p-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg transition"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setSelectedCorrectionConv(conv)}
                            className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-xs rounded-lg transition flex items-center space-x-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Correct</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Correction History Modal */}
      {viewHistoryConv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200">
            <div className="bg-gradient-to-r from-gray-800 to-gray-900 px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <History className="w-5 h-5 text-emerald-400" />
                <h2 className="text-base font-bold">Correction History: {viewHistoryConv.applicantName}</h2>
              </div>
              <button onClick={() => setViewHistoryConv(null)} className="text-gray-400 hover:text-white">
                ✕
              </button>
            </div>

            <div className="p-6 max-h-96 overflow-y-auto space-y-3 text-xs">
              {correctionHistory.length === 0 ? (
                <p className="text-gray-400 text-center py-6">
                  No post-conversion corrections have been applied to this student.
                </p>
              ) : (
                correctionHistory.map((corr) => (
                  <div key={corr.id} className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-900">{corr.fieldChanged} Corrected</span>
                      <span className="text-[10px] text-gray-400">
                        {new Date(corr.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-600">
                      <span className="line-through text-gray-400">{corr.previousValue}</span> →{' '}
                      <span className="font-semibold text-emerald-700">{corr.newValue}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 italic">"{corr.reason}"</p>
                    <p className="text-[10px] text-gray-400 pt-1">
                      Authorized by: {corr.authorizedByUserName}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setViewHistoryConv(null)}
                className="px-4 py-1.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold text-xs rounded-lg transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Correction Modal */}
      {selectedCorrectionConv && (
        <EnrollmentCorrectionModal
          conversion={selectedCorrectionConv}
          isOpen={Boolean(selectedCorrectionConv)}
          onClose={() => setSelectedCorrectionConv(null)}
          onCorrected={reloadData}
        />
      )}
    </div>
  );
};
