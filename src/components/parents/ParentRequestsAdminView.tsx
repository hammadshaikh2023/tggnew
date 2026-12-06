import React, { useState } from 'react';
import {
  LifeBuoy,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MessageSquare,
  Filter,
  User,
  GraduationCap,
  Calendar,
  AlertCircle,
  Paperclip,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ParentRequest, ParentRequestStatus } from '../../types/parent';
import { parentService } from '../../services/parents/parentService';
import { UserSession } from '../../types/auth';

interface ParentRequestsAdminViewProps {
  session: UserSession | null;
}

export const ParentRequestsAdminView: React.FC<ParentRequestsAdminViewProps> = ({ session }) => {
  const [requests, setRequests] = useState<ParentRequest[]>(() =>
    parentService.getAllRequests(session)
  );
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedReq, setSelectedReq] = useState<ParentRequest | null>(null);
  const [responseText, setResponseText] = useState('');
  const [resolutionStatus, setResolutionStatus] = useState<ParentRequestStatus>('Approved');

  const reload = () => {
    setRequests(parentService.getAllRequests(session));
  };

  const filtered = requests.filter((r) => {
    const matchSearch =
      r.subject.toLowerCase().includes(search.toLowerCase()) ||
      r.parentName.toLowerCase().includes(search.toLowerCase()) ||
      r.studentName.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const handleOpenResolve = (req: ParentRequest) => {
    setSelectedReq(req);
    setResponseText(req.staffResponse || '');
    setResolutionStatus(req.status === 'Submitted' ? 'Approved' : req.status);
  };

  const handleSaveResolution = () => {
    if (!selectedReq) return;
    parentService.updateRequestStatus(
      selectedReq.id,
      resolutionStatus,
      responseText.trim() || 'Request processed and logged by administration.',
      session
    );
    setSelectedReq(null);
    reload();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy className="w-6 h-6 text-emerald-600" />
            Parent Requests & Inquiries Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review student leave applications, official certificate requests, contact updates, and guardian inquiries.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="blue" size="sm">
            {requests.filter((r) => r.status === 'Submitted' || r.status === 'In Progress').length} Active Tickets
          </Badge>
        </div>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 w-full">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by parent, student, or subject keywords..."
              className="w-full text-xs bg-transparent outline-none text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            {['all', 'Submitted', 'In Progress', 'Approved', 'Resolved', 'Rejected'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? 'All Requests' : st}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Requests List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">No requests match your current filters.</p>
          </div>
        ) : (
          filtered.map((req) => (
            <Card key={req.id} className="hover:border-emerald-300 transition-all">
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">
                        {req.category.replace('_', ' ')}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900">{req.subject}</h3>
                      <Badge
                        variant={
                          req.status === 'Approved' || req.status === 'Resolved'
                            ? 'emerald'
                            : req.status === 'In Progress'
                            ? 'blue'
                            : req.status === 'Rejected'
                            ? 'rose'
                            : 'amber'
                        }
                        size="xs"
                        dot
                      >
                        {req.status}
                      </Badge>
                      {req.priority === 'Urgent' && (
                        <Badge variant="rose" size="xs">
                          Urgent Priority
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        Parent: {req.parentName}
                      </span>
                      <span className="flex items-center gap-1 text-slate-600">
                        <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
                        Student: {req.studentName}
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(req.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenResolve(req)}
                    leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                  >
                    Action Request
                  </Button>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                  {req.description}
                </p>

                {req.attachments && req.attachments.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-[11px] font-semibold text-slate-500">Attachments:</span>
                    {req.attachments.map((att, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] bg-white border border-slate-200 px-2 py-0.5 rounded-md text-emerald-700 font-medium flex items-center gap-1"
                      >
                        <Paperclip className="w-3 h-3" />
                        {att.fileName}
                      </span>
                    ))}
                  </div>
                )}

                {req.staffResponse && (
                  <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                      <span>Staff Response ({req.staffAssigneeName || 'Admin'}):</span>
                      <span className="text-emerald-700 font-normal">
                        {req.responseDate ? new Date(req.responseDate).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-emerald-950">{req.staffResponse}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Resolve Request Modal */}
      {selectedReq && (
        <Modal
          isOpen={!!selectedReq}
          onClose={() => setSelectedReq(null)}
          title="Process Parent Request"
          description={`Update status and write official response to ${selectedReq.parentName}.`}
          size="md"
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setSelectedReq(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveResolution}>
                Submit Response
              </Button>
            </>
          }
        >
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Update Status</label>
              <select
                value={resolutionStatus}
                onChange={(e) => setResolutionStatus(e.target.value as ParentRequestStatus)}
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="In Progress">In Progress (Under Staff Review)</option>
                <option value="Waiting for Parent">Waiting for Parent Documents</option>
                <option value="Approved">Approved</option>
                <option value="Resolved">Resolved / Closed</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Official Staff Response / Action Notes
              </label>
              <textarea
                rows={4}
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Write message to appear in parent's portal request log..."
                className="w-full bg-white border border-slate-200 rounded-xl p-3 outline-none text-slate-800 focus:border-emerald-500"
              />
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
