import React, { useState, useEffect } from 'react';
import {
  Users,
  Search,
  Plus,
  Mail,
  Phone,
  GraduationCap,
  MapPin,
  CheckCircle2,
  Download,
  Filter,
  Eye,
  Edit2,
  ShieldCheck,
  LifeBuoy,
  FileCheck,
  MoreVertical,
  Trash2,
  RotateCcw,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { AddParentWizardModal } from '../parents/AddParentWizardModal';
import { ParentProfileView } from '../parents/ParentProfileView';
import { ParentRequestsAdminView } from '../parents/ParentRequestsAdminView';
import { ParentDocumentsAdminView } from '../parents/ParentDocumentsAdminView';
import { ParentExportModal } from '../parents/ParentExportModal';
import { ParentFiltersDrawer } from '../parents/ParentFiltersDrawer';
import { parentService } from '../../services/parents/parentService';
import {
  ParentProfile,
  ParentFilterParams,
  PaginatedParentResult,
  ParentCreatePayload,
  ParentAccountStatus,
} from '../../types/parent';
import { authService } from '../../services/auth/authService';

export const ParentsView: React.FC = () => {
  const session = authService.getSession();

  // Navigation sub-view
  const [activeSubView, setActiveSubView] = useState<'directory' | 'requests' | 'documents' | 'profile'>('directory');
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);

  // Filter state
  const [filters, setFilters] = useState<ParentFilterParams>({
    search: '',
    campusId: 'all',
    accountStatus: 'all',
    relationship: 'all',
    communicationPreference: 'all',
    page: 1,
    pageSize: 10,
    sortBy: 'fullName',
    sortDirection: 'asc',
  });

  // Query Result
  const [queryResult, setQueryResult] = useState<PaginatedParentResult>(() =>
    parentService.getParents(filters, session)
  );

  // Modals & Drawers
  const [isAddWizardOpen, setIsAddWizardOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isFiltersDrawerOpen, setIsFiltersDrawerOpen] = useState(false);

  // Selected parents for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const reload = () => {
    const res = parentService.getParents(filters, session);
    setQueryResult(res);
  };

  useEffect(() => {
    reload();
  }, [filters]);

  useEffect(() => {
    const unsub = parentService.subscribe(() => {
      reload();
    });
    return unsub;
  }, [filters]);

  const handleSearchChange = (val: string) => {
    setFilters((prev) => ({ ...prev, search: val, page: 1 }));
  };

  const handleStatusFilterChange = (status: ParentAccountStatus | 'all') => {
    setFilters((prev) => ({ ...prev, accountStatus: status, page: 1 }));
  };

  const handleCreateSuccess = (payload: ParentCreatePayload) => {
    const created = parentService.createParent(payload, session);
    setSelectedParentId(created.id);
    setActiveSubView('profile');
  };

  const handleSelectAll = () => {
    if (selectedIds.length === queryResult.data.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(queryResult.data.map((p) => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkStatusChange = (status: ParentAccountStatus) => {
    if (selectedIds.length === 0) return;
    parentService.bulkUpdateStatus(selectedIds, status, session);
    setSelectedIds([]);
    reload();
  };

  // If viewing 360° Profile Dossier
  if (activeSubView === 'profile' && selectedParentId) {
    return (
      <ParentProfileView
        parentId={selectedParentId}
        onBack={() => {
          setSelectedParentId(null);
          setActiveSubView('directory');
        }}
        session={session}
      />
    );
  }

  // If viewing Requests Center
  if (activeSubView === 'requests') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setActiveSubView('directory')}>
            ← Back to Parents Directory
          </Button>
        </div>
        <ParentRequestsAdminView session={session} />
      </div>
    );
  }

  // If viewing Documents Hub
  if (activeSubView === 'documents') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setActiveSubView('directory')}>
            ← Back to Parents Directory
          </Button>
        </div>
        <ParentDocumentsAdminView session={session} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight">
                Parents & Guardians Administration
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage multi-child guardian dossiers, relationship-level permissions, requests, and verified documents.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSubView('requests')}
            leftIcon={<LifeBuoy className="w-4 h-4 text-emerald-600" />}
          >
            Parent Requests Center
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setActiveSubView('documents')}
            leftIcon={<FileCheck className="w-4 h-4 text-blue-600" />}
          >
            Verified Documents
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExportOpen(true)}
            leftIcon={<Download className="w-4 h-4" />}
          >
            Export
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddWizardOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Register Guardian
          </Button>
        </div>
      </div>

      {/* Aggregate Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">Total Guardians</span>
            <Badge variant="slate" size="xs">
              All Campuses
            </Badge>
          </div>
          <p className="text-2xl font-black text-slate-900 mt-2">{queryResult.stats.totalParents}</p>
          <span className="text-[10px] text-emerald-600 font-bold mt-1 block">
            {queryResult.stats.totalActiveChildren} Linked Student Admissions
          </span>
        </Card>

        <Card className="p-4 border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">Active Portal Logins</span>
            <Badge variant="emerald" size="xs">
              Active
            </Badge>
          </div>
          <p className="text-2xl font-black text-emerald-600 mt-2">
            {queryResult.stats.activeParents}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">98% Portal Adoption</span>
        </Card>

        <Card className="p-4 border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">Pending Verification</span>
            <Badge variant="amber" size="xs">
              New
            </Badge>
          </div>
          <p className="text-2xl font-black text-amber-600 mt-2">
            {queryResult.stats.pendingParents}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">Awaiting ID / Admissions check</span>
        </Card>

        <Card className="p-4 border-slate-200/80">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-bold">Multi-Child Families</span>
            <Badge variant="blue" size="xs">
              Siblings
            </Badge>
          </div>
          <p className="text-2xl font-black text-blue-600 mt-2">
            {queryResult.stats.multiChildFamilies}
          </p>
          <span className="text-[10px] text-slate-400 mt-1 block">Cross-Grade Sibling Accounts</span>
        </Card>
      </div>

      {/* Search, Status Tabs & Filters */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Status Quick Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto">
            {[
              { id: 'all', label: 'All Guardians', count: queryResult.stats.totalParents },
              { id: 'Active', label: 'Active', count: queryResult.stats.activeParents },
              { id: 'Pending', label: 'Pending', count: queryResult.stats.pendingParents },
              { id: 'Inactive', label: 'Inactive', count: queryResult.stats.inactiveParents },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleStatusFilterChange(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  filters.accountStatus === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    filters.accountStatus === tab.id
                      ? 'bg-slate-800 text-slate-200'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search & Filter Buttons */}
          <div className="flex items-center gap-2 w-full lg:w-auto">
            <div className="flex-1 lg:w-80 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={filters.search || ''}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search guardian name, child name, email..."
                className="w-full text-xs bg-transparent outline-none text-slate-800"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFiltersDrawerOpen(true)}
              leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
            >
              Filters
            </Button>
          </div>
        </div>

        {/* Bulk Actions Banner */}
        {selectedIds.length > 0 && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs animate-in fade-in">
            <span className="font-bold text-emerald-900">
              {selectedIds.length} Guardian(s) Selected
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleBulkStatusChange('Active')}
                className="bg-white"
              >
                Set Active
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => handleBulkStatusChange('Inactive')}
                className="bg-white text-rose-600"
              >
                Set Inactive
              </Button>
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setSelectedIds([])}
              >
                Clear
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Guardians Table */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    checked={
                      queryResult.data.length > 0 &&
                      selectedIds.length === queryResult.data.length
                    }
                    onChange={handleSelectAll}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                </th>
                <th className="p-4">Guardian / Parent Profile</th>
                <th className="p-4">Contact Info</th>
                <th className="p-4">Linked Student(s)</th>
                <th className="p-4">Campus</th>
                <th className="p-4">Status</th>
                <th className="p-4">Last Active</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queryResult.data.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-slate-400">
                    No guardian records matched your criteria.
                  </td>
                </tr>
              ) : (
                queryResult.data.map((parent) => {
                  const isChecked = selectedIds.includes(parent.id);
                  return (
                    <tr
                      key={parent.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isChecked ? 'bg-emerald-50/30' : ''
                      }`}
                    >
                      <td className="p-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(parent.id)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                      </td>

                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 font-black flex items-center justify-center text-xs shrink-0">
                            {parent.avatarUrl ? (
                              <img
                                src={parent.avatarUrl}
                                alt={parent.fullName}
                                className="w-full h-full rounded-xl object-cover"
                              />
                            ) : (
                              `${parent.firstName[0]}${parent.lastName[0]}`
                            )}
                          </div>
                          <div>
                            <button
                              onClick={() => {
                                setSelectedParentId(parent.id);
                                setActiveSubView('profile');
                              }}
                              className="font-bold text-slate-900 hover:text-emerald-600 text-left transition-colors cursor-pointer"
                            >
                              {parent.fullName}
                            </button>
                            <span className="text-[10px] text-slate-400 block">
                              {parent.primaryRelationship} • {parent.occupation || 'Guardian'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-0.5 text-[11px] text-slate-600">
                          <p className="flex items-center gap-1">
                            <Mail className="w-3 h-3 text-slate-400" />
                            {parent.email}
                          </p>
                          <p className="flex items-center gap-1 text-slate-500">
                            <Phone className="w-3 h-3 text-slate-400" />
                            {parent.phone}
                          </p>
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="space-y-1">
                          {parent.relationships.map((rel, idx) => (
                            <div key={idx} className="flex items-center gap-1.5 text-[11px]">
                              <GraduationCap className="w-3 h-3 text-emerald-600 shrink-0" />
                              <span className="font-semibold text-slate-800">
                                {rel.student?.fullName || 'Student'}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                ({rel.student?.gradeLevel || 'Enrolled'})
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>

                      <td className="p-4">
                        <Badge variant="slate" size="xs">
                          {parent.campusName}
                        </Badge>
                      </td>

                      <td className="p-4">
                        <Badge
                          variant={
                            parent.status === 'Active'
                              ? 'emerald'
                              : parent.status === 'Pending'
                              ? 'amber'
                              : 'rose'
                          }
                          size="xs"
                          dot
                        >
                          {parent.status}
                        </Badge>
                      </td>

                      <td className="p-4 text-slate-400 text-[11px]">
                        {parent.lastLoginAt
                          ? new Date(parent.lastLoginAt).toLocaleDateString()
                          : 'Invited'}
                      </td>

                      <td className="p-4 text-right">
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            setSelectedParentId(parent.id);
                            setActiveSubView('profile');
                          }}
                          leftIcon={<Eye className="w-3.5 h-3.5 text-emerald-600" />}
                        >
                          360° Dossier
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {(queryResult.page - 1) * queryResult.pageSize + 1} to{' '}
            {Math.min(queryResult.page * queryResult.pageSize, queryResult.totalCount)} of{' '}
            {queryResult.totalCount} guardians
          </span>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              disabled={queryResult.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
              leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Previous
            </Button>
            <span className="font-bold text-slate-700">
              Page {queryResult.page} of {Math.max(1, queryResult.totalPages)}
            </span>
            <Button
              variant="outline"
              size="xs"
              disabled={queryResult.page >= queryResult.totalPages}
              onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
              rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Add Parent Wizard Modal */}
      <AddParentWizardModal
        isOpen={isAddWizardOpen}
        onClose={() => setIsAddWizardOpen(false)}
        onSuccess={handleCreateSuccess}
        session={session}
      />

      {/* Export Modal */}
      <ParentExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        parents={queryResult.data}
      />

      {/* Advanced Filter Drawer */}
      <ParentFiltersDrawer
        isOpen={isFiltersDrawerOpen}
        onClose={() => setIsFiltersDrawerOpen(false)}
        filters={filters}
        onChange={(upd) => setFilters((prev) => ({ ...prev, ...upd }))}
        onReset={() =>
          setFilters({
            search: '',
            campusId: 'all',
            accountStatus: 'all',
            relationship: 'all',
            communicationPreference: 'all',
            page: 1,
            pageSize: 10,
            sortBy: 'fullName',
            sortDirection: 'asc',
          })
        }
      />
    </div>
  );
};
