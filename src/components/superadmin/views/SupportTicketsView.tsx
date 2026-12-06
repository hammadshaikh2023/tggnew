import React, { useState } from 'react';
import { HelpCircle, MessageSquare, Send, CheckCircle2, User, Clock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Modal } from '../../ui/Modal';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { SaaSSupportTicket } from '../../../types/saas';

export const SupportTicketsView: React.FC = () => {
  const [tickets, setTickets] = useState<SaaSSupportTicket[]>(saasPlatformService.getSupportTickets());
  const [selectedTicket, setSelectedTicket] = useState<SaaSSupportTicket | null>(null);
  const [replyMessage, setReplyMessage] = useState('');

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyMessage.trim()) return;

    saasPlatformService.replySupportTicket(selectedTicket.id, replyMessage);
    setTickets([...saasPlatformService.getSupportTickets()]);
    setReplyMessage('');
    setSelectedTicket(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-emerald-600" />
            Support Helpdesk & Institution Inquiries
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Resolve incoming support requests, data migration help, and billing assistance from school principals
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tickets.map((t) => (
          <Card key={t.id} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      {t.ticketNumber}
                    </span>
                    <Badge variant={t.priority === 'critical' || t.priority === 'high' ? 'rose' : 'blue'} size="sm">
                      {t.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mt-1">{t.subject}</h3>
                  <p className="text-xs text-slate-500">{t.schoolName} • {t.contactName} ({t.contactEmail})</p>
                </div>
                <Badge variant={t.status === 'resolved' ? 'emerald' : 'amber'} size="sm">
                  {t.status.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-3 text-xs pt-0">
              <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                {t.description}
              </p>

              {t.replies.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <p className="font-bold text-[11px] text-slate-500 uppercase">Latest Response</p>
                  <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-950">
                    <p className="font-semibold text-[11px]">{t.replies[t.replies.length - 1].senderName}</p>
                    <p className="text-xs text-emerald-900 mt-0.5">{t.replies[t.replies.length - 1].message}</p>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  size="xs"
                  onClick={() => setSelectedTicket(t)}
                  leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
                >
                  Reply & Update Status
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Modal
        isOpen={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        title={`Reply to Ticket: ${selectedTicket?.ticketNumber}`}
        size="md"
      >
        <form onSubmit={handleSendReply} className="space-y-4 text-xs">
          <p className="font-bold text-slate-900">{selectedTicket?.subject}</p>
          <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
            {selectedTicket?.description}
          </p>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Super Admin Response</label>
            <textarea
              required
              rows={4}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder="Type resolution or message to school admin..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setSelectedTicket(null)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" leftIcon={<Send className="w-4 h-4" />}>
              Send Resolution
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
