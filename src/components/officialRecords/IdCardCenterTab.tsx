import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  Plus,
  Printer,
  RefreshCw,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { StudentIdCard, IdCardStatus, IdCardType } from '../../types/studentOfficialRecords';
import { studentIdCardService } from '../../services/students/studentIdCardService';
import { studentService } from '../../services/students/studentService';
import { authService } from '../../services/auth/authService';
import { IdCardPrintModal } from './IdCardPrintModal';
import { Modal } from '../ui/Modal';
import { Select } from '../ui/Select';
import { Input } from '../ui/Input';

export const IdCardCenterTab: React.FC = () => {
  const [cards, setCards] = useState<StudentIdCard[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<IdCardStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<IdCardType | 'all'>('all');

  const [selectedForPrint, setSelectedForPrint] = useState<StudentIdCard | null>(null);
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // Single card issue state
  const allStudents = studentService.getAllStudents();
  const [targetStudentId, setTargetStudentId] = useState(allStudents[0]?.id || '');
  const [cardType, setCardType] = useState<IdCardType>('standard');

  // Bulk state
  const [bulkSection, setBulkSection] = useState('sec_10a');
  const [bulkResult, setBulkResult] = useState<string | null>(null);

  const reload = () => {
    const list = studentIdCardService.getIdCards({
      status: statusFilter,
      cardType: typeFilter,
      search: search.trim() || undefined,
    });
    setCards(list);
  };

  useEffect(() => {
    reload();
    const unsub = studentIdCardService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [search, statusFilter, typeFilter]);

  const handleIssueSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStudentId) return;

    const session = authService.getSession();
    const card = studentIdCardService.issueIdCard(
      {
        studentId: targetStudentId,
        cardType,
      },
      session
    );

    setIsIssueModalOpen(false);
    setSelectedForPrint(card);
    reload();
  };

  const handleBulkGenerate = () => {
    const session = authService.getSession();
    const result = studentIdCardService.bulkGenerateForSection(bulkSection, session);
    setBulkResult(`Successfully generated ${result.generatedCount} active student identification passes.`);
    setTimeout(() => {
      setIsBulkModalOpen(false);
      setBulkResult(null);
      reload();
    }, 1200);
  };

  const getStatusBadge = (status: IdCardStatus) => {
    switch (status) {
      case 'active':
        return <Badge variant="emerald" size="xs">ACTIVE</Badge>;
      case 'replaced':
        return <Badge variant="purple" size="xs">REPLACED</Badge>;
      case 'lost':
        return <Badge variant="rose" size="xs">LOST</Badge>;
      case 'damaged':
        return <Badge variant="rose" size="xs">DAMAGED</Badge>;
      case 'expired':
        return <Badge variant="slate" size="xs">EXPIRED</Badge>;
      default:
        return <Badge variant="slate" size="xs">{status.toUpperCase()}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Search, Filter & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by student, ID number (TGG-ID-...), or admission no..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-slate-900"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Card Statuses</option>
            <option value="active">Active Badges</option>
            <option value="replaced">Replaced</option>
            <option value="lost">Lost</option>
            <option value="damaged">Damaged</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 outline-none focus:border-slate-900"
          >
            <option value="all">All Card Types</option>
            <option value="standard">Standard Student ID</option>
            <option value="library">Library Pass</option>
            <option value="transport">Transport Transit Pass</option>
            <option value="temporary">Temporary Pass</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsBulkModalOpen(true)}
            leftIcon={<Users className="w-4 h-4" />}
          >
            Batch Generate Class
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsIssueModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Issue ID Badge
          </Button>
        </div>
      </div>

      {/* Cards Table */}
      <Card className="overflow-hidden">
        <CardHeader className="py-4 px-6 border-b border-slate-100 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold">Student Identification Registry & NFC Badges</CardTitle>
            <CardDescription className="text-xs">
              Showing {cards.length} smart RFID/NFC identity passes with emergency contacts, blood group, and barcode telemetry.
            </CardDescription>
          </div>
          <div className="text-xs text-slate-400 font-mono">
            {cards.filter((c) => c.status === 'active').length} Active Badges in Circulation
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                  <th className="py-3 px-4">Cardholder & Photo</th>
                  <th className="py-3 px-4">Card Reference</th>
                  <th className="py-3 px-4">Type & Grade</th>
                  <th className="py-3 px-4">Blood Group</th>
                  <th className="py-3 px-4">Emergency Contact</th>
                  <th className="py-3 px-4">Validity</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cards.length > 0 ? (
                  cards.map((card) => (
                    <tr key={card.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={card.photoUrl}
                            alt={card.studentName}
                            className="w-9 h-9 rounded-lg object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block">{card.studentName}</span>
                            <span className="text-[11px] text-slate-500 font-mono">
                              Adm: {card.admissionNumber} · Roll: {card.rollNumber}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                        {card.cardNumber}
                        {card.reprintCount > 0 && (
                          <span className="text-[10px] text-purple-700 block font-normal">
                            Reprint #{card.reprintCount}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 capitalize block">
                          {card.cardType} Pass
                        </span>
                        <span className="text-[11px] text-slate-500">{card.classSectionName}</span>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-rose-600">
                        {card.bloodGroup}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{card.emergencyContactName}</span>
                        <span className="text-[11px] text-slate-500 font-mono">{card.emergencyContactPhone}</span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                        <span>{card.issueDate}</span>
                        <span className="text-slate-400 block">to {card.expiryDate}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        {getStatusBadge(card.status)}
                        {card.replacementReason && (
                          <span className="text-[10px] text-slate-500 block italic">
                            ({card.replacementReason})
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedForPrint(card)}
                          className="p-1.5 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                          title="Preview Front / Back & Print"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-400">
                      No student identification cards found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Single Issue Modal */}
      <Modal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        title="Issue Smart Student ID Badge"
        description="Encodes biometric profile, emergency contacts, barcode, and RFID/NFC payload."
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsIssueModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleIssueSingle}
              leftIcon={<CreditCard className="w-4 h-4" />}
            >
              Issue & Activate Badge
            </Button>
          </div>
        }
      >
        <form onSubmit={handleIssueSingle} className="space-y-4 text-xs">
          <Select
            label="Target Student"
            value={targetStudentId}
            onChange={(e) => setTargetStudentId(e.target.value)}
            options={allStudents.map((s) => ({
              value: s.id,
              label: `${s.fullName} (${s.admissionNumber} · ${s.classSectionName})`,
            }))}
          />

          <Select
            label="ID Badge Type"
            value={cardType}
            onChange={(e) => setCardType(e.target.value as any)}
            options={[
              { value: 'standard', label: 'Standard Official Student Pass' },
              { value: 'library', label: 'Library Access Badge' },
              { value: 'transport', label: 'Transport Transit Bus Pass' },
              { value: 'temporary', label: 'Temporary Guest / Student Pass' },
            ]}
          />
        </form>
      </Modal>

      {/* Bulk Generate Modal */}
      <Modal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title="Batch Generate Class ID Cards"
        description="Generate and initialize identity cards for an entire grade or section in a single batch."
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <Button variant="outline" size="sm" onClick={() => setIsBulkModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleBulkGenerate}
              leftIcon={<Users className="w-4 h-4" />}
            >
              Execute Batch Generation
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <Select
            label="Target Section"
            value={bulkSection}
            onChange={(e) => setBulkSection(e.target.value)}
            options={[
              { value: 'sec_10a', label: 'Grade 10 - Section 10-A (Honors & STEM)' },
              { value: 'sec_10b', label: 'Grade 10 - Section 10-B (Humanities)' },
              { value: 'sec_09a', label: 'Grade 9 - Section 9-A' },
            ]}
          />

          {bulkResult && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-center font-bold">
              {bulkResult}
            </div>
          )}
        </div>
      </Modal>

      {/* Print Modal */}
      <IdCardPrintModal
        isOpen={!!selectedForPrint}
        onClose={() => setSelectedForPrint(null)}
        idCard={selectedForPrint}
        onCardUpdated={reload}
      />
    </div>
  );
};
