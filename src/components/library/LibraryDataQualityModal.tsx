/**
 * The Great Garden School OS - Library Data Quality & Integrity Inspector (Phase 14A)
 * Surfaces catalog integrity defects, duplicate ISBN candidates, orphaned copies,
 * and expired memberships with real-time remediation options.
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  Info,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Search,
  Filter,
  Wrench,
} from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { LibraryDataQualityIssue } from '../../types/library';
import { libraryService } from '../../services/library/libraryService';

interface LibraryDataQualityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToBook?: (bookId: string) => void;
  onNavigateToCopy?: (copyId: string) => void;
  onNavigateToMember?: (memberId: string) => void;
}

export const LibraryDataQualityModal: React.FC<LibraryDataQualityModalProps> = ({
  isOpen,
  onClose,
  onNavigateToBook,
  onNavigateToCopy,
  onNavigateToMember,
}) => {
  const [issues, setIssues] = useState<LibraryDataQualityIssue[]>(libraryService.runDataQualityScan());
  const [filterSeverity, setFilterSeverity] = useState<'ALL' | 'CRITICAL' | 'WARNING' | 'INFO'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const refreshScan = () => {
    setIssues(libraryService.runDataQualityScan());
  };

  const filteredIssues = issues.filter((iss) => {
    if (filterSeverity !== 'ALL' && iss.severity !== filterSeverity) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        iss.entityLabel.toLowerCase().includes(q) ||
        iss.message.toLowerCase().includes(q) ||
        iss.issueCode.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const criticalCount = issues.filter((i) => i.severity === 'CRITICAL').length;
  const warningCount = issues.filter((i) => i.severity === 'WARNING').length;
  const infoCount = issues.filter((i) => i.severity === 'INFO').length;

  const handleResolveEntity = (issue: LibraryDataQualityIssue) => {
    onClose();
    if (issue.entityType === 'BOOK' && onNavigateToBook) {
      onNavigateToBook(issue.entityId);
    } else if (issue.entityType === 'COPY' && onNavigateToCopy) {
      onNavigateToCopy(issue.entityId);
    } else if (issue.entityType === 'MEMBER' && onNavigateToMember) {
      onNavigateToMember(issue.entityId);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Library Data Quality & Catalog Integrity Inspector"
      description="Automated audit engine verifying bibliographic completeness, barcode parity, and shelf location integrity."
      size="xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={refreshScan} className="gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              Re-scan Database
            </Button>
            <span className="text-xs text-slate-500">
              Scanned {issues.length} active notifications across all branches.
            </span>
          </div>
          <Button variant="primary" size="sm" onClick={onClose}>
            Close Inspector
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Severity Banner */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div
            onClick={() => setFilterSeverity('ALL')}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              filterSeverity === 'ALL'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-semibold uppercase tracking-wider opacity-80">All Issues</div>
            <div className="text-2xl font-bold mt-1">{issues.length}</div>
          </div>

          <div
            onClick={() => setFilterSeverity('CRITICAL')}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              filterSeverity === 'CRITICAL'
                ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <AlertOctagon className="w-3.5 h-3.5" />
              Critical
            </div>
            <div className="text-2xl font-bold mt-1">{criticalCount}</div>
          </div>

          <div
            onClick={() => setFilterSeverity('WARNING')}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              filterSeverity === 'WARNING'
                ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <AlertTriangle className="w-3.5 h-3.5" />
              Warnings
            </div>
            <div className="text-2xl font-bold mt-1">{warningCount}</div>
          </div>

          <div
            onClick={() => setFilterSeverity('INFO')}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              filterSeverity === 'INFO'
                ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                : 'bg-blue-50 text-blue-800 border-blue-200 hover:bg-blue-100'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <Info className="w-3.5 h-3.5" />
              Notices
            </div>
            <div className="text-2xl font-bold mt-1">{infoCount}</div>
          </div>
        </div>

        {/* Filter / Search Bar */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by book title, accession number, issue message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
          </div>
        </div>

        {/* Issues List */}
        <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[380px] overflow-y-auto">
          {filteredIssues.length === 0 ? (
            <div className="p-8 text-center bg-emerald-50/50 flex flex-col items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mb-2" />
              <p className="font-semibold text-slate-800 text-sm">No data quality issues found!</p>
              <p className="text-xs text-slate-500 mt-0.5">
                All records adhere to schema guidelines, shelf locations, and validation rules.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="p-3.5 hover:bg-slate-50/80 transition-colors flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {issue.severity === 'CRITICAL' ? (
                        <span className="p-1.5 bg-rose-100 text-rose-700 rounded-md inline-block">
                          <AlertOctagon className="w-4 h-4" />
                        </span>
                      ) : issue.severity === 'WARNING' ? (
                        <span className="p-1.5 bg-amber-100 text-amber-700 rounded-md inline-block">
                          <AlertTriangle className="w-4 h-4" />
                        </span>
                      ) : (
                        <span className="p-1.5 bg-blue-100 text-blue-700 rounded-md inline-block">
                          <Info className="w-4 h-4" />
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-800 text-xs">{issue.entityLabel}</span>
                        <Badge
                          variant={
                            issue.entityType === 'BOOK'
                              ? 'purple'
                              : issue.entityType === 'COPY'
                              ? 'emerald'
                              : 'blue'
                          }
                          size="xs"
                        >
                          {issue.entityType}
                        </Badge>
                        <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          {issue.issueCode}
                        </span>
                      </div>

                      <p className="text-xs text-slate-700">{issue.message}</p>

                      {issue.remediationHint && (
                        <p className="text-[11px] text-emerald-800 bg-emerald-50 px-2 py-1 rounded inline-flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-emerald-600" />
                          <span className="font-medium">Recommended Action:</span> {issue.remediationHint}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleResolveEntity(issue)}
                    className="shrink-0 gap-1 text-slate-700 hover:text-slate-900"
                  >
                    <span>Inspect</span>
                    <ExternalLink className="w-3 h-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
