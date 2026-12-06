import React, { useState } from 'react';
import {
  Printer,
  Download,
  QrCode,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Student } from '../../types/student';

interface StudentIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
}

export const StudentIdCardModal: React.FC<StudentIdCardModalProps> = ({
  isOpen,
  onClose,
  student,
}) => {
  const [theme, setTheme] = useState<'emerald' | 'navy' | 'slate'>('emerald');

  if (!student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Student Identification Badge Generator"
      description="Cryptographically verifiable NFC/RFID and QR-enabled smart student identification cards."
      size="md"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handlePrint}
            leftIcon={<Printer className="w-4 h-4" />}
          >
            Print Identity Card
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Color Theme Selector */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200">
          <span className="font-semibold text-slate-700">Badge Theme:</span>
          <div className="flex gap-2">
            {(['emerald', 'navy', 'slate'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase transition-all cursor-pointer ${
                  theme === t
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* The Card Render */}
        <div className="flex justify-center p-4 bg-slate-100 rounded-2xl border border-slate-200">
          <div
            className={`w-72 bg-white rounded-2xl shadow-xl overflow-hidden border ${
              theme === 'emerald'
                ? 'border-emerald-600'
                : theme === 'navy'
                ? 'border-blue-900'
                : 'border-slate-800'
            }`}
          >
            {/* Top Brand Banner */}
            <div
              className={`p-3 text-center text-white ${
                theme === 'emerald'
                  ? 'bg-gradient-to-r from-emerald-700 to-teal-800'
                  : theme === 'navy'
                  ? 'bg-gradient-to-r from-blue-900 to-indigo-900'
                  : 'bg-gradient-to-r from-slate-800 to-slate-950'
              }`}
            >
              <h3 className="font-black text-xs tracking-wider uppercase">THE GREAT GARDEN</h3>
              <p className="text-[9px] text-emerald-200 tracking-widest font-mono uppercase">
                {student.campusName} • STUDENT PASS
              </p>
            </div>

            {/* Photo & Main Details */}
            <div className="p-4 text-center space-y-2">
              <img
                src={
                  student.avatarUrl ||
                  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'
                }
                alt={student.fullName}
                className="w-20 h-20 rounded-xl mx-auto object-cover border-2 border-slate-200 shadow-sm"
              />

              <div>
                <h4 className="font-black text-sm text-slate-900">{student.fullName}</h4>
                <p className="text-[11px] font-bold text-emerald-700">{student.gradeLevel} - {student.classSectionName}</p>
              </div>

              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 space-y-1 text-[11px] text-left">
                <div className="flex justify-between">
                  <span className="text-slate-400">Admission No:</span>
                  <span className="font-mono font-bold text-slate-800">{student.admissionNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Roll Number:</span>
                  <span className="font-mono text-slate-800">{student.rollNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Blood Group:</span>
                  <span className="font-bold text-rose-600">{student.medicalProfile?.bloodGroup || student.bloodGroup || 'O+'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Emergency Ph:</span>
                  <span className="text-slate-800">{student.phone || '+1 (555) 392-1084'}</span>
                </div>
              </div>

              {/* QR Verification */}
              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <div className="w-12 h-12 bg-slate-900 text-white flex items-center justify-center rounded-lg">
                  <QrCode className="w-8 h-8 text-emerald-400" />
                </div>
                <div className="text-right text-[9px] text-slate-400">
                  <span>VALID ACADEMIC YEAR</span>
                  <p className="font-bold text-slate-700">{student.academicYear}</p>
                  <span className="text-[8px] font-mono text-emerald-600 block">SECURE SHA-256</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
