import React, { useState } from 'react';
import {
  FileText,
  Search,
  Download,
  Filter,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { RoleBadge } from '../ui/RoleBadge';
import { StatusBadge } from '../ui/StatusBadge';
import { auditService } from '../../services/audit/auditService';
import { AuditLogEntry } from '../../types/audit';

export const AuditLogView: React.FC = () => {
  const [search, setSearch] = useState('');
  const [selectedEntity, setSelectedEntity] = useState<string>('All');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const logs = auditService.getLogs({ searchQuery: search });

  const filteredLogs = logs.filter(
    (l) => selectedEntity === 'All' || l.entityType === selectedEntity
  );

  const entities = ['All', 'Student', 'Attendance', 'FeePayment', 'SecurityPolicy', 'User'];

  const toggleExpand = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const handleExportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Timestamp,Action,Actor,Role,Entity,EntityID,Status,IP']
        .concat(
          filteredLogs.map(
            (l) =>
              `"${l.timestamp}","${l.action}","${l.actorName}","${l.actorRole}","${l.entityType}","${l.entityId}","${l.status}","${l.ipAddress}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `tgg_audit_trail_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Immutable Audit Trail & Compliance</h2>
            <Badge variant="purple" size="sm">Append-Only</Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Tamper-evident logs of administrative, academic, attendance, and financial events for The Great Garden.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleExportCSV}
          leftIcon={<Download className="w-4 h-4" />}
        >
          Export CSV Log
        </Button>
      </div>

      {/* Filter Bar */}
      <Card>
        <CardContent className="p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by actor, action, student ID..."
              className="w-full text-xs bg-transparent outline-hidden text-slate-800"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1">
            <span className="text-xs font-semibold text-slate-400 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> Entity:
            </span>
            {entities.map((ent) => (
              <button
                key={ent}
                onClick={() => setSelectedEntity(ent)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedEntity === ent
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ent}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Audit Log Table */}
      <Card>
        <CardHeader>
          <CardTitle>System Audit Ledger ({filteredLogs.length} Records)</CardTitle>
          <CardDescription>Click any row to inspect deep state diffs and device metadata</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-100">
            {filteredLogs.map((log: AuditLogEntry) => {
              const isExpanded = expandedLogId === log.id;
              return (
                <div key={log.id} className="transition-colors hover:bg-slate-50/60">
                  <div
                    onClick={() => toggleExpand(log.id)}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-xs text-slate-900">{log.actorName}</span>
                        <RoleBadge role={log.actorRole} size="sm" />
                        <Badge variant="slate" size="sm" className="font-mono text-[10px]">
                          {log.action}
                        </Badge>
                        <Badge variant="blue" size="sm">
                          {log.entityType}: {log.entityId}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600 font-medium">{log.changesSummary}</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <StatusBadge status={log.status} size="sm" />
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {new Date(log.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <button className="text-slate-400 hover:text-slate-600">
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Expanded JSON Diffs */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 bg-slate-950 text-emerald-400 text-xs font-mono rounded-b-xl border-t border-slate-800 space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <p className="text-slate-400 text-[10px] uppercase font-bold mb-1">Previous State</p>
                          <pre className="p-3 bg-slate-900 rounded-lg overflow-x-auto text-[11px]">
                            {JSON.stringify(log.previousState, null, 2) || 'null (Initial Creation)'}
                          </pre>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[10px] uppercase font-bold mb-1">New State</p>
                          <pre className="p-3 bg-slate-900 rounded-lg overflow-x-auto text-[11px]">
                            {JSON.stringify(log.newState, null, 2) || 'null'}
                          </pre>
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-400 flex flex-wrap gap-4 pt-1 border-t border-slate-800">
                        <span>IP Address: <code>{log.ipAddress}</code></span>
                        <span>User Agent: <code>{log.userAgent}</code></span>
                        <span>Device: <code>{log.deviceType}</code></span>
                        <span>Log ID: <code>{log.id}</code></span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
