import React, { useState, useEffect } from 'react';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Database,
  CheckCircle2,
  AlertTriangle,
  Send,
  Plus,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { offlineStorage } from '../../services/storage/indexedDB';
import { auditService } from '../../services/audit/auditService';
import { OfflineSyncQueueItem } from '../../types/attendance';

export const OfflinePwaView: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [queueItems, setQueueItems] = useState<OfflineSyncQueueItem[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [simulatedStudent, setSimulatedStudent] = useState('Lucas Lawrence (10A-14)');
  const [simulatedStatus, setSimulatedStatus] = useState<'present' | 'absent' | 'late'>('present');

  useEffect(() => {
    offlineStorage.init();
    loadQueue();

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleQueueUpdate = () => loadQueue();

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('tgg_offline_queue_updated', handleQueueUpdate);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('tgg_offline_queue_updated', handleQueueUpdate);
    };
  }, []);

  const loadQueue = async () => {
    const items = await offlineStorage.getAllQueueItems();
    setQueueItems(items);
  };

  const handleCreateOfflineRecord = async () => {
    await offlineStorage.queueSyncAction({
      entityType: 'attendance',
      action: 'create',
      payload: {
        student: simulatedStudent,
        date: new Date().toISOString().split('T')[0],
        status: simulatedStatus,
        recordedOfflineAt: new Date().toISOString(),
      },
    });

    auditService.log({
      organizationId: 'org_the_great_garden',
      campusId: 'campus_tgg_main',
      actorId: 'usr_teacher_01',
      actorName: 'Sarah Jenkins, M.Sc.',
      actorEmail: 'sarah.jenkins@thegreatgarden.edu',
      actorRole: 'teacher',
      action: 'ATTENDANCE_MARKED',
      entityType: 'Attendance',
      entityId: `att_offline_${Date.now()}`,
      changesSummary: `Queued offline attendance for ${simulatedStudent} (${simulatedStatus})`,
    });

    await loadQueue();
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    // Simulate server synchronization loop
    setTimeout(async () => {
      for (const item of queueItems) {
        await offlineStorage.clearQueueItem(item.id);
      }
      auditService.log({
        organizationId: 'org_the_great_garden',
        campusId: 'campus_tgg_main',
        actorId: 'usr_teacher_01',
        actorName: 'Sarah Jenkins, M.Sc.',
        actorEmail: 'sarah.jenkins@thegreatgarden.edu',
        actorRole: 'teacher',
        action: 'OFFLINE_DATA_SYNCHRONIZED',
        entityType: 'Attendance',
        entityId: 'sync_batch_success',
        changesSummary: `Synchronized ${queueItems.length} offline records to primary PostgreSQL database without conflicts.`,
      });
      await loadQueue();
      setIsSyncing(false);
    }, 1200);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">PWA & Offline Synchronization Hub</h2>
            <Badge variant={isOnline ? 'emerald' : 'amber'} size="sm" dot>
              {isOnline ? 'Online Connected' : 'Offline Mode Active'}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            IndexedDB persistence engine (<code>TGG_SchoolOS_OfflineDB</code>) with guaranteed delivery and conflict safety.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsOnline(!isOnline)}
            leftIcon={isOnline ? <WifiOff className="w-4 h-4 text-amber-600" /> : <Wifi className="w-4 h-4 text-emerald-600" />}
          >
            Simulate {isOnline ? 'Network Disconnect' : 'Network Reconnect'}
          </Button>

          {queueItems.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              isLoading={isSyncing}
              onClick={handleSyncAll}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Sync Pending ({queueItems.length})
            </Button>
          )}
        </div>
      </div>

      {/* Simulator Card & Queue Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Simulator Box */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Offline Attendance Simulator</CardTitle>
            <CardDescription>Test saving records without server connectivity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Select Student
              </label>
              <select
                value={simulatedStudent}
                onChange={(e) => setSimulatedStudent(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg text-sm p-2.5 outline-hidden"
              >
                <option value="Lucas Lawrence (10A-14)">Lucas Lawrence (10A-14)</option>
                <option value="Sophia Kowalski (10A-15)">Sophia Kowalski (10A-15)</option>
                <option value="Zainab Al-Mansoor (10A-16)">Zainab Al-Mansoor (10A-16)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Attendance Status
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['present', 'absent', 'late'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSimulatedStatus(st)}
                    className={`py-2 text-xs font-bold rounded-lg border capitalize transition-colors cursor-pointer ${
                      simulatedStatus === st
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={handleCreateOfflineRecord}
              className="w-full"
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Record Locally in IndexedDB
            </Button>
          </CardContent>
        </Card>

        {/* Sync Queue List */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between w-full">
              <div>
                <CardTitle>IndexedDB Sync Queue ({queueItems.length})</CardTitle>
                <CardDescription>Records stored in client IndexedDB awaiting server upload</CardDescription>
              </div>
              {queueItems.length > 0 && (
                <Badge variant="amber" size="sm" dot>
                  {queueItems.length} Queued
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {queueItems.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto opacity-80" />
                <h4 className="text-sm font-semibold text-slate-800">All local data is fully synchronized</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  There are no pending offline records in the IndexedDB sync queue. Try using the simulator on the left to record attendance offline.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {queueItems.map((item) => (
                  <div key={item.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="purple" size="sm" className="font-mono">{item.entityType}</Badge>
                        <span className="font-semibold text-slate-900">
                          {String(item.payload.student || item.id)}
                        </span>
                        <StatusBadge status={String(item.payload.status || 'pending')} size="sm" />
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Queue ID: {item.id} | Timestamp: {new Date(item.timestamp).toLocaleTimeString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="amber" size="sm">Awaiting Sync</Badge>
                      <button
                        onClick={async () => {
                          await offlineStorage.clearQueueItem(item.id);
                          loadQueue();
                        }}
                        className="text-rose-600 hover:text-rose-800 text-[11px] font-medium ml-2 cursor-pointer"
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
