/**
 * The Great Garden School OS - Barcode, Spine Label, and Member Card Generator (Phase 14A)
 * Generates vector SVG barcodes (Code 128 / Code 39 simulation), spine labels with Dewey
 * call numbers & Cutter numbers, and ISO/IEC 7810 ID-1 formatted Library Patron Cards.
 */

import React from 'react';
import { LibraryMember } from '../types/library';
import { BookOpen, Library, School, QrCode } from 'lucide-react';

interface BarcodeLabelProps {
  barcode: string;
  accessionNumber: string;
  bookTitle: string;
  branchName: string;
  callNumber?: string;
}

/**
 * Deterministic vector SVG barcode generator for standard Code 128 rendering
 */
export const BarcodeSvg: React.FC<{ code: string; width?: number; height?: number }> = ({
  code,
  width = 200,
  height = 42,
}) => {
  // Generate distinct pseudo-Code-128 bar patterns deterministically
  const safeCode = (code || 'TGG-000000').toUpperCase();
  const bars: { x: number; width: number }[] = [];
  let currentX = 10;

  // Quiet zone and start guard
  bars.push({ x: currentX, width: 2 });
  currentX += 4;
  bars.push({ x: currentX, width: 1 });
  currentX += 3;

  for (let i = 0; i < safeCode.length; i++) {
    const charCode = safeCode.charCodeAt(i);
    const pattern = (charCode * 17 + i * 31) % 15;
    const w1 = (pattern % 3) + 1;
    const s1 = ((pattern >> 1) % 2) + 1;
    const w2 = ((pattern >> 2) % 3) + 1;
    const s2 = ((pattern >> 3) % 2) + 1;

    bars.push({ x: currentX, width: w1 });
    currentX += w1 + s1;
    bars.push({ x: currentX, width: w2 });
    currentX += w2 + s2;
  }

  // Stop guard
  bars.push({ x: currentX, width: 2 });
  currentX += 4;
  bars.push({ x: currentX, width: 1 });
  currentX += 10;

  return (
    <svg
      viewBox={`0 0 ${currentX} ${height}`}
      className="w-full h-full max-h-12"
      preserveAspectRatio="none"
    >
      <rect width={currentX} height={height} fill="#FFFFFF" />
      {bars.map((b, idx) => (
        <rect
          key={idx}
          x={b.x}
          y={2}
          width={b.width}
          height={height - 4}
          fill="#0f172a"
        />
      ))}
    </svg>
  );
};

export const BarcodeLabel: React.FC<BarcodeLabelProps> = ({
  barcode,
  accessionNumber,
  bookTitle,
  branchName,
  callNumber,
}) => {
  return (
    <div className="w-56 p-2.5 bg-white border border-slate-300 rounded text-center select-none font-sans print:border-black">
      <div className="text-[9px] font-bold tracking-tight uppercase text-slate-700 truncate">
        The Great Garden School • {branchName}
      </div>

      <div className="my-1 h-10 flex items-center justify-center">
        <BarcodeSvg code={barcode} />
      </div>

      <div className="font-mono text-xs font-bold tracking-widest text-slate-900">
        {barcode}
      </div>

      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-600 border-t border-slate-200 pt-1">
        <span className="font-mono font-semibold">Acc: {accessionNumber}</span>
        {callNumber && <span className="font-mono">{callNumber}</span>}
      </div>

      <div className="text-[9px] text-slate-500 truncate mt-0.5" title={bookTitle}>
        {bookTitle}
      </div>
    </div>
  );
};

interface SpineLabelProps {
  callNumber: string;
  authorCutter: string;
  year?: number;
  categoryCode?: string;
  branchCode?: string;
}

export const SpineLabel: React.FC<SpineLabelProps> = ({
  callNumber,
  authorCutter,
  year,
  categoryCode,
  branchCode,
}) => {
  return (
    <div className="w-20 min-h-[96px] p-2 bg-white border-2 border-slate-800 rounded flex flex-col justify-center items-center text-center font-mono select-none print:border-black">
      {branchCode && (
        <span className="text-[9px] font-bold text-slate-500 uppercase leading-none mb-1">
          {branchCode}
        </span>
      )}
      {categoryCode && (
        <span className="text-[10px] font-bold text-slate-700 leading-none mb-1">
          {categoryCode}
        </span>
      )}
      <span className="text-xs font-extrabold text-slate-900 leading-tight">
        {callNumber}
      </span>
      <span className="text-xs font-bold text-slate-800 leading-tight">
        {authorCutter}
      </span>
      {year && (
        <span className="text-[10px] text-slate-600 leading-none mt-1">
          {year}
        </span>
      )}
    </div>
  );
};

interface MemberLibraryCardProps {
  member: LibraryMember;
}

export const MemberLibraryCard: React.FC<MemberLibraryCardProps> = ({ member }) => {
  return (
    <div className="w-80 h-48 bg-linear-to-br from-emerald-800 via-emerald-900 to-slate-900 rounded-xl p-4 text-white shadow-lg relative overflow-hidden flex flex-col justify-between border border-emerald-600/40 select-none">
      {/* Decorative background watermarks */}
      <div className="absolute right-[-20px] bottom-[-20px] opacity-10 pointer-events-none">
        <Library className="w-48 h-48 text-white" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/30 border border-emerald-400/40 flex items-center justify-center">
            <School className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold tracking-wider uppercase text-emerald-200">
              The Great Garden School
            </div>
            <div className="text-[9px] text-emerald-300/80 -mt-0.5">
              Official Library Patron Pass
            </div>
          </div>
        </div>

        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 rounded-md">
          {member.memberType}
        </span>
      </div>

      {/* Member Details */}
      <div className="flex items-center gap-3 z-10 my-auto">
        <div className="w-12 h-12 rounded-lg bg-emerald-700/50 border border-emerald-500/50 flex items-center justify-center font-bold text-base text-white shrink-0">
          {member.fullName.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-bold text-sm text-white truncate tracking-wide">
            {member.fullName}
          </div>
          <div className="text-[11px] text-emerald-200/90 font-mono">
            ID: {member.memberNumber}
          </div>
          <div className="text-[10px] text-slate-300 truncate">
            {member.gradeOrDepartment || member.branchName}
          </div>
        </div>
      </div>

      {/* Footer & Barcode */}
      <div className="bg-white/95 rounded-lg p-1.5 flex items-center justify-between gap-2 z-10">
        <div className="h-7 flex-1">
          <BarcodeSvg code={member.cardBarcode} height={28} />
        </div>
        <div className="text-right shrink-0">
          <div className="font-mono text-[9px] font-bold text-slate-900 leading-tight">
            {member.cardBarcode}
          </div>
          <div className="text-[8px] text-slate-500 leading-none mt-0.5">
            Valid thru {new Date(member.validUntil).toLocaleDateString()}
          </div>
        </div>
      </div>
    </div>
  );
};
