import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileJson, CheckSquare, Square } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { ParentProfile } from '../../types/parent';

interface ParentExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  parents: ParentProfile[];
}

export const ParentExportModal: React.FC<ParentExportModalProps> = ({
  isOpen,
  onClose,
  parents,
}) => {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [fields, setFields] = useState({
    fullName: true,
    relationship: true,
    email: true,
    phone: true,
    occupation: true,
    address: true,
    linkedChildren: true,
    campus: true,
    status: true,
    lastLogin: true,
  });

  const toggleField = (field: keyof typeof fields) => {
    setFields((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleExport = () => {
    const dataToExport = parents.map((p) => {
      const row: Record<string, any> = {};
      if (fields.fullName) row['Guardian Name'] = p.fullName;
      if (fields.relationship) row['Relationship'] = p.primaryRelationship;
      if (fields.email) row['Email'] = p.email;
      if (fields.phone) row['Phone'] = p.phone;
      if (fields.occupation) row['Occupation'] = p.occupation || 'N/A';
      if (fields.address) row['Address'] = `${p.address}, ${p.city}, ${p.state}`;
      if (fields.linkedChildren)
        row['Linked Children'] = p.relationships
          .map((r) => `${r.student?.fullName || r.studentId} (${r.relationship})`)
          .join('; ');
      if (fields.campus) row['Campus'] = p.campusName;
      if (fields.status) row['Account Status'] = p.status;
      if (fields.lastLogin) row['Last Login'] = p.lastLoginAt || 'Never';
      return row;
    });

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(dataToExport, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tgg_parents_directory_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
    } else {
      // CSV
      if (dataToExport.length === 0) return;
      const headers = Object.keys(dataToExport[0]);
      const csvRows = [
        headers.join(','),
        ...dataToExport.map((row) =>
          headers
            .map((h) => `"${String(row[h] || '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ];
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tgg_parents_directory_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
    }

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Guardian Directory"
      description="Export parent & guardian records with custom column selections."
      size="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExport}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export {parents.length} Records
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Export Format</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-all ${
                format === 'csv'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span className="font-bold">CSV / Excel Format</span>
            </button>

            <button
              type="button"
              onClick={() => setFormat('json')}
              className={`p-3 rounded-xl border flex items-center gap-2 cursor-pointer transition-all ${
                format === 'json'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileJson className="w-4 h-4 text-emerald-600" />
              <span className="font-bold">JSON Data Object</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 mb-2">Select Columns</label>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(fields).map((key) => {
              const k = key as keyof typeof fields;
              const isChecked = fields[k];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleField(k)}
                  className={`p-2 rounded-lg border flex items-center gap-2 text-left cursor-pointer transition-all ${
                    isChecked
                      ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}
                >
                  {isChecked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};
