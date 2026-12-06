import React, { useState } from 'react';
import { FileText, Search, AlertTriangle, AlertCircle, Info, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';

export const SystemLogsView: React.FC = () => {
  const [logs, setLogs] = useState(saasPlatformService.getSystemLogs());
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const filteredLogs = logs.filter((l) => {
    const matchesLevel = filterLevel === 'all' || l.level === filterLevel;
    const matchesSearch =
      searchTerm === '' ||
      l.service.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.message.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-emerald-600" />
            Infrastructure System Logs
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Real-time operational event stream across auth, payment webhooks, and gateway services
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {['all', 'info', 'warn', 'error'].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilterLevel(lvl)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition-all cursor-pointer ${
                    filterLevel === lvl
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="w-full sm:w-72">
              <Input
                placeholder="Search log message, microservice..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100 font-mono text-xs">
            {filteredLogs.map((log) => (
              <div key={log.id} className="p-3.5 flex items-start gap-3 hover:bg-slate-50 transition-colors">
                <span className="text-slate-400 text-[11px] whitespace-nowrap pt-0.5">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <Badge
                  variant={
                    log.level === 'error'
                      ? 'rose'
                      : log.level === 'warn'
                      ? 'amber'
                      : 'emerald'
                  }
                  size="sm"
                  className="uppercase shrink-0"
                >
                  {log.level}
                </Badge>
                <span className="font-bold text-slate-700 shrink-0">[{log.service}]</span>
                <span className="text-slate-800 flex-1">{log.message}</span>
                {log.schoolName && (
                  <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded shrink-0">
                    {log.schoolName}
                  </span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
