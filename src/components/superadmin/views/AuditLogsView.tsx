import React, { useState } from 'react';
import { ShieldAlert, Search, Filter, Calendar, Eye, Download, ShieldCheck } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Modal } from '../../ui/Modal';
import { auditService } from '../../../services/audit/auditService';
import { AuditLogEntry } from '../../../types/audit';

export const AuditLogsView: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>(auditService.getLogs());
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null);

  const filteredLogs = logs.filter(
    (l) =>
      searchTerm === '' ||
      l.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.actorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.actorEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.changesSummary.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-emerald-600" />
            Append-Only Global Audit Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Immutable, write-only compliance ledger tracking all administrative actions, financial updates, and impersonations
          </p>
        </div>
        <div className="w-full sm:w-72">
          <Input
            placeholder="Search action, actor, summary..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={<Search className="w-4 h-4 text-slate-400" />}
          />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action Event</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Summary</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-emerald-800">
                      {log.action}
                    </td>
                    <td className="py-3 px-4 text-slate-800">
                      <p className="font-bold">{log.actorName}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{log.actorEmail}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      <span className="font-semibold">{log.entityType}:</span> {log.entityName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                      {log.changesSummary}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <Badge variant="emerald" size="sm">AUDITED</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={`Audit Event: ${selectedLog?.action}`}
        size="lg"
      >
        {selectedLog && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1 font-mono text-[11px]">
              <div><strong>Log ID:</strong> {selectedLog.id}</div>
              <div><strong>Actor:</strong> {selectedLog.actorName} ({selectedLog.actorEmail}) [{selectedLog.actorRole}]</div>
              <div><strong>IP Address:</strong> {selectedLog.ipAddress || '192.168.1.100'}</div>
              <div><strong>Timestamp:</strong> {selectedLog.timestamp}</div>
            </div>

            <div>
              <p className="font-semibold text-slate-800 mb-1">Audit Changes Summary</p>
              <p className="p-3 bg-emerald-50 text-emerald-900 rounded-xl border border-emerald-200">
                {selectedLog.changesSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="font-semibold text-slate-700 mb-1">Previous State</p>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-[10px] overflow-x-auto max-h-40">
                  {JSON.stringify(selectedLog.previousState, null, 2)}
                </pre>
              </div>
              <div>
                <p className="font-semibold text-slate-700 mb-1">New State</p>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-xl text-[10px] overflow-x-auto max-h-40">
                  {JSON.stringify(selectedLog.newState, null, 2)}
                </pre>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <Button variant="outline" onClick={() => setSelectedLog(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
