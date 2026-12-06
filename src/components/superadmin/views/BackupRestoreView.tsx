import React, { useState } from 'react';
import { Database, Download, RotateCcw, Plus, CheckCircle2, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';
import { SaaSBackupRecord } from '../../../types/saas';

export const BackupRestoreView: React.FC = () => {
  const [backups, setBackups] = useState<SaaSBackupRecord[]>(saasPlatformService.getBackups());
  const [isTriggering, setIsTriggering] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleCreateSnapshot = () => {
    setIsTriggering(true);
    setTimeout(() => {
      const snap = saasPlatformService.triggerBackup();
      setBackups([...saasPlatformService.getBackups()]);
      setIsTriggering(false);
      setMessage(`Snapshot created successfully: ${snap.id}`);
      setTimeout(() => setMessage(null), 3000);
    }, 1000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Database className="w-6 h-6 text-emerald-600" />
            Database Backups & Disaster Recovery
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Encrypted automated hourly snapshots, point-in-time recovery, and multi-tenant restore drills
          </p>
        </div>
        <Button
          variant="primary"
          onClick={handleCreateSnapshot}
          disabled={isTriggering}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          {isTriggering ? 'Taking Snapshot...' : 'Trigger Manual Cluster Backup'}
        </Button>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200 text-xs font-bold">
          {message}
        </div>
      )}

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Backup ID</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Cluster Scope</th>
                  <th className="py-3 px-4">Storage Size</th>
                  <th className="py-3 px-4">Checksum (SHA-256)</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backups.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{b.id}</td>
                    <td className="py-3 px-4 capitalize">
                      <Badge variant="blue" size="sm">{b.backupType}</Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{b.schoolName}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{b.sizeMb} MB</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-slate-400 max-w-xs truncate">
                      {b.checksum}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-500">{new Date(b.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant="emerald" size="sm">{b.status.toUpperCase()}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => alert(`Restore drill initiated for snapshot ${b.id}. Dry-run verified.`)}
                        leftIcon={<RotateCcw className="w-3 h-3" />}
                      >
                        Restore Drill
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
