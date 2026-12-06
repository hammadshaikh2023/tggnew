import React, { useState } from 'react';
import { X, Clipboard, CheckCircle2, AlertTriangle, AlertCircle, ArrowRight } from 'lucide-react';
import { AttendanceEligibilityStatus, BulkMarksRow } from '../../types/marks';

interface MarksBulkPasteModalProps {
  isOpen: boolean;
  onClose: () => void;
  maximumMarks: number;
  onApply: (rows: BulkMarksRow[]) => void;
}

export const MarksBulkPasteModal: React.FC<MarksBulkPasteModalProps> = ({
  isOpen,
  onClose,
  maximumMarks,
  onApply,
}) => {
  const [pastedText, setPastedText] = useState('');
  const [parsedRows, setParsedRows] = useState<BulkMarksRow[]>([]);
  const [hasParsed, setHasParsed] = useState(false);

  if (!isOpen) return null;

  const handleParse = () => {
    if (!pastedText.trim()) return;

    const lines = pastedText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const rows: BulkMarksRow[] = [];

    for (const line of lines) {
      // Split by tab, comma, or semicolon
      const parts = line.includes('\t')
        ? line.split('\t')
        : line.includes(',')
        ? line.split(',')
        : line.split(/\s{2,}/);

      if (parts.length === 0) continue;

      const rollOrAdm = parts[0]?.trim() || '';
      const rawMarksVal = parts[1]?.trim();
      const remarks = parts[2]?.trim();

      let attendanceStatus: AttendanceEligibilityStatus = 'PRESENT';
      let rawMarks: number | undefined = undefined;
      let isValid = true;
      let errorMessage = '';

      if (rawMarksVal !== undefined && rawMarksVal !== '') {
        const upper = rawMarksVal.toUpperCase();
        if (upper === 'AB' || upper === 'ABSENT') {
          attendanceStatus = 'ABSENT';
        } else if (upper === 'EXC' || upper === 'EXCUSED') {
          attendanceStatus = 'EXCUSED';
        } else if (upper === 'EXM' || upper === 'EXEMPT') {
          attendanceStatus = 'EXEMPT';
        } else {
          const num = parseFloat(rawMarksVal);
          if (isNaN(num)) {
            isValid = false;
            errorMessage = 'Non-numeric score';
          } else if (num < 0) {
            isValid = false;
            errorMessage = 'Negative score';
          } else if (num > maximumMarks) {
            isValid = false;
            errorMessage = `Exceeds max (${maximumMarks})`;
          } else {
            rawMarks = num;
          }
        }
      }

      rows.push({
        studentId: '',
        studentName: '',
        rollNumber: rollOrAdm,
        admissionNumber: rollOrAdm,
        rawMarks,
        attendanceStatus,
        teacherRemarks: remarks,
        isValid,
        errorMessage,
      });
    }

    setParsedRows(rows);
    setHasParsed(true);
  };

  const handleApply = () => {
    const validRows = parsedRows.filter((r) => r.isValid);
    onApply(validRows);
    onClose();
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.filter((r) => !r.isValid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-3xl w-full flex flex-col overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-100">
              <Clipboard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-800">Bulk Paste Marks from Spreadsheet</h3>
              <p className="text-xs text-slate-500">Copy table columns from Excel or Google Sheets and paste them below</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {!hasParsed ? (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  Spreadsheet Data (Columns: Roll Number or Adm No | Marks or AB/EXC | Optional Remarks)
                </label>
                <span className="text-xs text-slate-400">Max Component Marks: {maximumMarks}</span>
              </div>
              <textarea
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder={`Example:\n10A-14\t94\tExcellent work\n10A-15\t88\tGood effort\n10A-16\tAB\tAbsent`}
                rows={10}
                className="w-full font-mono text-sm p-3.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-slate-50"
              />
              <p className="text-xs text-slate-500 mt-2">
                Tip: Use tab-separated or comma-separated lines. Enter 'AB' for Absent, 'EXC' for Excused, or 'EXM' for Exempt.
              </p>
            </div>
          ) : (
            <div>
              {/* Validation Stats */}
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 mb-4">
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" /> {validCount} Valid Row(s)
                  </span>
                  {invalidCount > 0 && (
                    <span className="flex items-center gap-1.5 text-rose-700">
                      <AlertCircle className="w-4 h-4" /> {invalidCount} Invalid Row(s)
                    </span>
                  )}
                </div>
                <button
                  onClick={() => setHasParsed(false)}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-medium underline"
                >
                  Edit Raw Paste
                </button>
              </div>

              {/* Preview Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Identifier</th>
                      <th className="p-2.5">Marks / Status</th>
                      <th className="p-2.5">Remarks</th>
                      <th className="p-2.5">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {parsedRows.map((row, idx) => (
                      <tr key={idx} className={row.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/50'}>
                        <td className="p-2.5 font-medium text-slate-800">{row.rollNumber}</td>
                        <td className="p-2.5 text-slate-700">
                          {row.attendanceStatus !== 'PRESENT' ? (
                            <span className="font-semibold text-amber-700">{row.attendanceStatus}</span>
                          ) : (
                            <span>{row.rawMarks} / {maximumMarks}</span>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-500 font-sans">{row.teacherRemarks || '-'}</td>
                        <td className="p-2.5 font-sans">
                          {row.isValid ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium border border-emerald-200">
                              <CheckCircle2 className="w-3 h-3" /> Ready
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-rose-700 bg-rose-50 px-2 py-0.5 rounded text-[11px] font-medium border border-rose-200">
                              <AlertCircle className="w-3 h-3" /> {row.errorMessage}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-200 bg-slate-50/80">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          {!hasParsed ? (
            <button
              onClick={handleParse}
              disabled={!pastedText.trim()}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              Parse & Validate <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleApply}
              disabled={validCount === 0}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors flex items-center gap-2"
            >
              Apply {validCount} Valid Entries
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
