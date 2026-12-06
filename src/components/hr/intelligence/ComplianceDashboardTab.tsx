/**
 * The Great Garden School OS - Regulatory Compliance & Health Matrix Tab
 * Aggregates staff compliance checklists, safeguarding audits, and administrative overrides.
 */

import React, { useState, useEffect } from 'react';
import {
  EmployeeComplianceProfile,
  EmployeeComplianceItem,
  ComplianceMetrics,
} from '../../../types/hrIntelligence';
import { hrComplianceService } from '../../../services/hr/hrComplianceService';
import { hrAnalyticsService } from '../../../services/hr/hrAnalyticsService';
import { ComplianceOverrideModal } from './ComplianceOverrideModal';
import { useAuth } from '../../../context/AuthContext';
import {
  ShieldCheck,
  AlertTriangle,
  XCircle,
  FileCheck,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Info,
  ChevronRight,
  X,
  FileText,
  ShieldAlert,
} from 'lucide-react';

export const ComplianceDashboardTab: React.FC = () => {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<EmployeeComplianceProfile[]>([]);
  const [metrics, setMetrics] = useState<ComplianceMetrics | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'COMPLIANT' | 'ACTION_REQUIRED' | 'NON_COMPLIANT'>('ALL');
  const [filterDepartment, setFilterDepartment] = useState('ALL');

  // Selected Profile for Detailed Inspection Drawer
  const [selectedProfile, setSelectedProfile] = useState<EmployeeComplianceProfile | null>(null);

  // Override Modal
  const [overrideItem, setOverrideItem] = useState<EmployeeComplianceItem | null>(null);

  const loadData = () => {
    const list = hrComplianceService.evaluateAllCompliance();
    setProfiles(list);
    setMetrics(hrAnalyticsService.getComplianceMetrics());

    // Refresh selected profile if drawer is open
    if (selectedProfile) {
      const refreshed = hrComplianceService.evaluateEmployeeCompliance(selectedProfile.employeeId);
      setSelectedProfile(refreshed);
    }
  };

  useEffect(() => {
    loadData();
    const unsub = hrComplianceService.subscribe(loadData);
    return unsub;
  }, []);

  const departments = Array.from(new Set(profiles.map((p) => p.departmentName))).sort();

  const filteredProfiles = profiles.filter((p) => {
    if (filterStatus !== 'ALL' && p.overallStatus !== filterStatus) return false;
    if (filterDepartment !== 'ALL' && p.departmentName !== filterDepartment) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      return (
        p.employeeName.toLowerCase().includes(term) ||
        p.employeeCode.toLowerCase().includes(term) ||
        p.departmentName.toLowerCase().includes(term)
      );
    }
    return true;
  });

  const handleRevokeOverride = (reqId: string) => {
    if (!selectedProfile) return;
    hrComplianceService.revokeComplianceOverride(selectedProfile.employeeId, reqId, user);
    loadData();
  };

  return (
    <div id="compliance_dashboard_tab" className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Compliance Health</p>
            <p className="text-2xl font-bold text-stone-900 mt-1">{metrics?.complianceRatePercent ?? 0}%</p>
            <p className="text-xs text-stone-400 mt-0.5">Campus-wide rate</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Fully Compliant</p>
            <p className="text-2xl font-bold text-emerald-700 mt-1">{metrics?.fullyCompliantCount ?? 0}</p>
            <p className="text-xs text-stone-400 mt-0.5">All requirements met</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Action Required</p>
            <p className="text-2xl font-bold text-amber-700 mt-1">{metrics?.actionRequiredCount ?? 0}</p>
            <p className="text-xs text-stone-400 mt-0.5">Expiring credentials (&le;30d)</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-sm">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 uppercase tracking-wider">Non-Compliant</p>
            <p className="text-2xl font-bold text-rose-700 mt-1">{metrics?.nonCompliantCount ?? 0}</p>
            <p className="text-xs text-rose-600/80 mt-0.5">Missing or expired mandatory items</p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center font-bold text-sm">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-stone-400" />
            <input
              type="text"
              id="search_compliance"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search staff, code, or department..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            id="filter_compliance_status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Compliance Statuses</option>
            <option value="COMPLIANT">Compliant Only</option>
            <option value="ACTION_REQUIRED">Action Required (Expiring)</option>
            <option value="NON_COMPLIANT">Non-Compliant (Defects)</option>
          </select>

          <select
            id="filter_compliance_dept"
            value={filterDepartment}
            onChange={(e) => setFilterDepartment(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Staff Compliance Matrix Table */}
      <div className="bg-white rounded-xl border border-stone-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-stone-700">
            <thead className="bg-stone-50 border-b border-stone-200 text-stone-600 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Employee Name</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Compliance Health</th>
                <th className="px-4 py-3">Mandatory Satisfied</th>
                <th className="px-4 py-3">Expiring / Expired</th>
                <th className="px-4 py-3 text-right">Inspection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filteredProfiles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-stone-400">
                    No staff compliance records found matching filter.
                  </td>
                </tr>
              ) : (
                filteredProfiles.map((p) => {
                  let healthBadge = null;
                  if (p.overallStatus === 'COMPLIANT') {
                    healthBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Compliant
                      </span>
                    );
                  } else if (p.overallStatus === 'ACTION_REQUIRED') {
                    healthBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                        <Clock className="w-3.5 h-3.5" />
                        Action Required
                      </span>
                    );
                  } else {
                    healthBadge = (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                        <XCircle className="w-3.5 h-3.5" />
                        Non-Compliant
                      </span>
                    );
                  }

                  return (
                    <tr
                      key={p.employeeId}
                      className="hover:bg-stone-50 transition-colors cursor-pointer"
                      onClick={() => setSelectedProfile(p)}
                    >
                      <td className="px-4 py-3">
                        <div className="font-semibold text-stone-900">{p.employeeName}</div>
                        <div className="text-[11px] text-stone-500 font-mono">{p.employeeCode}</div>
                      </td>
                      <td className="px-4 py-3 text-stone-700">{p.departmentName}</td>
                      <td className="px-4 py-3">
                        <span className="text-[11px] px-2 py-0.5 bg-stone-100 text-stone-700 rounded-md font-medium">
                          {p.staffCategory}
                        </span>
                      </td>
                      <td className="px-4 py-3">{healthBadge}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-stone-800">
                            {p.compliantCount} / {p.items.length}
                          </span>
                          <div className="w-16 bg-stone-100 rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-emerald-600 h-1.5 rounded-full"
                              style={{
                                width: `${p.items.length > 0 ? (p.compliantCount / p.items.length) * 100 : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {p.expiredCount > 0 ? (
                          <span className="text-rose-700 font-bold">{p.expiredCount} Expired</span>
                        ) : p.expiringCount > 0 ? (
                          <span className="text-amber-700 font-medium">{p.expiringCount} Expiring</span>
                        ) : (
                          <span className="text-stone-400">All current</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProfile(p);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Checklist</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Checklist Drawer Modal */}
      {selectedProfile && (
        <div id="compliance_drawer_backdrop" className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-2xl h-full shadow-2xl flex flex-col border-l border-stone-200 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Compliance Audit Checklist
                </span>
                <h3 className="text-lg font-bold text-stone-900 mt-1">{selectedProfile.employeeName}</h3>
                <p className="text-xs text-stone-500">
                  {selectedProfile.departmentName} • {selectedProfile.employeeCode} • {selectedProfile.staffCategory}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="p-2 text-stone-400 hover:text-stone-600 rounded-lg hover:bg-stone-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body Items */}
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              {selectedProfile.items.map((item) => {
                let badge = null;
                if (item.status === 'COMPLETE') {
                  badge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Complete
                    </span>
                  );
                } else if (item.status === 'EXPIRING') {
                  badge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                      <Clock className="w-3.5 h-3.5" />
                      Expiring ({item.daysRemaining}d)
                    </span>
                  );
                } else if (item.status === 'EXPIRED') {
                  badge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-800 bg-rose-100 px-2.5 py-0.5 rounded-full">
                      <XCircle className="w-3.5 h-3.5" />
                      Expired
                    </span>
                  );
                } else if (item.status === 'OVERRIDDEN') {
                  badge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-full">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Administrative Override
                    </span>
                  );
                } else {
                  badge = (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-stone-600 bg-stone-100 px-2.5 py-0.5 rounded-full">
                      Incomplete
                    </span>
                  );
                }

                return (
                  <div
                    key={item.requirementId}
                    className="p-4 bg-stone-50 rounded-xl border border-stone-200 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-stone-900 text-sm">{item.requirementTitle}</h4>
                          {item.isMandatory ? (
                            <span className="text-[10px] text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-xs font-semibold">
                              Mandatory
                            </span>
                          ) : (
                            <span className="text-[10px] text-stone-500 bg-stone-200 px-1.5 py-0.5 rounded-xs">
                              Optional
                            </span>
                          )}
                        </div>
                        <p className="text-stone-500 text-[11px] mt-0.5">Category: {item.category}</p>
                      </div>
                      {badge}
                    </div>

                    {item.satisfiedByTitle ? (
                      <div className="bg-white p-2.5 rounded-lg border border-stone-200 text-stone-700 space-y-1">
                        <div className="font-medium text-stone-800">Linked: {item.satisfiedByTitle}</div>
                        {item.expiryDate && (
                          <div className="text-stone-500 text-[11px]">
                            Expiration Date: <strong className="text-stone-700">{item.expiryDate}</strong>
                          </div>
                        )}
                        {item.verificationStatus && (
                          <div className="text-emerald-700 text-[11px]">
                            Verification: {item.verificationStatus}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-stone-500 italic bg-white p-2 rounded-lg border border-stone-100">
                        No valid credential or verified document attached.
                      </div>
                    )}

                    {/* Override info if present */}
                    {item.overrideInfo && (
                      <div className="bg-purple-50 p-2.5 rounded-lg border border-purple-200 text-purple-900 space-y-1">
                        <div className="font-bold">Override Authorized by {item.overrideInfo.overriddenByName}</div>
                        <div>Reason: {item.overrideInfo.reason}</div>
                        <div>Waiver Valid Until: <strong>{item.overrideInfo.validUntil}</strong></div>
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => handleRevokeOverride(item.requirementId)}
                            className="text-rose-700 hover:text-rose-900 font-semibold underline text-[11px]"
                          >
                            Revoke Override
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Action buttons on checklist item */}
                    {item.status !== 'OVERRIDDEN' && (
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setOverrideItem(item)}
                          className="px-2.5 py-1 text-stone-700 hover:bg-stone-200 rounded-md font-medium transition-colors"
                        >
                          Apply Administrative Waiver
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 bg-stone-50 border-t border-stone-200 flex justify-between items-center text-xs">
              <span className="text-stone-500">
                Audited against institutional Safeguarding and Employment standards.
              </span>
              <button
                type="button"
                onClick={() => setSelectedProfile(null)}
                className="px-4 py-2 bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg font-semibold"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {overrideItem && selectedProfile && (
        <ComplianceOverrideModal
          isOpen={!!overrideItem}
          item={overrideItem}
          employeeId={selectedProfile.employeeId}
          employeeName={selectedProfile.employeeName}
          onClose={() => setOverrideItem(null)}
          onSuccess={() => loadData()}
        />
      )}
    </div>
  );
};
