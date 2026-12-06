import React, { useState } from 'react';
import {
  LifeBuoy,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Paperclip,
  Send,
  Calendar,
} from 'lucide-react';
import { StudentSummaryForParent, ParentRequest, ParentRequestCategory } from '../../../types/parent';
import { parentService } from '../../../services/parents/parentService';
import { UserSession } from '../../../types/auth';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';

interface ParentRequestsViewProps {
  child: StudentSummaryForParent;
  session: UserSession | null;
}

export const ParentRequestsView: React.FC<ParentRequestsViewProps> = ({
  child,
  session,
}) => {
  const parentId = session?.userId || 'usr_parent_01';
  const parentName = session?.fullName || 'Amanda Lawrence';

  const [requests, setRequests] = useState<ParentRequest[]>(() =>
    parentService.getRequestsForParent(parentId)
  );

  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [category, setCategory] = useState<ParentRequestCategory>('leave_request');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'Normal' | 'Urgent' | 'Emergency'>('Normal');

  const reload = () => {
    setRequests(parentService.getRequestsForParent(parentId));
  };

  const handleSubmitRequest = () => {
    if (!subject.trim() || !description.trim()) return;

    parentService.createRequest(
      {
        organizationId: session?.organizationId || 'org_the_great_garden',
        campusId: child.campusId,
        campusName: child.campusName,
        parentId,
        parentName,
        parentEmail: session?.email || 'amanda.lawrence@example.com',
        parentPhone: '+1 (555) 392-1084',
        studentId: child.id,
        studentName: child.fullName,
        category,
        subject: subject.trim(),
        description: description.trim(),
        priority,
        attachments: [],
        assignedDepartment: 'Academic & Student Welfare',
      },
      session
    );

    setIsSubmitOpen(false);
    setSubject('');
    setDescription('');
    reload();
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-emerald-600" />
            Guardian Requests & Applications Center
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit formal leave notes, certificate requests, teacher meeting bookings, and track administrative resolutions.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => setIsSubmitOpen(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          New Request Ticket
        </Button>
      </div>

      {/* Requests Timeline Cards */}
      <div className="space-y-4">
        {requests.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <LifeBuoy className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs text-slate-500 font-semibold">No requests submitted yet.</p>
          </div>
        ) : (
          requests.map((req) => (
            <Card key={req.id} className="hover:border-emerald-300 transition-all">
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                        {req.category.replace('_', ' ')}
                      </span>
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
                      <span className="text-xs text-slate-400">
                        Submitted: {new Date(req.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 mt-2">{req.subject}</h3>
                  </div>

                  <Badge variant="slate" size="xs">
                    Re: {req.studentName}
                  </Badge>
                </div>

                <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 leading-relaxed">
                  {req.description}
                </p>

                {/* Staff Response */}
                {req.staffResponse && (
                  <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-emerald-900">
                      <span>Staff Response ({req.staffAssigneeName || 'School Administration'}):</span>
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

      {/* New Request Modal */}
      <Modal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        title="Submit New Request Ticket"
        description="Formal application to school leadership & administration."
        size="md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsSubmitOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSubmitRequest}
              leftIcon={<Send className="w-3.5 h-3.5" />}
            >
              Submit Ticket
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Request Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ParentRequestCategory)}
              className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
            >
              <option value="leave_request">Student Absence / Medical Leave</option>
              <option value="certificate_request">Bonafide / Enrollment Certificate</option>
              <option value="meeting_request">Teacher 1-on-1 PTC Conference</option>
              <option value="fee_query">Tuition / Fee Schedule Query</option>
              <option value="address_change">Contact / Address Update</option>
              <option value="transport_change">Bus Route / Transport Change</option>
              <option value="general_inquiry">General Inquiry</option>
            </select>
          </div>

          <Input
            label="Subject"
            placeholder="e.g. 2-Day Absence Notice due to medical appointment"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />

          <div>
            <label className="block font-bold text-slate-700 mb-1">Detailed Description & Reason</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide complete dates, details, and context..."
              className="w-full bg-white border border-slate-200 rounded-xl p-3 outline-none text-slate-800 focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Priority</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Normal', 'Urgent', 'Emergency'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`p-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    priority === p
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-1 ring-emerald-400'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
