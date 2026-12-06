import React, { useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { useToast } from '../ui/Toast';
import { authService } from '../../services/auth/authService';

interface StudentExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
}

export const StudentExportModal: React.FC<StudentExportModalProps> = ({
  isOpen,
  onClose,
  selectedCount,
}) => {
  const [format, setFormat] = useState<'csv' | 'xlsx' | 'pdf'>('xlsx');
  const [includeGuardians, setIncludeGuardians] = useState(true);
  const [includeMedical, setIncludeMedical] = useState(false);
  const [includeFinancial, setIncludeFinancial] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const toast = useToast();
  const session = authService.getSession();
  const isSuperAdminOrPrincipal = session?.activeRole === 'super_admin' || session?.activeRole === 'principal' || session?.activeRole === 'school_admin';

  const handleExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      toast.success(
        'Export Compiled',
        `Prepared ${selectedCount > 0 ? selectedCount : 'all'} student records (${format.toUpperCase()}).`
      );
      onClose();
    }, 800);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Institutional Student Roster Export"
      description="Export demographic, academic, and guardian records with role-based field sanitization."
      size="md"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleExport}
            disabled={isExporting}
            leftIcon={<Download className="w-4 h-4" />}
          >
            {isExporting ? 'Compiling File...' : `Download Export (${format.toUpperCase()})`}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <Select
          label="Target File Format"
          value={format}
          onChange={(e) => setFormat(e.target.value as any)}
          options={[
            { value: 'xlsx', label: 'Microsoft Excel (.xlsx)' },
            { value: 'csv', label: 'Standard CSV (.csv)' },
            { value: 'pdf', label: 'Archival PDF Roster (.pdf)' },
          ]}
        />

        <div className="space-y-2 pt-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Included Field Scopes
          </span>

          <label className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
            <span className="font-semibold text-slate-800">Primary Parent & Emergency Contacts</span>
            <input
              type="checkbox"
              checked={includeGuardians}
              onChange={(e) => setIncludeGuardians(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
          </label>

          <label className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 cursor-pointer">
            <span className="font-semibold text-slate-800">Tuition Balances & Fee Status</span>
            <input
              type="checkbox"
              checked={includeFinancial}
              onChange={(e) => setIncludeFinancial(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
          </label>

          <label className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer ${isSuperAdminOrPrincipal ? 'bg-slate-50 border-slate-200' : 'bg-slate-100 border-slate-200 opacity-60'}`}>
            <div>
              <span className="font-semibold text-slate-800 block">Confidential Health & Medical Notes</span>
              {!isSuperAdminOrPrincipal && (
                <span className="text-[10px] text-rose-600">Requires Medical/Admin RBAC Clearance</span>
              )}
            </div>
            <input
              type="checkbox"
              checked={includeMedical}
              disabled={!isSuperAdminOrPrincipal}
              onChange={(e) => setIncludeMedical(e.target.checked)}
              className="w-4 h-4 text-emerald-600 rounded"
            />
          </label>
        </div>
      </div>
    </Modal>
  );
};
