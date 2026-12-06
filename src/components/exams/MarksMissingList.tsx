import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Bell,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  User,
  Clock,
  Download,
  BookOpen,
} from 'lucide-react';
import { MissingMarkItem } from '../../types/marks';
import { marksService } from '../../services/exams/marksService';
import { UserSession } from '../../types/auth';

interface MarksMissingListProps {
  session: UserSession;
  onNavigateToRegister?: (assessmentId: string, subjectId: string, componentId?: string) => void;
}

export const MarksMissingList: React.FC<MarksMissingListProps> = ({ session, onNavigateToRegister }) => {
  const [missingItems, setMissingItems] = useState<MissingMarkItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [remindedIds, setRemindedIds] = useState<Set<string>>(new Set());

  const refreshList = () => {
    const list = marksService.getMissingMarks();
    setMissingItems(list);
  };

  useEffect(() => {
    refreshList();
    const unsub = marksService.subscribe(refreshList);
    return () => unsub();
  }, []);

  const handleSendReminder = (item: MissingMarkItem) => {
    marksService.sendTeacherReminder(item, session);
    setRemindedIds((prev) => new Set(prev).add(item.id));
  };

  const handleSendAllReminders = () => {
    missingItems.forEach((item) => {
      marksService.sendTeacherReminder(item, session);
    });
    setRemindedIds(new Set(missingItems.map((m) => m.id)));
  };

  const filteredItems = missingItems.filter((item) => {
    if (selectedSubject !== 'ALL' && item.subjectId !== selectedSubject) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = item.studentName.toLowerCase().includes(q);
      const matchRoll = item.rollNumber.toLowerCase().includes(q);
      const matchAdm = item.admissionNumber.toLowerCase().includes(q);
      const matchSub = item.subjectName.toLowerCase().includes(q);
      const matchTeacher = item.assignedTeacherName?.toLowerCase().includes(q);
      if (!matchName && !matchRoll && !matchAdm && !matchSub && !matchTeacher) return false;
    }
    return true;
  });

  const uniqueSubjects = Array.from(new Set(missingItems.map((m) => m.subjectId))).map((id) => {
    const item = missingItems.find((m) => m.subjectId === id);
    return { id, name: item?.subjectName || id };
  });

  return (
    <div className="space-y-6">
      {/* Header Stat & Actions */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-xl border border-rose-100">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800">Missing Marks Tracking Register</h3>
            <p className="text-xs text-slate-500">
              Identifies eligible students without entered marks or confirmed attendance.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleSendAllReminders}
            disabled={missingItems.length === 0}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors flex items-center gap-2"
          >
            <Bell className="w-3.5 h-3.5" /> Dispatch All Reminders
          </button>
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
            placeholder="Search student, roll no, teacher..."
            className="w-full text-xs pl-9 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="text-xs p-2 border border-slate-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500"
          >
            <option value="ALL">All Subjects ({uniqueSubjects.length})</option>
            {uniqueSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Missing Items Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-emerald-500 opacity-60" />
            <p className="font-medium text-slate-700">All Marks Records Complete!</p>
            <p className="text-xs text-slate-500 mt-1">No missing student scores detected across active assessments.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Student Details</th>
                  <th className="p-3.5">Assessment & Subject</th>
                  <th className="p-3.5">Class / Section</th>
                  <th className="p-3.5">Assigned Teacher</th>
                  <th className="p-3.5">Days Overdue</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const isReminded = remindedIds.has(item.id);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">{item.studentName}</div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Roll: {item.rollNumber} • Adm: {item.admissionNumber}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-700">{item.subjectName}</div>
                        <div className="text-[11px] text-slate-400">
                          {item.componentName || 'Core Paper'} — {item.assessmentName}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-slate-700">{item.className}</div>
                        <div className="text-[11px] text-slate-400">{item.sectionName}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.assignedTeacherName || 'Instructor'}</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <Clock className="w-3 h-3" /> {item.daysOverdue} days overdue
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleSendReminder(item)}
                            disabled={isReminded}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors flex items-center gap-1 ${
                              isReminded
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            <Bell className="w-3 h-3" />
                            {isReminded ? 'Reminded' : 'Send Reminder'}
                          </button>

                          {onNavigateToRegister && (
                            <button
                              onClick={() =>
                                onNavigateToRegister(item.assessmentId, item.subjectId, item.componentId)
                              }
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors flex items-center gap-1"
                            >
                              <BookOpen className="w-3 h-3" /> Enter Score
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
