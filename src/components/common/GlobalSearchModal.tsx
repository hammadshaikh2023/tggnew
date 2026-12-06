import React, { useState, useEffect } from 'react';
import { Search, GraduationCap, Users, FileText, ArrowRight, X } from 'lucide-react';
import { SEED_STUDENTS, SEED_AUDIT_LOGS } from '../../db/seeds';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const matchedStudents = SEED_STUDENTS.filter((s) =>
    s.fullName.toLowerCase().includes(query.toLowerCase()) ||
    s.rollNumber.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 overflow-y-auto">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs" onClick={onClose} />

      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in zoom-in-95 duration-150">
        <div className="p-4 border-b border-slate-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across students, logs, modules, or press ESC to close..."
            className="w-full text-sm outline-hidden text-slate-800 placeholder:text-slate-400"
          />
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 max-h-80 overflow-y-auto space-y-1">
          <p className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Quick Navigation
          </p>
          <button
            onClick={() => {
              onNavigate('/academic-years');
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>Academic Sessions, Terms & Calendar (Phase 7A)</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button
            onClick={() => {
              onNavigate('/architecture');
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              <span>System Architecture & Relational Schema</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button
            onClick={() => {
              onNavigate('/roles-permissions');
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <span>22 RBAC Roles & Permissions Matrix</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>
          <button
            onClick={() => {
              onNavigate('/audit-logs');
              onClose();
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-xs font-semibold text-slate-800 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-purple-600" />
              <span>Immutable Audit Trail</span>
            </div>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {query && matchedStudents.length > 0 && (
            <>
              <p className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-2">
                Matched Students
              </p>
              {matchedStudents.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    onNavigate('/students');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-slate-50 text-xs text-left"
                >
                  <span className="font-semibold text-slate-900">{s.fullName} ({s.rollNumber})</span>
                  <span className="text-[11px] text-slate-500">{s.currentSectionName}</span>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
