/**
 * The Great Garden School OS - Library Members & Cards Management (Phase 14A)
 * Student, Teacher, Staff, and Admin member directories, automated card generation,
 * borrowing allowances, and barcode identity cards.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  Download,
  CreditCard,
  Printer,
  UserCheck,
  UserX,
  Users,
  AlertTriangle,
  GraduationCap,
  Briefcase,
  User,
  Shield,
  Calendar,
  CheckCircle,
  Clock,
  Layers,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  LibraryMember,
  LibraryBranch,
  LibraryMembershipRule,
  MemberType,
  MembershipStatus,
} from '../../types/library';
import { libraryService } from '../../services/library/libraryService';
import { PrintLabelModal } from './PrintLabelModal';
import { UserSession } from '../../types/auth';

interface LibraryMembersViewProps {
  session?: UserSession | null;
  selectedBranchId?: string;
}

export const LibraryMembersView: React.FC<LibraryMembersViewProps> = ({
  session,
  selectedBranchId,
}) => {
  const [members, setMembers] = useState<LibraryMember[]>(libraryService.getAllMembers());
  const [branches, setBranches] = useState<LibraryBranch[]>(libraryService.getAllBranches());
  const [rules, setRules] = useState<LibraryMembershipRule[]>(libraryService.getAllRules());

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [memberTypeFilter, setMemberTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [branchFilter, setBranchFilter] = useState<string>(selectedBranchId || 'ALL');

  // Print Card Modal State
  const [printCardMember, setPrintCardMember] = useState<LibraryMember | null>(null);

  // Enroll Single Member Modal
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [enrollType, setEnrollType] = useState<MemberType>('STUDENT');
  const [enrollBranchId, setEnrollBranchId] = useState<string>(branches[0]?.id || '');
  const [enrollFullName, setEnrollFullName] = useState('');
  const [enrollEmail, setEnrollEmail] = useState('');
  const [enrollPhone, setEnrollPhone] = useState('');
  const [enrollIdentifier, setEnrollIdentifier] = useState(''); // Admission No or Employee Code
  const [enrollMaxBooks, setEnrollMaxBooks] = useState<number>(3);
  const [enrollMaxDays, setEnrollMaxDays] = useState<number>(14);

  // Batch Enroll Modal
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [batchClassName, setBatchClassName] = useState('Grade 10 - Section A');
  const [batchBranchId, setBatchBranchId] = useState<string>(branches[0]?.id || '');
  const [batchStudentCount, setBatchStudentCount] = useState<number>(28);

  // Suspend / Status Modal
  const [suspensionMember, setSuspensionMember] = useState<LibraryMember | null>(null);
  const [suspensionReason, setSuspensionReason] = useState('');

  useEffect(() => {
    const refresh = () => {
      setMembers(libraryService.getAllMembers());
      setBranches(libraryService.getAllBranches());
      setRules(libraryService.getAllRules());
    };
    const unsub = libraryService.subscribe(refresh);
    return () => unsub();
  }, []);

  useEffect(() => {
    if (selectedBranchId) {
      setBranchFilter(selectedBranchId);
    }
  }, [selectedBranchId]);

  // Adjust default limits based on member type selection
  useEffect(() => {
    const rule = rules.find((r) => r.memberType === enrollType);
    if (rule) {
      setEnrollMaxBooks(rule.maxBooksAllowed);
      setEnrollMaxDays(rule.loanDurationDays);
    } else {
      if (enrollType === 'STUDENT') {
        setEnrollMaxBooks(3);
        setEnrollMaxDays(14);
      } else if (enrollType === 'TEACHER') {
        setEnrollMaxBooks(10);
        setEnrollMaxDays(30);
      } else {
        setEnrollMaxBooks(5);
        setEnrollMaxDays(21);
      }
    }
  }, [enrollType, rules]);

  // Filtered members list
  const filteredMembers = useMemo(() => {
    return members.filter((m) => {
      if (branchFilter !== 'ALL' && m.homeBranchId !== branchFilter) return false;
      if (memberTypeFilter !== 'ALL' && m.memberType !== memberTypeFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase().trim();
        const idMatch = m.memberNumber.toLowerCase().includes(q);
        const nameMatch = m.fullName.toLowerCase().includes(q);
        const emailMatch = m.email?.toLowerCase().includes(q);
        const admMatch = m.studentAdmissionNumber?.toLowerCase().includes(q);
        const empMatch = m.employeeCode?.toLowerCase().includes(q);
        const cardMatch = m.cardBarcode.toLowerCase().includes(q);

        return idMatch || nameMatch || emailMatch || admMatch || empMatch || cardMatch;
      }

      return true;
    });
  }, [members, branchFilter, memberTypeFilter, statusFilter, searchQuery]);

  const handleEnrollSingle = () => {
    if (!enrollFullName.trim() || !enrollBranchId) {
      alert('Please fill in Member Full Name and select Home Branch.');
      return;
    }

    const targetBranch = branches.find((b) => b.id === enrollBranchId) || branches[0];
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + (enrollType === 'STUDENT' ? 1 : 2));

    libraryService.registerMember(
      {
        organizationId: targetBranch?.organizationId || 'org_tgg_main',
        campusId: targetBranch?.campusId || 'campus_main',
        campusName: targetBranch?.campusName || 'Main Campus',
        branchId: targetBranch.id,
        branchName: targetBranch.name,
        memberType: enrollType,
        fullName: enrollFullName.trim(),
        email: enrollEmail.trim() || undefined,
        admissionNumberOrEmpCode: enrollIdentifier.trim() || undefined,
        gradeOrDepartment: enrollType === 'STUDENT' ? 'Standard Student' : 'Faculty / Staff',
        status: 'ACTIVE',
        validFrom: new Date().toISOString().split('T')[0],
        validUntil: expiry.toISOString().split('T')[0],
        expiryType: 'ACADEMIC_YEAR',
        maxLoansOverride: enrollMaxBooks,
      },
      session
    );

    setIsEnrollModalOpen(false);
    setEnrollFullName('');
    setEnrollEmail('');
    setEnrollPhone('');
    setEnrollIdentifier('');
  };

  const handleBatchEnroll = () => {
    if (!batchBranchId || !batchClassName.trim() || batchStudentCount < 1) {
      alert('Please provide valid class details and student count.');
      return;
    }

    const targetBranch = branches.find((b) => b.id === batchBranchId) || branches[0];
    const branchName = targetBranch?.name || 'Main Campus Library';
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 1);

    for (let i = 1; i <= batchStudentCount; i++) {
      const padNum = String(i).padStart(2, '0');
      const studentName = `Student ${batchClassName.replace(/[^0-9A-Za-z]/g, '')}-${padNum}`;
      const admNo = `ADM-2026-${padNum}${Math.floor(10 + Math.random() * 89)}`;

      libraryService.registerMember(
        {
          organizationId: targetBranch?.organizationId || 'org_tgg_main',
          campusId: targetBranch?.campusId || 'campus_main',
          campusName: targetBranch?.campusName || 'Main Campus',
          branchId: targetBranch.id,
          branchName: targetBranch.name,
          memberType: 'STUDENT',
          fullName: studentName,
          email: `${studentName.toLowerCase().replace(/\s+/g, '.')}@garden.edu`,
          admissionNumberOrEmpCode: admNo,
          gradeOrDepartment: batchClassName,
          status: 'ACTIVE',
          validFrom: new Date().toISOString().split('T')[0],
          validUntil: expiry.toISOString().split('T')[0],
          expiryType: 'ACADEMIC_YEAR',
          maxLoansOverride: 3,
        },
        session
      );
    }

    setIsBatchModalOpen(false);
    alert(`Enrolled ${batchStudentCount} students from ${batchClassName} into ${branchName}!`);
  };

  const handleToggleStatus = () => {
    if (!suspensionMember) return;

    if (suspensionMember.status === 'ACTIVE') {
      libraryService.updateMemberStatus(
        suspensionMember.id,
        'SUSPENDED',
        suspensionReason || 'Administrative membership hold',
        session
      );
    } else {
      libraryService.updateMemberStatus(
        suspensionMember.id,
        'ACTIVE',
        'Re-activated by school librarian',
        session
      );
    }

    setSuspensionMember(null);
    setSuspensionReason('');
  };

  const handleExportMembers = () => {
    const csvData = libraryService.exportMembersCsv();
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `TGG_Library_Members_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Search */}
        <div className="flex-1 min-w-[260px] relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Member ID, Name, Admission No, Emp Code, or Card Barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Home Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={memberTypeFilter}
            onChange={(e) => setMemberTypeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Member Types</option>
            <option value="STUDENT">Students</option>
            <option value="TEACHER">Teachers</option>
            <option value="STAFF">Administrative Staff</option>
            <option value="ADMIN">System Admins</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="EXPIRED">Expired</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <div className="border-l border-slate-200 h-6 mx-1" />

          <Button variant="outline" size="sm" onClick={handleExportMembers} className="gap-1.5">
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsBatchModalOpen(true)}
            className="gap-1.5"
          >
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <span>Batch Class Enrollment</span>
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsEnrollModalOpen(true)}
            className="gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll Member</span>
          </Button>
        </div>
      </div>

      {/* Count Indicator */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Displaying {filteredMembers.length} enrolled library patrons</span>
        <span className="font-medium text-emerald-700">
          Active memberships: {filteredMembers.filter((m) => m.status === 'ACTIVE').length}
        </span>
      </div>

      {/* Members Directory Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 uppercase font-semibold text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Member ID & Card Barcode</th>
                <th className="py-3 px-4">Full Name & Contact</th>
                <th className="py-3 px-4">Type & Affiliation</th>
                <th className="py-3 px-4">Home Branch</th>
                <th className="py-3 px-4">Borrowing Quota</th>
                <th className="py-3 px-4">Card Expiry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400">
                    No library members match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Member ID & Barcode */}
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded inline-block">
                        {m.memberNumber}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 mt-1">
                        BC: {m.cardBarcode}
                      </div>
                    </td>

                    {/* Name & Contact */}
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{m.fullName}</div>
                      <div className="text-[11px] text-slate-500">{m.email || 'No email recorded'}</div>
                    </td>

                    {/* Member Type & Affiliation */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        {m.memberType === 'STUDENT' ? (
                          <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                        ) : m.memberType === 'TEACHER' ? (
                          <Briefcase className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Shield className="w-3.5 h-3.5 text-indigo-600" />
                        )}
                        <span className="font-semibold text-slate-700">{m.memberType}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {m.studentAdmissionNumber
                          ? `Adm: ${m.studentAdmissionNumber}`
                          : m.employeeCode
                          ? `Emp: ${m.employeeCode}`
                          : 'General Member'}
                      </div>
                    </td>

                    {/* Home Branch */}
                    <td className="py-3 px-4 font-medium text-slate-700">
                      {m.homeBranchName}
                    </td>

                    {/* Borrowing Quota */}
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <span className="font-bold text-emerald-700">
                          {m.currentBooksIssued} / {m.maxBooksAllowed}
                        </span>
                        <span className="text-slate-500">books</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {m.loanDurationDays} days loan period
                      </span>
                    </td>

                    {/* Expiry */}
                    <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                      {m.cardExpiryDate}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          m.status === 'ACTIVE'
                            ? 'emerald'
                            : m.status === 'SUSPENDED'
                            ? 'amber'
                            : 'rose'
                        }
                        size="xs"
                      >
                        {m.status}
                      </Badge>
                      {m.suspensionReason && (
                        <div className="text-[10px] text-amber-800 italic mt-0.5 max-w-[140px] truncate" title={m.suspensionReason}>
                          {m.suspensionReason}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setPrintCardMember(m)}
                          className="h-7 px-2 gap-1 text-[11px]"
                          title="Print Membership Card"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Card</span>
                        </Button>

                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => setSuspensionMember(m)}
                          className={`h-7 px-2 text-[11px] ${
                            m.status === 'ACTIVE'
                              ? 'text-amber-700 hover:text-amber-900'
                              : 'text-emerald-700 hover:text-emerald-900'
                          }`}
                        >
                          {m.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Enroll Single Member Modal */}
      <Modal
        isOpen={isEnrollModalOpen}
        onClose={() => setIsEnrollModalOpen(false)}
        title="Enroll New Library Member"
        description="Issue official library registration and assign borrowing allowances."
        size="lg"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsEnrollModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleEnrollSingle}>
              Save & Register Member
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Member Role / Type *</label>
              <select
                value={enrollType}
                onChange={(e) => setEnrollType(e.target.value as MemberType)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="STUDENT">Student</option>
                <option value="TEACHER">Teacher</option>
                <option value="STAFF">Administrative Staff</option>
                <option value="ADMIN">System Administrator</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Home Campus Branch *</label>
              <select
                value={enrollBranchId}
                onChange={(e) => setEnrollBranchId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Full Name *"
              placeholder="e.g. Eleanor Vance"
              value={enrollFullName}
              onChange={(e) => setEnrollFullName(e.target.value)}
              required
            />

            <Input
              label={enrollType === 'STUDENT' ? 'Student Admission No' : 'Employee Code'}
              placeholder={enrollType === 'STUDENT' ? 'e.g. ADM-2026-042' : 'e.g. EMP-ENG-08'}
              value={enrollIdentifier}
              onChange={(e) => setEnrollIdentifier(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Email Address"
              type="email"
              placeholder="e.g. eleanor.v@garden.edu"
              value={enrollEmail}
              onChange={(e) => setEnrollEmail(e.target.value)}
            />

            <Input
              label="Phone Number"
              placeholder="e.g. +1 (555) 349-2091"
              value={enrollPhone}
              onChange={(e) => setEnrollPhone(e.target.value)}
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-800 uppercase tracking-wide text-[11px]">
              Borrowing Quotas & Privileges
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Max Books Allowed</label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={enrollMaxBooks}
                  onChange={(e) => setEnrollMaxBooks(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Loan Duration (Days)</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={enrollMaxDays}
                  onChange={(e) => setEnrollMaxDays(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>
      </Modal>

      {/* Batch Class Enrollment Modal */}
      <Modal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        title="Batch Student Class Enrollment"
        description="Enroll an entire class of students in one click with auto-generated member IDs and library barcodes."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setIsBatchModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleBatchEnroll}>
              Enroll Class Roster
            </Button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Select Class / Section *</label>
            <select
              value={batchClassName}
              onChange={(e) => setBatchClassName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="Grade 10 - Section A">Grade 10 - Section A (High School)</option>
              <option value="Grade 10 - Section B">Grade 10 - Section B (High School)</option>
              <option value="Grade 11 - Advanced STEM">Grade 11 - Advanced STEM</option>
              <option value="Grade 12 - IB Diploma">Grade 12 - IB Diploma</option>
              <option value="Grade 6 - Middle Scholars">Grade 6 - Middle Scholars</option>
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Assign Home Branch *</label>
            <select
              value={batchBranchId}
              onChange={(e) => setBatchBranchId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">Students to Register</label>
            <input
              type="number"
              min={1}
              max={60}
              value={batchStudentCount}
              onChange={(e) => setBatchStudentCount(Number(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </Modal>

      {/* Suspend / Reactivate Modal */}
      <Modal
        isOpen={!!suspensionMember}
        onClose={() => setSuspensionMember(null)}
        title={
          suspensionMember?.status === 'ACTIVE'
            ? `Suspend Member: ${suspensionMember?.fullName}`
            : `Re-activate Member: ${suspensionMember?.fullName}`
        }
        description={`Member ID: ${suspensionMember?.memberNumber}`}
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2 w-full">
            <Button variant="outline" size="sm" onClick={() => setSuspensionMember(null)}>
              Cancel
            </Button>
            <Button
              variant={suspensionMember?.status === 'ACTIVE' ? 'primary' : 'outline'}
              size="sm"
              onClick={handleToggleStatus}
            >
              {suspensionMember?.status === 'ACTIVE' ? 'Confirm Suspension' : 'Confirm Reactivation'}
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          {suspensionMember?.status === 'ACTIVE' ? (
            <div>
              <label className="block font-medium text-slate-700 mb-1">Reason for Suspension *</label>
              <textarea
                rows={3}
                placeholder="e.g. Multiple overdue books unreturned or academic hold..."
                value={suspensionReason}
                onChange={(e) => setSuspensionReason(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>
          ) : (
            <p className="text-slate-600">
              Are you sure you want to restore active borrowing privileges for{' '}
              <span className="font-semibold">{suspensionMember?.fullName}</span>?
            </p>
          )}
        </div>
      </Modal>

      {/* Print Membership Card Modal */}
      <PrintLabelModal
        isOpen={!!printCardMember}
        onClose={() => setPrintCardMember(null)}
        type="MEMBER_CARD"
        member={printCardMember || undefined}
      />
    </div>
  );
};
