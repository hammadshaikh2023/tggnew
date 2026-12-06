import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Search,
  Filter,
  Plus,
  Phone,
  Mail,
  Calendar,
  Clock,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  X,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { UserSession } from '../../../types/auth';
import {
  StudentServiceParentCommunication,
  StudentServiceCommChannel,
  StudentServiceCommType,
  AcknowledgementStatus,
} from '../../../types/studentServices';
import { studentServiceCommunicationService } from '../../../services/studentServices/studentServiceCommunicationService';
import { studentServiceCaseService } from '../../../services/studentServices/studentServiceCaseService';

interface StudentServicesCommunicationViewProps {
  session: UserSession | null;
  campusId?: string;
}

export const StudentServicesCommunicationView: React.FC<StudentServicesCommunicationViewProps> = ({
  session,
  campusId,
}) => {
  const [comms, setComms] = useState<StudentServiceParentCommunication[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [admissionNumber, setAdmissionNumber] = useState('');
  const [caseId, setCaseId] = useState('');
  const [caseNumber, setCaseNumber] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelationship, setGuardianRelationship] = useState('Parent / Mother');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [communicationType, setCommunicationType] = useState<StudentServiceCommType>('INCIDENT_NOTIFICATION');
  const [channel, setChannel] = useState<StudentServiceCommChannel>('PHONE_CALL');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [parentFeedback, setParentFeedback] = useState('');
  const [requiresAcknowledgement, setRequiresAcknowledgement] = useState(true);

  // Acknowledgment modal
  const [ackModalItem, setAckModalItem] = useState<StudentServiceParentCommunication | null>(null);
  const [ackStatus, setAckStatus] = useState<AcknowledgementStatus>('ACKNOWLEDGED');
  const [ackNotes, setAckNotes] = useState('');

  const loadData = () => {
    const list = studentServiceCommunicationService.getCommunications();
    setComms(list);
  };

  useEffect(() => {
    loadData();
    const unsub = studentServiceCommunicationService.subscribe(loadData);
    return unsub;
  }, []);

  const cases = studentServiceCaseService.getCases({
    organizationId: session?.organizationId || 'org_the_great_garden',
    campusId: campusId === 'all' ? undefined : campusId,
  });

  const handleSelectCase = (selectedCaseId: string) => {
    setCaseId(selectedCaseId);
    const found = cases.find((c) => c.id === selectedCaseId);
    if (found) {
      setCaseNumber(found.caseNumber);
      setStudentId(found.studentId);
      setStudentName(found.studentName);
      setAdmissionNumber(found.admissionNumber);
      setSubject(`Parent Advisory: Student Case #${found.caseNumber} - ${found.category}`);
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName || !guardianName || !summary) return;

    studentServiceCommunicationService.logCommunication(
      {
        caseId: caseId || undefined,
        caseNumber: caseNumber || undefined,
        studentId: studentId || `stu_${Date.now()}`,
        studentName,
        admissionNumber: admissionNumber || 'TGG-S-2027',
        guardianName,
        guardianRelationship,
        guardianPhone,
        guardianEmail,
        communicationType,
        channel,
        subject: subject || `${communicationType.replace(/_/g, ' ')} for ${studentName}`,
        summary,
        initiatedByUserId: session?.userId || 'usr_staff',
        initiatedByUserName: session?.fullName || 'Staff Member',
        initiatedByUserRole: session?.activeRole || 'discipline_coordinator',
        timestamp: new Date().toISOString(),
        requiresAcknowledgement,
        acknowledgementStatus: requiresAcknowledgement ? 'PENDING' : 'NOT_REQUIRED',
        parentFeedback: parentFeedback || undefined,
      },
      session
    );

    setIsModalOpen(false);
    resetForm();
  };

  const handleSaveAck = () => {
    if (!ackModalItem) return;
    studentServiceCommunicationService.recordAcknowledgement(
      ackModalItem.id,
      ackStatus,
      ackNotes,
      session
    );
    setAckModalItem(null);
    setAckNotes('');
  };

  const resetForm = () => {
    setStudentId('');
    setStudentName('');
    setAdmissionNumber('');
    setCaseId('');
    setCaseNumber('');
    setGuardianName('');
    setGuardianRelationship('Parent / Mother');
    setGuardianPhone('');
    setGuardianEmail('');
    setCommunicationType('INCIDENT_NOTIFICATION');
    setChannel('PHONE_CALL');
    setSubject('');
    setSummary('');
    setParentFeedback('');
    setRequiresAcknowledgement(true);
  };

  const filtered = comms.filter((c) => {
    if (selectedChannel !== 'ALL' && c.channel !== selectedChannel) return false;
    if (selectedType !== 'ALL' && c.communicationType !== selectedType) return false;
    if (selectedStatus !== 'ALL' && c.acknowledgementStatus !== selectedStatus) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.studentName.toLowerCase().includes(q) ||
        c.guardianName.toLowerCase().includes(q) ||
        (c.caseNumber && c.caseNumber.toLowerCase().includes(q)) ||
        c.summary.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingAcks = comms.filter((c) => c.acknowledgementStatus === 'PENDING').length;
  const conferencesCount = comms.filter((c) => c.communicationType === 'CONFERENCE_REQUEST' || c.channel === 'IN_PERSON_CONFERENCE').length;
  const warningsNoticesCount = comms.filter((c) => c.communicationType === 'FORMAL_WARNING_NOTICE').length;

  return (
    <div className="space-y-4">
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            Parent & Guardian Disciplinary & Welfare Communications
          </h3>
          <p className="text-xs text-slate-500">
            Immutable audit record of family notices, conference invites, formal warning deliveries, and parent acknowledgments
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl transition shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Log Parent Contact
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
            Total Family Contacts
          </span>
          <span className="text-xl font-black text-slate-900 font-mono">{comms.length}</span>
          <span className="text-[10px] text-slate-400 block mt-0.5">Recorded Across All Cases</span>
        </div>
        <div className="bg-amber-50/50 rounded-xl border border-amber-200 p-4">
          <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">
            Awaiting Family Acknowledgment
          </span>
          <span className="text-xl font-black text-amber-800 font-mono">{pendingAcks}</span>
          <span className="text-[10px] text-amber-600 block mt-0.5">Action Required</span>
        </div>
        <div className="bg-blue-50/50 rounded-xl border border-blue-200 p-4">
          <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block mb-1">
            Formal Warning Notices
          </span>
          <span className="text-xl font-black text-blue-800 font-mono">{warningsNoticesCount}</span>
          <span className="text-[10px] text-blue-600 block mt-0.5">Disciplinary Dispatches</span>
        </div>
        <div className="bg-purple-50/50 rounded-xl border border-purple-200 p-4">
          <span className="text-[10px] font-bold text-purple-700 uppercase tracking-wider block mb-1">
            Conferences Conducted
          </span>
          <span className="text-xl font-black text-purple-800 font-mono">{conferencesCount}</span>
          <span className="text-[10px] text-purple-600 block mt-0.5">In-Person & Virtual Dialogue</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student, guardian, case #, or keywords..."
            className="w-full text-xs pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-slate-900 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
          >
            <option value="ALL">All Contact Channels</option>
            <option value="PHONE_CALL">Phone Call</option>
            <option value="IN_PERSON_CONFERENCE">In-Person Conference</option>
            <option value="EMAIL">Email Dispatch</option>
            <option value="WRITTEN_NOTICE">Formal Written Notice</option>
            <option value="PORTAL_MESSAGE">Parent Portal</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
          >
            <option value="ALL">All Communication Types</option>
            <option value="INCIDENT_NOTIFICATION">Incident Notification</option>
            <option value="FORMAL_WARNING_NOTICE">Formal Warning Notice</option>
            <option value="CONFERENCE_REQUEST">Conference Request</option>
            <option value="SUPPORT_PLAN_CONSULTATION">Support Plan Consultation</option>
            <option value="PROGRESS_UPDATE">Progress Update</option>
            <option value="RESTORATIVE_OUTCOME">Restorative Outcome</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
          >
            <option value="ALL">All Acknowledgment States</option>
            <option value="PENDING">Pending Acknowledgment</option>
            <option value="ACKNOWLEDGED">Acknowledged by Family</option>
            <option value="NOT_REQUIRED">Not Required</option>
          </select>
        </div>
      </div>

      {/* Communications List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No parent communication logs found matching current criteria.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filtered.map((item) => (
              <div key={item.id} className="p-4 hover:bg-slate-50/50 transition">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">{item.studentName}</span>
                    <span className="font-mono text-slate-400 text-[11px]">({item.admissionNumber})</span>
                    {item.caseNumber && (
                      <span className="font-mono text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-md font-bold">
                        Case #{item.caseNumber}
                      </span>
                    )}
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                      {item.channel.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md">
                      {item.communicationType.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.acknowledgementStatus === 'ACKNOWLEDGED' ? (
                      <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Acknowledged
                      </span>
                    ) : item.acknowledgementStatus === 'PENDING' ? (
                      <button
                        onClick={() => {
                          setAckModalItem(item);
                          setAckStatus('ACKNOWLEDGED');
                          setAckNotes('');
                        }}
                        className="flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-200 transition cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Awaiting Parent Ack · Click to Record
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                        Ack Not Required
                      </span>
                    )}
                  </div>
                </div>

                <h4 className="font-semibold text-slate-800 mb-1">{item.subject}</h4>
                <p className="text-slate-600 mb-2 leading-relaxed">{item.summary}</p>

                {item.parentFeedback && (
                  <div className="mb-2 p-2.5 bg-blue-50/50 rounded-xl border border-blue-100 text-slate-700">
                    <span className="font-bold text-[11px] text-blue-900 block mb-0.5">Parent Feedback / Response:</span>
                    <p className="italic text-[11px]">{item.parentFeedback}</p>
                  </div>
                )}

                {item.acknowledgementNotes && (
                  <div className="mb-2 p-2 bg-emerald-50/50 rounded-lg border border-emerald-100 text-slate-700 text-[11px]">
                    <span className="font-bold text-emerald-900">Acknowledgment Note: </span>
                    {item.acknowledgementNotes} (at {item.acknowledgedAt ? new Date(item.acknowledgedAt).toLocaleDateString() : ''})
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100 gap-2">
                  <div className="flex flex-wrap items-center gap-4">
                    <span><strong>Guardian:</strong> {item.guardianName} ({item.guardianRelationship})</span>
                    {item.guardianPhone && <span><strong>Phone:</strong> {item.guardianPhone}</span>}
                    {item.guardianEmail && <span><strong>Email:</strong> {item.guardianEmail}</span>}
                  </div>
                  <div className="flex items-center gap-3">
                    <span>Logged by: {item.initiatedByUserName} ({item.initiatedByUserRole})</span>
                    <span>{new Date(item.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Log Contact Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Send className="w-5 h-5 text-emerald-600" />
                Log Parent / Guardian Contact
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Link to Active Student Case (Optional)
                </label>
                <select
                  value={caseId}
                  onChange={(e) => handleSelectCase(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="">-- No specific case (Direct Advisory) --</option>
                  {cases.map((c) => (
                    <option key={c.id} value={c.id}>
                      #{c.caseNumber} - {c.studentName} ({c.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Student Full Name *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Leo Vance"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Admission Number</label>
                  <input
                    type="text"
                    value={admissionNumber}
                    onChange={(e) => setAdmissionNumber(e.target.value)}
                    placeholder="e.g. TGG-S-2027-0104"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    placeholder="e.g. Marcus Vance"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Relationship</label>
                  <input
                    type="text"
                    value={guardianRelationship}
                    onChange={(e) => setGuardianRelationship(e.target.value)}
                    placeholder="Mother / Father / Guardian"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={guardianPhone}
                    onChange={(e) => setGuardianPhone(e.target.value)}
                    placeholder="+1 (555) 019-2831"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="guardian@example.com"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Communication Type</label>
                  <select
                    value={communicationType}
                    onChange={(e) => setCommunicationType(e.target.value as StudentServiceCommType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="INCIDENT_NOTIFICATION">Incident Notification</option>
                    <option value="FORMAL_WARNING_NOTICE">Formal Warning Notice</option>
                    <option value="CONFERENCE_REQUEST">Conference Request</option>
                    <option value="SUPPORT_PLAN_CONSULTATION">Support Plan Consultation</option>
                    <option value="PROGRESS_UPDATE">Progress Update</option>
                    <option value="RESTORATIVE_OUTCOME">Restorative Outcome</option>
                    <option value="ATTENDANCE_ADVISORY">Attendance Advisory</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as StudentServiceCommChannel)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="PHONE_CALL">Phone Call</option>
                    <option value="IN_PERSON_CONFERENCE">In-Person Conference</option>
                    <option value="EMAIL">Email Dispatch</option>
                    <option value="WRITTEN_NOTICE">Formal Written Notice</option>
                    <option value="PORTAL_MESSAGE">Parent Portal Notification</option>
                    <option value="SMS">SMS Advisory</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Subject / Header *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Disciplinary Conference Invitation regarding Leo Vance"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Communication Summary & Discussion *</label>
                <textarea
                  required
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Summarize the discussion, agreed action steps, and institutional expectations..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Guardian Feedback / Remarks</label>
                <textarea
                  rows={2}
                  value={parentFeedback}
                  onChange={(e) => setParentFeedback(e.target.value)}
                  placeholder="Parent observations, acknowledged challenges, or home support measures..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="requiresAck"
                  checked={requiresAcknowledgement}
                  onChange={(e) => setRequiresAcknowledgement(e.target.checked)}
                  className="rounded text-slate-900 focus:ring-0"
                />
                <label htmlFor="requiresAck" className="text-slate-700 font-medium">
                  Require formal family signature or acknowledgment
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-xl transition"
                >
                  Save Communication Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Acknowledgment Modal */}
      {ackModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Record Parent Acknowledgment
              </h3>
              <button
                onClick={() => setAckModalItem(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-2 text-slate-600">
              <p>
                <strong>Student:</strong> {ackModalItem.studentName} ({ackModalItem.admissionNumber})
              </p>
              <p>
                <strong>Guardian:</strong> {ackModalItem.guardianName} ({ackModalItem.guardianRelationship})
              </p>
              <p>
                <strong>Subject:</strong> {ackModalItem.subject}
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={ackStatus}
                  onChange={(e) => setAckStatus(e.target.value as AcknowledgementStatus)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="ACKNOWLEDGED">Acknowledged & Agreed</option>
                  <option value="DECLINED">Declined to Sign / Disputed</option>
                  <option value="NOT_REQUIRED">Waived by Administration</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Verification / Signoff Notes</label>
                <textarea
                  rows={3}
                  value={ackNotes}
                  onChange={(e) => setAckNotes(e.target.value)}
                  placeholder="e.g. Confirmed via parent email reply and signed physical slip on file..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAckModalItem(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveAck}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition"
                >
                  Confirm Acknowledgment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
