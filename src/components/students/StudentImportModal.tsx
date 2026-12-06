import React, { useState } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Download,
  ArrowRight,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useToast } from '../ui/Toast';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import { StudentImportPreview } from '../../types/student';

interface StudentImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const SAMPLE_CSV_DATA = [
  {
    firstName: 'Noah',
    lastName: 'Bennett',
    admissionNumber: 'TGG-2026-9112',
    rollNumber: '10A-31',
    gradeLevel: 'Grade 10',
    classSection: 'Section 10-A',
    gender: 'Male',
    dateOfBirth: '2010-02-14',
    parentName: 'Sarah Bennett',
    parentPhone: '+1 (555) 782-9912',
    parentEmail: 's.bennett@example.com',
    address: '14 Elmwood Lane',
    campus: 'Main Campus',
  },
  {
    firstName: 'Isabella',
    lastName: 'Martinez',
    admissionNumber: 'TGG-2026-9113',
    rollNumber: '10A-32',
    gradeLevel: 'Grade 10',
    classSection: 'Section 10-A',
    gender: 'Female',
    dateOfBirth: '2010-08-19',
    parentName: 'Carlos Martinez',
    parentPhone: '+1 (555) 381-0029',
    parentEmail: 'c.martinez@example.com',
    address: '89 Sunset Blvd',
    campus: 'Main Campus',
  },
  {
    firstName: 'Liam',
    lastName: 'Chen',
    admissionNumber: 'TGG-2026-0842', // Duplicate test
    rollNumber: '10A-33',
    gradeLevel: 'Grade 10',
    classSection: 'Section 10-A',
    gender: 'Male',
    dateOfBirth: '2010-10-03',
    parentName: 'Wei Chen',
    parentPhone: '+1 (555) 441-2918',
    parentEmail: 'w.chen@example.com',
    address: '12 Blossom Ridge',
    campus: 'Main Campus',
  },
];

export const StudentImportModal: React.FC<StudentImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const toast = useToast();
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');
  const [preview, setPreview] = useState<StudentImportPreview | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  const handleSimulateUpload = () => {
    const res = studentService.validateImportData(SAMPLE_CSV_DATA);
    setPreview(res);
    setStep('preview');
  };

  const handleExecuteImport = () => {
    if (!preview) return;
    setIsProcessing(true);
    const session = authService.getSession();
    const count = studentService.processImport(preview, session);
    setImportedCount(count);
    setIsProcessing(false);
    setStep('result');
    onSuccess?.();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Batch Student CSV / XLSX Import Engine"
      description="Enterprise batch data pipeline with structural validation, duplicate detection, and dry-run preview."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            {step === 'result' ? 'Close' : 'Cancel'}
          </Button>

          {step === 'upload' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleSimulateUpload}
              leftIcon={<Upload className="w-4 h-4" />}
            >
              Parse Sample CSV & Validate
            </Button>
          )}

          {step === 'preview' && (
            <Button
              variant="primary"
              size="sm"
              onClick={handleExecuteImport}
              disabled={isProcessing || !preview || preview.validRowsCount === 0}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              {isProcessing
                ? 'Processing Batch...'
                : `Confirm & Import ${preview?.validRowsCount || 0} Valid Records`}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Step 1: Upload */}
        {step === 'upload' && (
          <div className="space-y-4">
            <div className="p-8 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50 text-center space-y-3">
              <FileSpreadsheet className="w-12 h-12 text-emerald-600 mx-auto" />
              <div>
                <h4 className="font-bold text-sm text-slate-800">
                  Select CSV or Excel (.xlsx) File
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Drag and drop student roster here. Max 5,000 records per batch.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => toast.info('Template Ready', 'Prepared official TGG Student Import Template (CSV).')}
                leftIcon={<Download className="w-3.5 h-3.5" />}
              >
                Download CSV Header Template
              </Button>
            </div>
          </div>
        )}

        {/* Step 2: Preview & Validation Table */}
        {step === 'preview' && preview && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900">
                <span className="text-[10px] font-bold uppercase">Valid Rows</span>
                <p className="text-xl font-black">{preview.validRowsCount}</p>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                <span className="text-[10px] font-bold uppercase">Duplicates</span>
                <p className="text-xl font-black">{preview.duplicateRowsCount}</p>
              </div>
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-900">
                <span className="text-[10px] font-bold uppercase">Errors</span>
                <p className="text-xl font-black">{preview.invalidRowsCount}</p>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">Row</th>
                    <th className="py-2.5 px-3 font-bold">Student Name</th>
                    <th className="py-2.5 px-3 font-bold">Admission #</th>
                    <th className="py-2.5 px-3 font-bold">Cohort</th>
                    <th className="py-2.5 px-3 font-bold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.rows.map((r) => (
                    <tr key={r.rowNumber} className={r.isValid ? 'hover:bg-slate-50/60' : 'bg-rose-50/50'}>
                      <td className="py-2.5 px-3 font-mono">#{r.rowNumber}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {r.firstName} {r.lastName}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{r.admissionNumber}</td>
                      <td className="py-2.5 px-3">{r.gradeLevel} ({r.classSection})</td>
                      <td className="py-2.5 px-3">
                        {r.isValid ? (
                          <Badge variant="emerald" size="xs">
                            VALID
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-rose-600 font-bold">
                            {r.errors.join('; ')}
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

        {/* Step 3: Result */}
        {step === 'result' && (
          <div className="p-6 text-center space-y-3 bg-emerald-50 rounded-2xl border border-emerald-200">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
            <h4 className="font-bold text-base text-emerald-950">
              Batch Ingestion Completed Successfully!
            </h4>
            <p className="text-xs text-emerald-900">
              Successfully imported {importedCount} new student and guardian profiles into the institutional directory.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
};
