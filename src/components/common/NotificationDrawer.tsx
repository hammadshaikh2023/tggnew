import React from 'react';
import { Bell, X, Check, Calendar, AlertCircle, CreditCard } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Badge } from '../ui/Badge';

interface NotificationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const mockNotifications = [
    {
      id: 'notif_1',
      title: 'Term 1 Fee Invoices Dispatched',
      category: 'Finance',
      message: 'Automated invoice notifications dispatched to 420 Grade 10 & 11 parents via email and WhatsApp.',
      time: '10m ago',
      unread: true,
    },
    {
      id: 'notif_2',
      title: 'Biometric Attendance Sync Completed',
      category: 'Attendance',
      message: 'Morning staff biometric terminal data synchronized with 0 reconciliation errors.',
      time: '1h ago',
      unread: false,
    },
    {
      id: 'notif_3',
      title: 'Scheduled Science Fair Inspection',
      category: 'Academic',
      message: 'Junior Campus Science Lab safety audit scheduled for tomorrow at 10:00 AM.',
      time: '3h ago',
      unread: false,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-sm bg-white h-full shadow-2xl z-10 flex flex-col animate-in slide-in-from-right duration-200">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900">Notifications</h3>
            <Badge variant="emerald" size="sm">3 New</Badge>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2">
          {mockNotifications.map((n) => (
            <div key={n.id} className="p-3 hover:bg-slate-50 rounded-xl transition-colors space-y-1">
              <div className="flex items-center justify-between">
                <Badge variant="teal" size="sm">{n.category}</Badge>
                <span className="text-[10px] text-slate-400 font-mono">{n.time}</span>
              </div>
              <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
              <p className="text-[11px] text-slate-600 leading-relaxed">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
