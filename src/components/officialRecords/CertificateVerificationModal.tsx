import React, { useState } from 'react';
import { Search, ShieldCheck, ShieldAlert, CheckCircle2, AlertTriangle, QrCode } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { studentCertificateService } from '../../services/students/studentCertificateService';
import { CertificateVerificationResult } from '../../types/studentOfficialRecords';

interface CertificateVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export const CertificateVerificationModal: React.FC<CertificateVerificationModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<CertificateVerificationResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleVerify = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setTimeout(() => {
      const res = studentCertificateService.verifyCertificateNumber(query);
      setResult(res);
      setIsSearching(false);
    }, 250);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Public Institutional Certificate Verification"
      description="Validate the authenticity of official student credentials, transcripts, and transfer certificates."
      size="md"
      footer={
        <div className="flex justify-end w-full">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <form onSubmit={handleVerify} className="flex gap-2">
          <Input
            placeholder="Enter Certificate No (e.g. TGG-CERT-2026-000101) or QR Hash..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={isSearching || !query.trim()}
            leftIcon={<Search className="w-4 h-4" />}
          >
            {isSearching ? 'Verifying...' : 'Verify'}
          </Button>
        </form>

        {result && (
          <div
            className={`p-4 rounded-xl border ${
              result.isValid
                ? 'bg-emerald-50/60 border-emerald-200'
                : 'bg-rose-50/60 border-rose-200'
            } space-y-3`}
          >
            <div className="flex items-center gap-2.5">
              {result.isValid ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <div>
                <h4
                  className={`font-bold text-sm ${
                    result.isValid ? 'text-emerald-900' : 'text-rose-900'
                  }`}
                >
                  {result.isValid ? 'Authentic Institutional Credential' : 'Verification Unsuccessful'}
                </h4>
                <p
                  className={`text-[11px] ${
                    result.isValid ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {result.message}
                </p>
              </div>
            </div>

            {result.certificate && (
              <div className="pt-2 border-t border-slate-200/60 space-y-1.5 text-[11px] text-slate-700 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Student Name:</span>
                  <span className="font-bold text-slate-900">{result.certificate.studentName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Admission No:</span>
                  <span className="font-bold text-slate-900">{result.certificate.admissionNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Certificate Title:</span>
                  <span>{result.certificate.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Issue Date:</span>
                  <span>{result.certificate.issuedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Signatory:</span>
                  <span>{result.certificate.signatoryName} ({result.certificate.signatoryRole})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <span className={`font-bold uppercase ${result.certificate.status === 'issued' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {result.certificate.status}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
