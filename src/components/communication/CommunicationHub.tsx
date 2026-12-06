import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  FileCheck2,
  Siren,
  Clock,
  Sparkles,
  CheckCircle2,
  BarChart3,
  Settings,
  Plus,
  Building,
  Bell,
  Search,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { UserSession } from '../../types/auth';
import { SchoolAnnouncement, SchoolCircular, EmergencyAlert, CommunicationTemplate } from '../../types/communication';
import { announcementService } from '../../services/communication/announcementService';
import { circularService } from '../../services/communication/circularService';
import { emergencyAlertService } from '../../services/communication/emergencyAlertService';

// Tabs
import { AnnouncementsTab } from './tabs/AnnouncementsTab';
import { CircularsTab } from './tabs/CircularsTab';
import { EmergencyAlertsTab } from './tabs/EmergencyAlertsTab';
import { DirectMessagingTab } from './tabs/DirectMessagingTab';
import { ScheduledBroadcastsTab } from './tabs/ScheduledBroadcastsTab';
import { TemplatesTab } from './tabs/TemplatesTab';
import { AcknowledgementsTab } from './tabs/AcknowledgementsTab';
import { CommunicationAnalyticsTab } from './tabs/CommunicationAnalyticsTab';
import { CommunicationSettingsTab } from './tabs/CommunicationSettingsTab';

// Modals
import { CreateAnnouncementModal } from './modals/CreateAnnouncementModal';
import { CreateCircularModal } from './modals/CreateCircularModal';
import { EmergencyAlertModal } from './modals/EmergencyAlertModal';

export type CommunicationTabKey =
  | 'announcements'
  | 'circulars'
  | 'alerts'
  | 'messages'
  | 'scheduled'
  | 'templates'
  | 'acknowledgements'
  | 'analytics'
  | 'settings';

interface CommunicationHubProps {
  session: UserSession;
  initialTab?: string;
  onNavigate?: (path: string) => void;
}

export const CommunicationHub: React.FC<CommunicationHubProps> = ({
  session,
  initialTab = 'announcements',
  onNavigate,
}) => {
  // Normalize initialTab from url
  const normalizeTab = (t?: string): CommunicationTabKey => {
    if (!t) return 'announcements';
    if (t === 'inbox' || t === 'messages' || t === 'direct') return 'messages';
    if (t === 'circulars') return 'circulars';
    if (t === 'alerts' || t === 'broadcasts' || t === 'emergency') return 'alerts';
    if (t === 'scheduled') return 'scheduled';
    if (t === 'templates') return 'templates';
    if (t === 'acknowledgements') return 'acknowledgements';
    if (t === 'analytics') return 'analytics';
    if (t === 'settings') return 'settings';
    return 'announcements';
  };

  const [activeTab, setActiveTab] = useState<CommunicationTabKey>(normalizeTab(initialTab));
  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>([]);
  const [circulars, setCirculars] = useState<SchoolCircular[]>([]);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);

  // Modals state
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [isCircularModalOpen, setIsCircularModalOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);

  const loadData = () => {
    setAnnouncements(announcementService.getAnnouncements(session.organizationId));
    setCirculars(circularService.getCirculars(session.organizationId));
    setAlerts(emergencyAlertService.getAlerts(session.organizationId));
  };

  useEffect(() => {
    loadData();
  }, [session]);

  const activeEmergencies = alerts.filter((a) => a.status === 'DISPATCHED');
  const scheduledCount = announcements.filter((a) => a.status === 'SCHEDULED').length;

  const handleTabChange = (tab: CommunicationTabKey) => {
    setActiveTab(tab);
    if (onNavigate) {
      onNavigate(`/communications/${tab}`);
    }
  };

  const handleUseTemplate = (template: CommunicationTemplate) => {
    setActiveTab('announcements');
    setIsAnnouncementModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner if Active Emergency Siren is Broadcasting */}
      {activeEmergencies.length > 0 && (
        <div
          onClick={() => handleTabChange('alerts')}
          className="p-4 bg-red-600 text-white rounded-2xl shadow-lg border border-red-500 flex items-center justify-between cursor-pointer animate-pulse"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Siren className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-xs font-black tracking-wider uppercase bg-white text-red-700 px-2 py-0.5 rounded mr-2">
                ACTIVE EMERGENCY
              </span>
              <strong className="text-sm font-bold">{activeEmergencies[0].title}</strong>
              <p className="text-xs text-red-100 mt-0.5">{activeEmergencies[0].message}</p>
            </div>
          </div>
          <span className="text-xs underline font-semibold shrink-0 ml-4">
            View Emergency Center →
          </span>
        </div>
      )}

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                  School Communications & Engagement Hub
                </h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold uppercase">
                  Phase 19A
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Authoritative institutional notices, regulatory circulars, priority emergency broadcasts, and parent-teacher messaging
              </p>
            </div>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsAnnouncementModalOpen(true)}
            className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>New Announcement</span>
          </button>

          <button
            onClick={() => setIsCircularModalOpen(true)}
            className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-xs transition-colors"
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Issue Circular</span>
          </button>

          {(session.role === 'principal' || session.role === 'school_admin') && (
            <button
              onClick={() => setIsEmergencyModalOpen(true)}
              className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs transition-colors"
            >
              <Siren className="w-3.5 h-3.5" />
              <span>Emergency</span>
            </button>
          )}
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center space-x-1 border-b border-slate-200 overflow-x-auto pb-px">
        {([
          { id: 'announcements' as CommunicationTabKey, label: 'Announcements', icon: Send, count: announcements.length },
          { id: 'circulars' as CommunicationTabKey, label: 'Official Circulars', icon: FileCheck2, count: circulars.length },
          {
            id: 'alerts' as CommunicationTabKey,
            label: 'Emergency Alerts',
            icon: Siren,
            count: activeEmergencies.length > 0 ? activeEmergencies.length : undefined,
            alert: activeEmergencies.length > 0,
          },
          { id: 'messages' as CommunicationTabKey, label: 'Direct Messaging', icon: MessageSquare },
          {
            id: 'scheduled' as CommunicationTabKey,
            label: 'Scheduled Queue',
            icon: Clock,
            count: scheduledCount > 0 ? scheduledCount : undefined,
          },
          { id: 'templates' as CommunicationTabKey, label: 'Templates', icon: Sparkles },
          { id: 'acknowledgements' as CommunicationTabKey, label: 'Acknowledgements', icon: CheckCircle2 },
          { id: 'analytics' as CommunicationTabKey, label: 'Analytics', icon: BarChart3 },
          { id: 'settings' as CommunicationTabKey, label: 'Governance & Settings', icon: Settings },
        ] as Array<{
          id: CommunicationTabKey;
          label: string;
          icon: React.ComponentType<{ className?: string }>;
          count?: number;
          alert?: boolean;
        }>).map(({ id, label, icon: Icon, count, alert }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              onClick={() => handleTabChange(id as CommunicationTabKey)}
              className={`flex items-center space-x-2 px-4 py-3 text-xs font-semibold border-b-2 transition-all shrink-0 ${
                isActive
                  ? 'border-blue-600 text-blue-600 bg-blue-50/40'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  alert ? 'text-red-600 animate-bounce' : isActive ? 'text-blue-600' : 'text-slate-400'
                }`}
              />
              <span>{label}</span>
              {count !== undefined && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    alert
                      ? 'bg-red-600 text-white'
                      : isActive
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panes */}
      <div>
        {activeTab === 'announcements' && (
          <AnnouncementsTab
            session={session}
            announcements={announcements}
            onRefresh={loadData}
            onOpenCreate={() => setIsAnnouncementModalOpen(true)}
          />
        )}

        {activeTab === 'circulars' && (
          <CircularsTab
            session={session}
            circulars={circulars}
            onRefresh={loadData}
            onOpenCreate={() => setIsCircularModalOpen(true)}
          />
        )}

        {activeTab === 'alerts' && (
          <EmergencyAlertsTab
            session={session}
            alerts={alerts}
            onRefresh={loadData}
            onOpenCreate={() => setIsEmergencyModalOpen(true)}
          />
        )}

        {activeTab === 'messages' && <DirectMessagingTab session={session} />}

        {activeTab === 'scheduled' && (
          <ScheduledBroadcastsTab
            session={session}
            announcements={announcements}
            onRefresh={loadData}
          />
        )}

        {activeTab === 'templates' && (
          <TemplatesTab session={session} onUseTemplate={handleUseTemplate} />
        )}

        {activeTab === 'acknowledgements' && <AcknowledgementsTab session={session} />}

        {activeTab === 'analytics' && <CommunicationAnalyticsTab session={session} />}

        {activeTab === 'settings' && <CommunicationSettingsTab session={session} />}
      </div>

      {/* Creation Modals */}
      <CreateAnnouncementModal
        isOpen={isAnnouncementModalOpen}
        onClose={() => setIsAnnouncementModalOpen(false)}
        session={session}
        onCreated={() => {
          loadData();
          setActiveTab('announcements');
        }}
      />

      <CreateCircularModal
        isOpen={isCircularModalOpen}
        onClose={() => setIsCircularModalOpen(false)}
        session={session}
        onCreated={() => {
          loadData();
          setActiveTab('circulars');
        }}
      />

      <EmergencyAlertModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        session={session}
        onDispatched={() => {
          loadData();
          setActiveTab('alerts');
        }}
      />
    </div>
  );
};
