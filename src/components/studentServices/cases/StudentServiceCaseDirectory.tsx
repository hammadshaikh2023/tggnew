import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Plus,
  FileText,
  Clock,
  User,
  AlertTriangle,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentServiceCase,
  StudentServiceCaseStatus,
  StudentServiceCaseType,
  CaseSeverity,
} from '../../../types/studentServices';
import { studentServiceCaseService } from '../../../services/studentServices/studentServiceCaseService';
import { StudentServiceCaseDetailModal } from './StudentServiceCaseDetailModal';
import { StudentServiceCaseCreateModal } from './StudentServiceCaseCreateModal';

interface StudentServiceCaseDirectoryProps {
  session: UserSession | null;
  campusId?: string;
}

export const StudentServiceCaseDirectory: React.FC<StudentServiceCaseDirectoryProps> = ({
  session,
  campusId,
}) => {
  const [cases, setCases] = useState<StudentServiceCase[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');

  const [selectedCase, setSelectedCase] = useState<StudentServiceCase | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const orgId = session?.organizationId || 'org_the_great_garden';
  const effectiveCampusId = campusId === 'all' ? undefined : campusId;

  const loadData = () => {
    const list = studentServiceCaseService.getCases({
      organizationId: orgId,
      campusId: effectiveCampusId,
      caseType: selectedType === 'ALL' ? undefined : (selectedType as StudentServiceCaseType),
      status: selectedStatus === 'ALL' ? undefined : (selectedStatus as StudentServiceCaseStatus),
      severity: selectedSeverity === 'ALL' ? undefined : (selectedSeverity as CaseSeverity),
      searchQuery: searchQuery || undefined,
    });
    setCases(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentServiceCaseService.subscribe(loadData);
    return unsub;
  }, [effectiveCampusId, selectedType, selectedStatus, selectedSeverity, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Top Filter & Action Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[260px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by case #, student name, admission #, category..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Case Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Case Types</option>
            <option value="DISCIPLINE">Discipline</option>
            <option value="BEHAVIOR">Behavior</option>
            <option value="WELFARE">Welfare</option>
            <option value="SAFEGUARDING">Safeguarding</option>
            <option value="ATTENDANCE_SUPPORT">Attendance Support</option>
            <option value="PEER_CONFLICT">Peer Conflict</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Open</option>
            <option value="ASSESSMENT">Assessment</option>
            <option value="ACTION_PLAN">Action Plan</option>
            <option value="MONITORING">Monitoring</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Severity Filter */}
          <select
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
            className="text-xs font-semibold px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden text-slate-700 cursor-pointer"
          >
            <option value="ALL">All Severities</option>
            <option value="LOW">Low</option>
            <option value="MODERATE">Moderate</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-xs transition shadow-xs flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" /> Open New Case
          </button>
        </div>
      </div>

      {/* Cases List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {cases.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-700">No Student Service Cases Found</p>
            <p className="text-slate-400 mt-0.5">Adjust filter criteria or create a new student service case.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Case #</th>
                  <th className="py-3 px-4">Student & Grade</th>
                  <th className="py-3 px-4">Type & Category</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4">Dates</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                {cases.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => {
                      setSelectedCase(c);
                      setIsDetailOpen(true);
                    }}
                    className="hover:bg-slate-50/80 transition cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {c.caseNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{c.studentName}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {c.admissionNumber} · {c.gradeLevel} ({c.sectionName})
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800">{c.caseType}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{c.category}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          c.severity === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : c.severity === 'HIGH'
                            ? 'bg-amber-100 text-amber-800'
                            : c.severity === 'MODERATE'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {c.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            c.status === 'RESOLVED' || c.status === 'CLOSED'
                              ? 'bg-emerald-500'
                              : c.status === 'ACTION_PLAN'
                              ? 'bg-purple-500'
                              : c.status === 'MONITORING'
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        {c.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-semibold">{c.assignedUserName || 'Unassigned'}</div>
                      <div className="text-[10px] text-slate-400">{c.assignedRole || c.assignedDepartment || 'General Pool'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-[11px] text-slate-500 font-mono">
                      <div>Opened: {c.openedAt.split('T')[0]}</div>
                      {c.dueDate && <div>Due: {c.dueDate.split('T')[0]}</div>}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <span className="text-slate-400 hover:text-slate-900 transition font-bold text-xs inline-flex items-center gap-0.5">
                        View <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Case Detail Modal */}
      {selectedCase && (
        <StudentServiceCaseDetailModal
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          caseData={selectedCase}
          session={session}
          onUpdated={() => {
            const updated = studentServiceCaseService.getCaseById(selectedCase.id);
            if (updated) setSelectedCase({ ...updated });
            loadData();
          }}
        />
      )}

      {/* Create Case Modal */}
      <StudentServiceCaseCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        session={session}
        campusId={effectiveCampusId}
        onCreated={(newCase) => {
          setSelectedCase(newCase);
          setIsDetailOpen(true);
          loadData();
        }}
      />
    </div>
  );
};
