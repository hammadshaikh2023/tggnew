/**
 * The Great Garden School OS - Print Label & Card Modal (Phase 14A)
 * Generates print-ready Barcode Labels, Spine Labels, and Library ID Cards.
 */

import React, { useRef } from 'react';
import { Printer, X, Tag, BookMarked, CreditCard } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { LibraryCopy, LibraryMember } from '../../types/library';
import { BarcodeLabel, SpineLabel, MemberLibraryCard } from '../../utils/barcodeUtils';

interface PrintLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'BARCODE' | 'SPINE' | 'MEMBER_CARD' | 'BULK_BARCODES';
  copy?: LibraryCopy;
  copies?: LibraryCopy[];
  member?: LibraryMember;
  bookTitle?: string;
  authorCutter?: string;
  callNumber?: string;
  categoryName?: string;
}

export const PrintLabelModal: React.FC<PrintLabelModalProps> = ({
  isOpen,
  onClose,
  type,
  copy,
  copies,
  member,
  bookTitle,
  authorCutter,
  callNumber,
  categoryName,
}) => {
  const printContainerRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        type === 'BARCODE'
          ? 'Print Physical Barcode Label'
          : type === 'SPINE'
          ? 'Print Book Spine Label'
          : type === 'MEMBER_CARD'
          ? 'Print Member Library Card'
          : 'Print Barcode Sheet'
      }
      description="Standardized thermal / adhesive print layout adhering to library cataloging standards."
      size="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs text-slate-500">
            Tip: Select "Margins: None" and scale 100% in your browser print settings.
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button variant="primary" size="sm" onClick={handlePrint} className="gap-1.5">
              <Printer className="w-4 h-4" />
              Send to Printer
            </Button>
          </div>
        </div>
      }
    >
      <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center min-h-[260px] overflow-auto">
        <div ref={printContainerRef} className="print-area flex flex-col items-center gap-4">
          {type === 'BARCODE' && copy && (
            <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200">
              <BarcodeLabel
                barcode={copy.barcode}
                accessionNumber={copy.accessionNumber}
                bookTitle={copy.bookTitle}
                branchName={copy.branchName}
                callNumber={copy.locationCode || 'GEN-LIB'}
              />
            </div>
          )}

          {type === 'SPINE' && (
            <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex gap-4">
              <SpineLabel
                callNumber={callNumber || copy?.locationCode || '823.914'}
                authorCutter={authorCutter || 'ROW'}
                year={2023}
                categoryCode={categoryName?.slice(0, 3).toUpperCase() || 'LIT'}
                branchCode={copy?.branchName?.slice(0, 3).toUpperCase() || 'MC'}
              />
              <div className="text-xs text-slate-600 max-w-[200px] flex flex-col justify-center">
                <p className="font-semibold text-slate-800">Spine Label Dimensions:</p>
                <p>Width: 0.9 in (23mm)</p>
                <p>Height: 1.6 in (40mm)</p>
                <p className="mt-2 text-slate-500">Adheres vertically to lower book spine edge 1 inch from base.</p>
              </div>
            </div>
          )}

          {type === 'MEMBER_CARD' && member && (
            <div className="bg-white p-4 rounded-xl shadow-md border border-slate-200">
              <MemberLibraryCard member={member} />
            </div>
          )}

          {type === 'BULK_BARCODES' && copies && (
            <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-2">
              {copies.map((c) => (
                <div key={c.id} className="bg-white p-2 rounded shadow-xs border border-slate-200">
                  <BarcodeLabel
                    barcode={c.barcode}
                    accessionNumber={c.accessionNumber}
                    bookTitle={c.bookTitle}
                    branchName={c.branchName}
                    callNumber={c.locationCode || 'GEN-LIB'}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
