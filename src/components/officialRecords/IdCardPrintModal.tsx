import React, { useState } from 'react';
import { Printer, QrCode, ShieldCheck, RefreshCw, AlertTriangle } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { StudentIdCard } from '../../types/studentOfficialRecords';
import { studentIdCardService } from '../../services/students/studentIdCardService';
import { authService } from '../../services/auth/authService';

interface IdCardPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  idCard: StudentIdCard | null;
  onCardUpdated?: () => void;
}

export const IdCardPrintModal: React.FC<IdCardPrintModalProps> = ({
  isOpen,
  onClose,
  idCard,
  onCardUpdated,
}) => {
  const [activeSide, setActiveSide] = useState<'front' | 'back' | 'both'>('both');
  const [showReplaceForm, setShowReplaceForm] = useState(false);
  const [replaceReason, setReplaceReason] = useState<'lost' | 'damaged' | 'photo_update'>('lost');
  const [chargeFee, setChargeFee] = useState(true);

  if (!idCard) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExecuteReplacement = () => {
    const session = authService.getSession();
    studentIdCardService.replaceIdCard(
      {
        studentId: idCard.studentId,
        reason: replaceReason,
        chargeReplacementFee: chargeFee,
      },
      session
    );
    setShowReplaceForm(false);
    onCardUpdated?.();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Student ID Badge: ${idCard.studentName}`}
      description="Smart NFC/RFID-equipped institutional identity credential with front and back security features."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReplaceForm(!showReplaceForm)}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              {showReplaceForm ? 'Cancel Replacement' : 'Request Card Replacement'}
            </Button>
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
              Print ID Badges
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-6 text-xs">
        {/* Replacement Drawer */}
        {showReplaceForm && (
          <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3">
            <div className="flex items-center gap-2 font-bold text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Issue Replacement Badge</span>
            </div>
            <p className="text-[11px] text-amber-800">
              Issuing a replacement badge automatically invalidates Badge #{idCard.cardNumber}, updates reprint counters, and increments serial identifiers.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Reason for Replacement
                </label>
                <select
                  value={replaceReason}
                  onChange={(e) => setReplaceReason(e.target.value as any)}
                  className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs"
                >
                  <option value="lost">Lost / Misplaced Badge</option>
                  <option value="damaged">Damaged / Defective NFC Chip</option>
                  <option value="photo_update">Updated Official Portrait</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-6">
                <input
                  type="checkbox"
                  id="chargeFee"
                  checked={chargeFee}
                  onChange={(e) => setChargeFee(e.target.checked)}
                  className="rounded text-slate-900"
                />
                <label htmlFor="chargeFee" className="text-slate-800 font-medium">
                  Assess standard $15.00 re-issuance fee to student ledger
                </label>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteReplacement}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Confirm & Re-issue Badge
              </Button>
            </div>
          </div>
        )}

        {/* View Switcher */}
        <div className="flex justify-center gap-2">
          {(['both', 'front', 'back'] as const).map((side) => (
            <button
              key={side}
              onClick={() => setActiveSide(side)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                activeSide === side
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {side === 'both' ? 'Front & Back Preview' : `${side} Only`}
            </button>
          ))}
        </div>

        {/* Badges Container */}
        <div className="flex flex-wrap items-center justify-center gap-6 p-6 bg-slate-100 rounded-2xl border border-slate-200">
          {/* FRONT */}
          {(activeSide === 'front' || activeSide === 'both') && (
            <div className="w-72 bg-white rounded-2xl shadow-md overflow-hidden border border-slate-300 relative flex flex-col justify-between">
              {/* Header */}
              <div className="bg-gradient-to-r from-emerald-800 to-teal-900 p-3 text-center text-white">
                <h3 className="font-serif font-black text-xs tracking-wider uppercase">
                  THE GREAT GARDEN SCHOOL
                </h3>
                <p className="text-[9px] text-emerald-200 tracking-widest font-mono uppercase">
                  Official Student Identity Pass
                </p>
              </div>

              {/* Photo & Identity */}
              <div className="p-4 text-center space-y-2">
                <div className="relative inline-block">
                  <img
                    src={idCard.photoUrl}
                    alt={idCard.studentName}
                    className="w-20 h-20 rounded-xl mx-auto object-cover border-2 border-slate-200 shadow-xs"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-emerald-600 text-white text-[8px] font-bold px-1.5 py-0.5 rounded uppercase">
                    ACTIVE
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900">{idCard.studentName}</h4>
                  <p className="text-[11px] font-semibold text-emerald-700">{idCard.classSectionName}</p>
                </div>

                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1 text-[11px] text-left font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-500">ID Number:</span>
                    <strong className="text-slate-900">{idCard.cardNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Admission No:</span>
                    <strong className="text-slate-900">{idCard.admissionNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Roll No:</span>
                    <strong className="text-slate-900">{idCard.rollNumber}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Blood Group:</span>
                    <strong className="text-rose-600">{idCard.bloodGroup}</strong>
                  </div>
                </div>

                {/* Simulated Barcode */}
                <div className="pt-2 text-center">
                  <div className="h-7 bg-slate-900 flex items-center justify-around px-2 text-[8px] text-white tracking-widest font-mono select-none">
                    || | ||| | || ||| || |||| |
                  </div>
                  <span className="text-[9px] text-slate-400 font-mono tracking-wider">
                    {idCard.barcodeData}
                  </span>
                </div>
              </div>

              {/* Bottom NFC indicator */}
              <div className="bg-slate-50 px-3 py-1.5 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-mono">
                <span>NFC-ENABLED</span>
                <span>AY {idCard.academicYear}</span>
              </div>
            </div>
          )}

          {/* BACK */}
          {(activeSide === 'back' || activeSide === 'both') && (
            <div className="w-72 bg-white rounded-2xl shadow-md overflow-hidden border border-slate-300 relative flex flex-col justify-between p-4 space-y-3">
              {/* Back Header */}
              <div className="border-b border-slate-200 pb-2">
                <h4 className="font-bold text-xs text-slate-800">Cardholder Protocol & Terms</h4>
                <p className="text-[9px] text-slate-500 leading-tight">
                  This card remains property of The Great Garden School OS. Must be displayed on campus at all times.
                </p>
              </div>

              {/* Emergency Contacts */}
              <div className="space-y-1 text-[10px] text-slate-600">
                <span className="font-bold text-slate-800 uppercase block">Emergency Contact:</span>
                <p>{idCard.emergencyContactName}</p>
                <p className="font-mono text-slate-900">{idCard.emergencyContactPhone}</p>
              </div>

              {/* School Return Notice */}
              <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-[9px] text-slate-500 space-y-0.5">
                <span className="font-bold text-slate-700 block">Found Badges Return To:</span>
                <p>Campus Security Desk, Main Gate</p>
                <p>The Great Garden Academy, CA</p>
                <p>Phone: +1 (555) 392-1080</p>
              </div>

              {/* QR & Cryptographic Validity */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                <div className="w-12 h-12 bg-slate-900 text-white rounded-lg flex items-center justify-center p-1.5">
                  <QrCode className="w-8 h-8 text-emerald-400" />
                </div>
                <div className="text-right text-[9px] text-slate-400 font-mono">
                  <span>VALID UNTIL</span>
                  <p className="font-bold text-slate-700">{idCard.expiryDate}</p>
                  <span className="text-[8px] text-emerald-700 block">ENCRYPTED ID</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
