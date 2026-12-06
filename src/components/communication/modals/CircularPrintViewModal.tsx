import React from 'react';
import { X, Printer, Download, CheckCircle2, ShieldCheck, Building } from 'lucide-react';
import { SchoolCircular } from '../../../types/communication';

interface CircularPrintViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  circular: SchoolCircular;
}

export const CircularPrintViewModal: React.FC<CircularPrintViewModalProps> = ({
  isOpen,
  onClose,
  circular,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-slate-100 rounded-2xl shadow-2xl border border-slate-300 max-w-4xl w-full max-h-[95vh] flex flex-col overflow-hidden">
        {/* Modal Top Control Bar (hidden during print) */}
        <div className="px-6 py-3 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Institutional Circular Print Preview
            </span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-200 font-mono">
              {circular.referenceCode}
            </span>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-medium flex items-center space-x-1.5 transition-colors shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Official Circular</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Sheet (standard A4 appearance) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-200">
          <div className="bg-white text-slate-900 w-full max-w-[210mm] min-h-[297mm] p-8 sm:p-12 shadow-lg border border-slate-300 rounded-lg flex flex-col justify-between print:shadow-none print:border-none print:m-0 print:p-8">
            <div>
              {/* Header Letterhead */}
              <div className="border-b-2 border-slate-900 pb-6 mb-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-14 h-14 rounded-full bg-emerald-800 text-white flex items-center justify-center font-serif text-2xl font-bold shadow-xs">
                      GG
                    </div>
                    <div>
                      <h1 className="text-2xl font-serif font-black tracking-tight text-slate-900">
                        THE GREAT GARDEN SCHOOL
                      </h1>
                      <p className="text-xs tracking-widest uppercase font-semibold text-slate-600">
                        DIRECTORATE OF ACADEMIC AFFAIRS & INSTITUTIONAL GOVERNANCE
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {circular.campusName} • Established 1994 • Academic Integrity & Excellence
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="px-3 py-1 bg-slate-100 rounded-md border border-slate-300 inline-block font-mono text-xs font-bold text-slate-800">
                      {circular.referenceCode}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-1">
                      Doc ID: {circular.circularNumber}
                    </div>
                  </div>
                </div>
              </div>

              {/* Circular Metadata Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 mb-6 border-b border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Issue Date</span>
                  <span className="font-semibold text-slate-800">{circular.issueDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Effective Date</span>
                  <span className="font-semibold text-slate-800">{circular.effectiveDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Distribution Scope</span>
                  <span className="font-semibold text-slate-800">
                    {circular.audienceRule.targetRoles.map((r) => r.toUpperCase()).join(', ')}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">Status</span>
                  <span className="font-bold text-emerald-700 uppercase">OFFICIAL DIRECTIVE</span>
                </div>
              </div>

              {/* Subject Title */}
              <div className="mb-6">
                <span className="text-xs uppercase tracking-wider font-bold text-purple-900 block mb-1">
                  CIRCULAR DIRECTIVE
                </span>
                <h2 className="text-lg font-serif font-bold text-slate-950 border-l-4 border-purple-700 pl-3 leading-snug">
                  {circular.subject}
                </h2>
              </div>

              {/* Circular Directive Body */}
              <div className="prose prose-slate max-w-none text-xs sm:text-sm leading-relaxed space-y-4 font-serif text-slate-800 whitespace-pre-line mb-8">
                {circular.body}
              </div>

              {/* Multilingual section if available */}
              {circular.multilingualVariants && circular.multilingualVariants.length > 0 && (
                <div className="mt-8 pt-6 border-t border-slate-200 text-right space-y-2 bg-slate-50 p-4 rounded-lg">
                  <span className="text-xs font-bold text-slate-700 block">
                    اردو نقل برائے والدین و اساتذہ
                  </span>
                  <h3 className="text-base font-bold text-slate-900" dir="rtl">
                    {circular.multilingualVariants[0].title}
                  </h3>
                  <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed" dir="rtl">
                    {circular.multilingualVariants[0].body}
                  </p>
                </div>
              )}
            </div>

            {/* Signatory Box & Perforated Return Slip */}
            <div className="mt-12 space-y-8">
              {/* Signatures */}
              <div className="flex justify-between items-end pt-4">
                <div className="space-y-1">
                  <div className="w-32 h-10 border-b border-dashed border-slate-400 flex items-end">
                    <span className="text-[10px] italic text-slate-400">[Digital Seal Verified]</span>
                  </div>
                  <div className="text-xs font-bold text-slate-900">{circular.issuerName}</div>
                  <div className="text-[11px] text-slate-600">{circular.issuerTitle}</div>
                </div>

                <div className="w-28 h-28 rounded-full border-2 border-slate-300 flex flex-col items-center justify-center p-2 text-center text-[9px] font-mono text-slate-400">
                  <ShieldCheck className="w-6 h-6 text-emerald-600 mb-1" />
                  <span>GREAT GARDEN</span>
                  <span className="font-bold">SEAL OF RECORD</span>
                  <span>{circular.issueDate}</span>
                </div>
              </div>

              {/* Perforated Acknowledgement Slip (if required) */}
              {circular.requiresAcknowledgement && (
                <div className="pt-6 border-t-2 border-dashed border-slate-400">
                  <div className="flex items-center justify-between mb-3 text-[10px] font-mono text-slate-500 uppercase tracking-widest">
                    <span>✂ TEAR ALONG DOTTED LINE — OFFICIAL ACKNOWLEDGEMENT SLIP ✂</span>
                    <span>DUE: {circular.acknowledgementDeadline || '7 DAYS'}</span>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>CIRCULAR ACKNOWLEDGEMENT SLIP: {circular.referenceCode}</span>
                      <span>ROLL NUMBER: _____________</span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      I hereby acknowledge receipt and understand the directives outlined in the above circular regarding "{circular.subject}".
                    </p>
                    <div className="grid grid-cols-3 gap-4 pt-3 text-[11px] text-slate-700">
                      <div>Student Name: _______________________</div>
                      <div>Parent/Guardian Signature: __________________</div>
                      <div>Date: _______________</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
