import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Filter,
  ShieldCheck,
  Search,
  Check,
  X,
  FileText,
  Bus,
  User,
  Route,
} from 'lucide-react';
import { TransportConflict, ConflictSeverity } from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportConflictsTabProps {
  conflicts: TransportConflict[];
  onResolveConflict: (conflictId: string, notes: string) => void;
  onRefreshScan: () => void;
}

export const TransportConflictsTab: React.FC<TransportConflictsTabProps> = ({
  conflicts,
  onResolveConflict,
  onRefreshScan,
}) => {
  const [filterStatus, setFilterStatus] = useState<'UNRESOLVED' | 'RESOLVED' | 'ALL'>('UNRESOLVED');
  const [filterSeverity, setFilterSeverity] = useState<string>('ALL');
  const [resolvingConflict, setResolvingConflict] = useState<TransportConflict | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isScanning, setIsScanning] = useState(false);

  const handleScanClick = () => {
    setIsScanning(true);
    setTimeout(() => {
      onRefreshScan();
      setIsScanning(false);
    }, 600);
  };

  const handleOpenResolve = (conflict: TransportConflict) => {
    setResolvingConflict(conflict);
    setResolutionNotes(conflict.suggestedResolution || '');
  };

  const handleConfirmResolve = () => {
    if (!resolvingConflict) return;
    onResolveConflict(resolvingConflict.id, resolutionNotes.trim() || 'Verified and resolved.');
    setResolvingConflict(null);
    setResolutionNotes('');
  };

  const filteredConflicts = conflicts.filter((c) => {
    if (filterStatus === 'UNRESOLVED' && c.resolved) return false;
    if (filterStatus === 'RESOLVED' && !c.resolved) return false;
    if (filterSeverity !== 'ALL' && c.severity !== filterSeverity) return false;
    return true;
  });

  const getSeverityBadge = (sev: ConflictSeverity) => {
    switch (sev) {
      case 'ERROR':
        return <Badge variant="rose">Critical Block</Badge>;
      case 'WARNING':
        return <Badge variant="amber">Warning</Badge>;
      case 'INFO':
        return <Badge variant="blue">Advisory</Badge>;
    }
  };

  const getEntityIcon = (type: TransportConflict['entityType']) => {
    switch (type) {
      case 'vehicle':
        return <Bus className="w-4 h-4 text-blue-600" />;
      case 'driver':
        return <User className="w-4 h-4 text-purple-600" />;
      case 'route':
        return <Route className="w-4 h-4 text-emerald-600" />;
      default:
        return <FileText className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-medium">
            <button
              onClick={() => setFilterStatus('UNRESOLVED')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                filterStatus === 'UNRESOLVED'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Active Alerts ({conflicts.filter((c) => !c.resolved).length})
            </button>
            <button
              onClick={() => setFilterStatus('RESOLVED')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                filterStatus === 'RESOLVED'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Resolved ({conflicts.filter((c) => c.resolved).length})
            </button>
            <button
              onClick={() => setFilterStatus('ALL')}
              className={`px-3 py-1.5 rounded-md transition-colors cursor-pointer ${
                filterStatus === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All
            </button>
          </div>

          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value)}
            aria-label="Filter conflicts by severity"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Severities</option>
            <option value="ERROR">Critical Block Only</option>
            <option value="WARNING">Warnings Only</option>
            <option value="INFO">Advisories Only</option>
          </select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleScanClick}
          disabled={isScanning}
          className="h-9 gap-1.5"
        >
          <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
          Run Conflict Detection Scan
        </Button>
      </div>

      {/* Conflicts List */}
      <div className="space-y-3">
        {filteredConflicts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-800">
              No Operational Conflicts Detected
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              All active vehicle documents, driver licenses, and route schedule assignments pass safety validation standards.
            </p>
          </div>
        ) : (
          filteredConflicts.map((conflict) => (
            <Card
              key={conflict.id}
              className={`border transition-colors bg-white ${
                conflict.resolved
                  ? 'border-slate-200 opacity-75'
                  : conflict.severity === 'ERROR'
                  ? 'border-rose-300 bg-rose-50/20'
                  : 'border-amber-300 bg-amber-50/20'
              }`}
            >
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 flex-1">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        conflict.resolved
                          ? 'bg-slate-100 text-slate-500'
                          : conflict.severity === 'ERROR'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4" />
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getSeverityBadge(conflict.severity)}
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                          {conflict.type.replace(/_/g, ' ')}
                        </span>
                        {conflict.resolved && (
                          <Badge variant="emerald" size="sm">
                            Resolved
                          </Badge>
                        )}
                      </div>

                      <h3 className="text-sm font-bold text-slate-900">
                        {conflict.title}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {conflict.description}
                      </p>

                      {/* Entity badge & Suggestion */}
                      <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 text-slate-700 font-medium">
                          {getEntityIcon(conflict.entityType)}
                          <span className="capitalize">{conflict.entityType}:</span>
                          <span className="font-bold">{conflict.entityName}</span>
                        </div>

                        {conflict.suggestedResolution && (
                          <div className="text-slate-600 italic">
                            Recommendation: {conflict.suggestedResolution}
                          </div>
                        )}
                      </div>

                      {/* Resolution audit note */}
                      {conflict.resolved && conflict.resolutionNotes && (
                        <div className="mt-2 text-xs bg-emerald-50 text-emerald-800 p-2 rounded-lg border border-emerald-100">
                          <strong>Resolution Log:</strong> {conflict.resolutionNotes} (Resolved at{' '}
                          {conflict.resolvedAt?.split('T')[0]})
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  {!conflict.resolved && (
                    <Button
                      size="sm"
                      variant="primary"
                      className="text-xs h-8 shrink-0 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => handleOpenResolve(conflict)}
                    >
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Resolve Alert
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Resolution Modal */}
      {resolvingConflict && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Resolve Operational Alert
                </h3>
              </div>
              <button
                onClick={() => setResolvingConflict(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Record action taken to resolve{' '}
              <strong className="text-slate-900">{resolvingConflict.title}</strong>:
            </p>

            <textarea
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              placeholder="e.g. Verified renewed certificate or assigned substitute vehicle."
              className="w-full text-xs p-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setResolvingConflict(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleConfirmResolve}>
                Confirm Resolution
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
