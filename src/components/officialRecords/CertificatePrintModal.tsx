import React from 'react';
import { Printer, Download, QrCode, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { OfficialCertificate } from '../../types/studentOfficialRecords';

interface CertificatePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate: OfficialCertificate | null;
}

export const CertificatePrintModal: React.FC<CertificatePrintModalProps> = ({
  isOpen,
  onClose,
  certificate,
}) => {
  if (!certificate) return null;

  const handlePrint = () => {
    window.print();
  };

  const isGoldCrest = certificate.templateTheme === 'gold_crest';
  const isFormal = certificate.templateTheme === 'formal';
  const isAcademic = certificate.templateTheme === 'academic';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Certificate: ${certificate.certificateNumber}`}
      description="Official institutional verifiable certificate rendered in high-resolution vector print layout."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="text-xs text-slate-500 font-mono">
            Status: <span className="font-bold text-emerald-700 uppercase">{certificate.status}</span> · Hash: {certificate.verificationQrHash.substring(0, 24)}...
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePrint}
              leftIcon={<Printer className="w-4 h-4" />}
            >
              Print / Save as PDF
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-4 bg-slate-100 rounded-2xl flex justify-center">
        {/* Printable Certificate Frame */}
        <div
          className={`w-full max-w-2xl bg-white p-8 sm:p-12 rounded-xl shadow-lg relative border-8 ${
            isGoldCrest
              ? 'border-amber-600/80'
              : isFormal
              ? 'border-slate-800'
              : isAcademic
              ? 'border-emerald-800'
              : 'border-slate-300'
          }`}
        >
          {/* Inner decorative double border */}
          <div className="border border-slate-300 p-6 sm:p-8 space-y-6 text-center relative">
            {/* Watermark */}
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none">
              <span className="text-6xl font-serif font-black uppercase text-slate-900 tracking-widest text-center">
                THE GREAT GARDEN SCHOOL
              </span>
            </div>

            {/* Header Lockup */}
            <div className="space-y-1">
              <h2 className="text-xs sm:text-sm font-serif font-bold uppercase tracking-widest text-slate-600">
                THE GREAT GARDEN SCHOOL OS
              </h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono">
                Chartered Institutional Academy · Accredited Registry
              </p>
              <div className="w-16 h-0.5 bg-amber-600 mx-auto my-2" />
              <h1 className="text-xl sm:text-2xl font-serif font-black text-slate-900 pt-2 tracking-tight">
                {certificate.title}
              </h1>
              <p className="text-xs font-mono text-slate-500">
                Official Credential No: <strong className="text-slate-800">{certificate.certificateNumber}</strong>
              </p>
            </div>

            {/* Body Prose */}
            <div className="py-4 text-xs sm:text-sm leading-relaxed text-slate-700 font-serif max-w-lg mx-auto">
              <p>{certificate.bodyText}</p>
              {certificate.customRemarks && (
                <p className="mt-3 text-xs italic text-slate-500">
                  Administrative Endorsement: {certificate.customRemarks}
                </p>
              )}
            </div>

            {/* Student Quick Summary Strip */}
            <div className="py-2.5 px-4 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-600 flex flex-wrap justify-between items-center gap-2 max-w-md mx-auto font-mono">
              <div>
                <span>Admission: </span>
                <strong className="text-slate-800">{certificate.admissionNumber}</strong>
              </div>
              <div>
                <span>Roll: </span>
                <strong className="text-slate-800">{certificate.rollNumber}</strong>
              </div>
              <div>
                <span>Session: </span>
                <strong className="text-slate-800">{certificate.academicYear}</strong>
              </div>
            </div>

            {/* Signatures & Seal Footer */}
            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-slate-200">
              {/* QR Verification Stamp */}
              <div className="flex items-center gap-3 text-left">
                <div className="w-16 h-16 bg-slate-900 text-white rounded-lg flex items-center justify-center p-2 shrink-0">
                  <QrCode className="w-12 h-12 text-emerald-400" />
                </div>
                <div className="space-y-0.5 text-[9px] text-slate-500 font-mono">
                  <span className="font-bold text-slate-700 block">PUBLIC QR VERIFIED</span>
                  <span className="block">Date: {certificate.issuedDate}</span>
                  <span className="text-emerald-700 block">SHA-256 VALIDATED</span>
                </div>
              </div>

              {/* Institutional Seal Mock */}
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-amber-600/70 flex items-center justify-center text-[8px] font-bold text-amber-800 uppercase tracking-tighter text-center">
                OFFICIAL<br />ACADEMIC<br />SEAL
              </div>

              {/* Signatory Line */}
              <div className="text-right space-y-1">
                <div className="w-44 border-b border-slate-800 pb-1 text-center font-serif text-sm font-bold text-slate-800">
                  {certificate.signatoryName}
                </div>
                <p className="text-[11px] font-semibold text-slate-600 text-center">
                  {certificate.signatoryRole}
                </p>
                <p className="text-[9px] text-slate-400 text-center font-mono">
                  The Great Garden School
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
