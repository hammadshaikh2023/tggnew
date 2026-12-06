import React from 'react';
import { HardDrive, FileText, Database, Shield, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';

export const StorageManagementView: React.FC = () => {
  const usages = saasPlatformService.getStorageUsage();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <HardDrive className="w-6 h-6 text-emerald-600" />
            Cloud Storage & Vault Quotas
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Encrypted AWS S3 & Google Cloud Storage buckets, document repositories, and backup archives
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {usages.map((u) => {
          const usedGb = (u.usedBytes / (1024 * 1024 * 1024)).toFixed(1);
          const limitGb = (u.limitBytes / (1024 * 1024 * 1024)).toFixed(0);
          const pct = Math.round((u.usedBytes / u.limitBytes) * 100);

          return (
            <Card key={u.schoolId}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <Badge variant="purple" size="sm">S3 Encrypted Bucket</Badge>
                  <span className="font-mono text-xs font-bold text-slate-700">{pct}%</span>
                </div>
                <CardTitle className="text-base mt-2">{u.schoolName}</CardTitle>
                <CardDescription className="text-xs">{u.fileCount.toLocaleString()} total objects stored</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Quota Used</span>
                    <span className="font-mono">{usedGb} GB / {limitGb} GB</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-2 rounded-full ${pct > 80 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl space-y-1 text-[11px] border border-slate-200">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Documents & Assignments:</span>
                    <span className="font-bold text-slate-800">{u.breakdown.documents} GB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Student Photos & Media:</span>
                    <span className="font-bold text-slate-800">{u.breakdown.media} GB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Database Snapshots:</span>
                    <span className="font-bold text-slate-800">{u.breakdown.backups} GB</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
