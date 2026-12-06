import React, { useState } from 'react';
import { Download, FileSpreadsheet, CheckSquare, Square, FileText } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Teacher } from '../../types/teacher';

interface TeacherExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
}

export const TeacherExportModal: React.FC<TeacherExportModalProps> = ({
  isOpen,
  onClose,
  teachers,
}) => {
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [selectedFields, setSelectedFields] = useState<string[]>([
    'employeeId',
    'fullName',
    'departmentName',
    'designationName',
    'employmentType',
    'employmentStatus',
    'email',
    'phone',
    'joiningDate',
    'weeklyPeriodsCount',
    'attendanceRate',
  ]);

  const availableFields = [
    { key: 'employeeId', label: 'Employee ID' },
    { key: 'fullName', label: 'Full Name' },
    { key: 'departmentName', label: 'Department' },
    { key: 'designationName', label: 'Designation' },
    { key: 'employmentType', label: 'Employment Type' },
    { key: 'employmentStatus', label: 'Status' },
    { key: 'email', label: 'Contact Email' },
    { key: 'workEmail', label: 'Work Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'highestQualification', label: 'Qualification' },
    { key: 'specialization', label: 'Specialization' },
    { key: 'joiningDate', label: 'Joining Date' },
    { key: 'weeklyPeriodsCount', label: 'Weekly Periods' },
    { key: 'attendanceRate', label: 'Attendance Rate' },
  ];

  const handleToggleField = (key: string) => {
    if (selectedFields.includes(key)) {
      setSelectedFields(selectedFields.filter((f) => f !== key));
    } else {
      setSelectedFields([...selectedFields, key]);
    }
  };

  const handleSelectAll = () => {
    if (selectedFields.length === availableFields.length) {
      setSelectedFields([]);
    } else {
      setSelectedFields(availableFields.map((f) => f.key));
    }
  };

  const handleExport = () => {
    if (exportFormat === 'csv') {
      const headers = selectedFields.map((f) => {
        const item = availableFields.find((af) => af.key === f);
        return item ? `"${item.label}"` : `"${f}"`;
      });

      const rows = teachers.map((t) => {
        return selectedFields
          .map((f) => {
            const val = (t as any)[f] || '';
            return `"${String(val).replace(/"/g, '""')}"`;
          })
          .join(',');
      });

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `the_great_garden_faculty_roster_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const exportData = teachers.map((t) => {
        const obj: any = {};
        selectedFields.forEach((f) => {
          obj[f] = (t as any)[f];
        });
        return obj;
      });

      const jsonStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportData, null, 2));
      const link = document.createElement('a');
      link.setAttribute('href', jsonStr);
      link.setAttribute('download', `the_great_garden_faculty_roster_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Faculty Roster & Dossiers"
      description={`Download structured data export for ${teachers.length} faculty member(s).`}
      size="md"
    >
      <div className="space-y-4 text-xs">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2">
            Export Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setExportFormat('csv')}
              className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                exportFormat === 'csv'
                  ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold ring-2 ring-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <div className="text-left">
                <p>CSV / Spreadsheet</p>
                <span className="text-[10px] text-slate-500 font-normal">Excel, Sheets, Numbers</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setExportFormat('json')}
              className={`p-3 rounded-xl border flex items-center gap-3 transition-all ${
                exportFormat === 'json'
                  ? 'border-emerald-600 bg-emerald-50/50 text-emerald-900 font-bold ring-2 ring-emerald-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-5 h-5 text-blue-600" />
              <div className="text-left">
                <p>JSON Data Export</p>
                <span className="text-[10px] text-slate-500 font-normal">Raw structured schema</span>
              </div>
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
              Select Output Columns ({selectedFields.length}/{availableFields.length})
            </label>
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-[11px] text-emerald-600 font-semibold hover:underline"
            >
              {selectedFields.length === availableFields.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-xl border border-slate-200 max-h-48 overflow-y-auto">
            {availableFields.map((field) => {
              const isChecked = selectedFields.includes(field.key);
              return (
                <label
                  key={field.key}
                  onClick={() => handleToggleField(field.key)}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-white cursor-pointer select-none"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300" />
                  )}
                  <span className="text-slate-700 font-medium">{field.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExport}
            disabled={selectedFields.length === 0}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export {teachers.length} Records
          </Button>
        </div>
      </div>
    </Modal>
  );
};
