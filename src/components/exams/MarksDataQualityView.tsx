import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Check,
  FileSearch,
} from 'lucide-react';
import { MarksDataQualityIssue } from '../../types/marks';
import { marksService } from '../../services/exams/marksService';
import { UserSession } from '../../types/auth';
import { useToast } from '../ui/Toast';

interface MarksDataQualityViewProps {
  session: UserSession;
}

export const MarksDataQualityView: React.FC<MarksDataQualityViewProps> = ({ session }) => {
  const { success } = useToast();
  const [issues, setIssues] = useState<MarksDataQualityIssue[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [filterSeverity, setFilterSeverity] = useState<'ALL' | 'ERROR' | 'WARNING'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [resolvingIssueId, setResolvingIssueId] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState('Verified and resolved by administrator');

  const refreshIssues = () => {
    const list = marksService.getDataQualityIssues();
    setIssues(list);
  };

  useEffect(() => {
    refreshIssues();
    const unsub = marksService.subscribe(refreshIssues);
    return () => unsub();
  }, []);

  const handleRunScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      marksService.runDataQualityScan();
      refreshIssues();
      setIsScanning(false);
    }, 400);
  };

  const handleResolve = (issueId: string) => {
    setResolutionNote('Verified and resolved by administrator');
    setResolvingIssueId(issueId);
  };

  const handleConfirmResolve = () => {
    if (!resolvingIssueId || !resolutionNote.trim()) return;
    marksService.resolveDataQualityIssue(resolvingIssueId, resolutionNote.trim(), session);
    setResolvingIssueId(null);
    refreshIssues();
    success('Issue Resolved', 'Audit resolution recorded.');
  };

  const filteredIssues = issues.filter((iss) => {
    if (filterSeverity !== 'ALL' && iss.severity !== filterSeverity) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchType = iss.issueType.toLowerCase().includes(q);
      const matchDesc = iss.description.toLowerCase().includes(q);
      const matchStd = iss.studentName?.toLowerCase().includes(q);
      const matchSub = iss.subjectName?.toLowerCase().includes(q);
      if (!matchType && !matchDesc && !matchStd && !matchSub) return false;
    }
    return true;
  });

  const errorCount = issues.filter((i) => i.severity === 'ERROR' && !i.isResolved).length;
  const warningCount = issues.filter((i) => i.severity === 'WARNING' && !i.isResolved).length;
  const resolvedCount = issues.filter((i) => i.isResolved).length;

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-700 rounded-xl border border-amber-100">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Marks Data Quality & Integrity Monitor</h3>
            <p className="text-xs text-slate-500">
              Automated anomaly detection for out-of-bound scores, orphan records, and scheme mismatches.
            </p>
          </div>
        </div>

        <button
          onClick={handleRunScan}
          disabled={isScanning}
          className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg shadow-sm transition-colors flex items-center gap-2"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
          {isScanning ? 'Scanning Cohorts...' : 'Run Integrity Scan'}
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-lg border border-rose-100">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Critical Errors</p>
            <p className="text-2xl font-bold text-slate-800">{errorCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg border border-amber-100">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Warnings</p>
            <p className="text-2xl font-bold text-slate-800">{warningCount}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg border border-emerald-100">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Resolved Issues</p>
            <p className="text-2xl font-bold text-slate-800">{resolvedCount}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search issue type, student, subject..."
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {(['ALL', 'ERROR', 'WARNING'] as const).map((sev) => (
            <button
              key={sev}
              onClick={() => setFilterSeverity(sev)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filterSeverity === sev
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      {/* Issues Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredIssues.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-emerald-500 opacity-60" />
            <p className="font-semibold text-slate-700">No Data Quality Violations Detected</p>
            <p className="text-xs text-slate-500 mt-1">All student marks conform to grading schemes and maximum ceilings.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Severity</th>
                  <th className="p-3.5">Issue Classification</th>
                  <th className="p-3.5">Assessment & Subject</th>
                  <th className="p-3.5">Student / Entity</th>
                  <th className="p-3.5">Description</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredIssues.map((issue) => (
                  <tr key={issue.id} className="hover:bg-slate-50/80">
                    <td className="p-3.5">
                      {issue.severity === 'ERROR' ? (
                        <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-700 border border-rose-200">
                          CRITICAL
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-amber-50 text-amber-700 border border-amber-200">
                          WARNING
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono font-medium text-slate-800">{issue.issueType}</td>
                    <td className="p-3.5">
                      <div className="font-medium text-slate-700">{issue.subjectName || '-'}</div>
                      <div className="text-[11px] text-slate-400">{issue.assessmentName}</div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-semibold text-slate-800">{issue.studentName || '-'}</div>
                    </td>
                    <td className="p-3.5 max-w-sm text-slate-600">{issue.description}</td>
                    <td className="p-3.5">
                      {issue.isResolved ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Resolved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[11px] font-medium border border-rose-200">
                          <AlertTriangle className="w-3 h-3" /> Active
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {!issue.isResolved && (
                        <button
                          onClick={() => handleResolve(issue.id)}
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1 ml-auto"
                        >
                          <Check className="w-3.5 h-3.5" /> Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Resolve Issue Modal */}
      {resolvingIssueId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full border border-slate-200 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-800">Resolve Data Quality Issue</h3>
            <p className="text-xs text-slate-500">
              Provide an audit note explaining how this marks integrity anomaly was verified or corrected.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                Resolution Note
              </label>
              <textarea
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                rows={3}
                className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setResolvingIssueId(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmResolve}
                disabled={!resolutionNote.trim()}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
