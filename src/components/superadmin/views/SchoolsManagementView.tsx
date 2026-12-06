import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Edit2,
  Ban,
  Archive,
  CheckCircle2,
  RotateCcw,
  Eye,
  UserCheck,
  ShieldAlert,
  Globe,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Layers,
  Sparkles,
  School,
  ExternalLink,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Modal } from '../../ui/Modal';
import { ConfirmationDialog } from '../../ui/ConfirmationDialog';
import { schoolService } from '../../../services/saas/schoolService';
import { subscriptionService } from '../../../services/saas/subscriptionService';
import { impersonationService } from '../../../services/saas/impersonationService';
import { SchoolRecord, SchoolStatus, SubscriptionTier } from '../../../types/saas';
import { authService } from '../../../services/auth/authService';

interface SchoolsManagementViewProps {
  initialStatusFilter?: SchoolStatus | 'all' | 'add';
  onNavigateToCampuses?: (schoolId: string) => void;
  onImpersonationStarted?: () => void;
}

export const SchoolsManagementView: React.FC<SchoolsManagementViewProps> = ({
  initialStatusFilter = 'all',
  onNavigateToCampuses,
  onImpersonationStarted,
}) => {
  const [schools, setSchools] = useState<SchoolRecord[]>(schoolService.getAll());
  const [statusFilter, setStatusFilter] = useState<string>(
    initialStatusFilter === 'add' ? 'all' : initialStatusFilter
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSchool, setSelectedSchool] = useState<SchoolRecord | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(initialStatusFilter === 'add');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isImpersonateModalOpen, setIsImpersonateModalOpen] = useState(false);
  const [impersonationReason, setImpersonationReason] = useState('');

  // Status Change Dialog
  const [statusActionSchool, setStatusActionSchool] = useState<{
    school: SchoolRecord;
    action: 'activate' | 'suspend' | 'archive' | 'restore';
  } | null>(null);

  // Form states for Add / Edit
  const [formData, setFormData] = useState({
    name: '',
    legalName: '',
    code: '',
    contactPerson: '',
    email: '',
    phone: '',
    country: 'United States',
    city: '',
    address: '',
    timezone: 'America/New_York',
    currency: 'USD',
    academicYear: '2026-2027',
    subscriptionTier: 'standard' as SubscriptionTier,
    primaryColor: '#059669',
    accentColor: '#10b981',
    domain: '',
  });

  useEffect(() => {
    return schoolService.subscribe((updated) => setSchools(updated));
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      legalName: '',
      code: '',
      contactPerson: '',
      email: '',
      phone: '',
      country: 'United States',
      city: '',
      address: '',
      timezone: 'America/New_York',
      currency: 'USD',
      academicYear: '2026-2027',
      subscriptionTier: 'standard',
      primaryColor: '#059669',
      accentColor: '#10b981',
      domain: '',
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (school: SchoolRecord) => {
    setSelectedSchool(school);
    setFormData({
      name: school.name,
      legalName: school.legalName,
      code: school.code,
      contactPerson: school.contactPerson,
      email: school.email,
      phone: school.phone,
      country: school.country,
      city: school.city,
      address: school.address,
      timezone: school.timezone,
      currency: school.currency,
      academicYear: school.academicYear,
      subscriptionTier: school.subscriptionTier,
      primaryColor: school.branding.primaryColor,
      accentColor: school.branding.accentColor,
      domain: school.branding.domain || '',
    });
    setIsEditModalOpen(true);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const currentSession = authService.getSession();
    schoolService.create(formData, currentSession);
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSchool) return;
    const currentSession = authService.getSession();
    schoolService.update(
      selectedSchool.id,
      {
        name: formData.name,
        legalName: formData.legalName,
        contactPerson: formData.contactPerson,
        email: formData.email,
        phone: formData.phone,
        country: formData.country,
        city: formData.city,
        address: formData.address,
        timezone: formData.timezone,
        currency: formData.currency,
        academicYear: formData.academicYear,
        branding: {
          primaryColor: formData.primaryColor,
          accentColor: formData.accentColor,
          domain: formData.domain,
        },
      },
      currentSession
    );
    setIsEditModalOpen(false);
  };

  const handleConfirmStatusChange = () => {
    if (!statusActionSchool) return;
    const { school, action } = statusActionSchool;
    const currentSession = authService.getSession();

    const targetStatus: SchoolStatus =
      action === 'activate' || action === 'restore'
        ? 'active'
        : action === 'suspend'
        ? 'suspended'
        : 'archived';

    schoolService.setStatus(school.id, targetStatus, `Super Admin trigger: ${action}`, currentSession);
    setStatusActionSchool(null);
  };

  const handleStartImpersonation = async () => {
    if (!selectedSchool) return;
    if (!impersonationReason.trim()) {
      alert('Please state an audit reason for impersonating this school.');
      return;
    }

    const res = await impersonationService.startImpersonation(
      selectedSchool.id,
      impersonationReason,
      'school_admin'
    );

    if (res.success) {
      setIsImpersonateModalOpen(false);
      setImpersonationReason('');
      if (onImpersonationStarted) {
        onImpersonationStarted();
      }
    } else {
      alert(res.error || 'Failed to start impersonation');
    }
  };

  // Filtering
  const filteredSchools = schools.filter((s) => {
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchesSearch =
      searchTerm === '' ||
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.contactPerson.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.city.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            School Tenant Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage multi-tenant school onboarding, status lifecycle, subscription tiers, and administration
          </p>
        </div>
        <Button
          variant="primary"
          onClick={handleOpenAdd}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add School Tenant
        </Button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Status Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {[
                { id: 'all', label: 'All Schools' },
                { id: 'active', label: 'Active' },
                { id: 'trial', label: 'Trial' },
                { id: 'pending', label: 'Pending' },
                { id: 'suspended', label: 'Suspended' },
                { id: 'expired', label: 'Expired' },
                { id: 'archived', label: 'Archived' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-emerald-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-72">
              <Input
                placeholder="Search school, code, email, city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schools Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">School & Code</th>
                  <th className="py-3.5 px-4">Contact & Location</th>
                  <th className="py-3.5 px-4">Subscription Plan</th>
                  <th className="py-3.5 px-4 text-center">Campuses</th>
                  <th className="py-3.5 px-4 text-center">Enrollment</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchools.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No schools found matching current filter or search criteria.
                    </td>
                  </tr>
                ) : (
                  filteredSchools.map((school) => (
                    <tr key={school.id} className="hover:bg-slate-50 transition-colors">
                      {/* Name & Code */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            style={{ backgroundColor: `${school.branding.primaryColor}15`, color: school.branding.primaryColor }}
                            className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center font-bold text-xs shrink-0"
                          >
                            {school.code}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900">{school.name}</p>
                            <p className="text-[11px] text-slate-500">{school.legalName}</p>
                          </div>
                        </div>
                      </td>

                      {/* Contact & Location */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <p className="font-medium text-slate-800">{school.contactPerson}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{school.email}</p>
                        <p className="text-[11px] text-slate-500">{school.city}, {school.country}</p>
                      </td>

                      {/* Subscription */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <Badge
                            variant={
                              school.subscriptionTier === 'enterprise'
                                ? 'purple'
                                : school.subscriptionTier === 'premium'
                                ? 'blue'
                                : 'slate'
                            }
                            size="sm"
                          >
                            {school.subscriptionPlanName}
                          </Badge>
                          <p className="text-[10px] text-slate-500 font-mono">
                            Status: <strong className="uppercase">{school.subscriptionStatus}</strong>
                          </p>
                        </div>
                      </td>

                      {/* Campuses */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => onNavigateToCampuses && onNavigateToCampuses(school.id)}
                          className="font-bold text-slate-900 hover:text-emerald-600 underline cursor-pointer"
                        >
                          {school.campusCount}
                        </button>
                      </td>

                      {/* Enrollment */}
                      <td className="py-3.5 px-4 text-center font-bold text-slate-800">
                        {school.totalStudents.toLocaleString()}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <Badge
                          variant={
                            school.status === 'active'
                              ? 'emerald'
                              : school.status === 'trial'
                              ? 'blue'
                              : school.status === 'pending'
                              ? 'amber'
                              : 'rose'
                          }
                          size="sm"
                        >
                          {school.status.toUpperCase()}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* Impersonate */}
                          <button
                            onClick={() => {
                              setSelectedSchool(school);
                              setIsImpersonateModalOpen(true);
                            }}
                            title="Login / Impersonate as School Admin"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>

                          {/* Details */}
                          <button
                            onClick={() => {
                              setSelectedSchool(school);
                              setIsDetailsModalOpen(true);
                            }}
                            title="View School Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Edit */}
                          <button
                            onClick={() => handleOpenEdit(school)}
                            title="Edit School Details"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {/* Status Actions */}
                          {school.status === 'active' && (
                            <button
                              onClick={() => setStatusActionSchool({ school, action: 'suspend' })}
                              title="Suspend School"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}

                          {school.status === 'suspended' && (
                            <button
                              onClick={() => setStatusActionSchool({ school, action: 'activate' })}
                              title="Activate School"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                            </button>
                          )}

                          {school.status !== 'archived' && (
                            <button
                              onClick={() => setStatusActionSchool({ school, action: 'archive' })}
                              title="Archive School"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          )}

                          {school.status === 'archived' && (
                            <button
                              onClick={() => setStatusActionSchool({ school, action: 'restore' })}
                              title="Restore School"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add School Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Onboard New School Tenant"
        size="lg"
      >
        <form onSubmit={handleSaveAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="School Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. St. Jude International Academy"
            />
            <Input
              label="Legal Registered Name"
              value={formData.legalName}
              onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
              placeholder="e.g. St. Jude Education Foundation Inc."
            />
            <Input
              label="School Code (Short Prefix)"
              required
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              placeholder="e.g. SJA"
            />
            <Select
              label="Subscription Plan Tier"
              value={formData.subscriptionTier}
              onChange={(e) => setFormData({ ...formData, subscriptionTier: e.target.value as SubscriptionTier })}
              options={[
                { value: 'basic', label: 'Basic Education ($299/mo)' },
                { value: 'standard', label: 'Standard Academy ($599/mo)' },
                { value: 'premium', label: 'Premium Institution ($1,199/mo)' },
                { value: 'enterprise', label: 'Enterprise Global ($2,499/mo)' },
              ]}
            />
            <Input
              label="Contact Person Name"
              required
              value={formData.contactPerson}
              onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
              placeholder="Principal / Admin Director"
            />
            <Input
              label="Official Contact Email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="admin@school.edu"
            />
            <Input
              label="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+1 (555) 000-0000"
            />
            <Input
              label="City"
              required
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              placeholder="City"
            />
            <Input
              label="Country"
              required
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              placeholder="Country"
            />
            <Input
              label="Physical Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Street address"
            />
            <Select
              label="Currency"
              value={formData.currency}
              onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
              options={[
                { value: 'USD', label: 'USD ($)' },
                { value: 'GBP', label: 'GBP (£)' },
                { value: 'EUR', label: 'EUR (€)' },
                { value: 'CAD', label: 'CAD ($)' },
                { value: 'AUD', label: 'AUD ($)' },
              ]}
            />
            <Input
              label="Academic Year"
              value={formData.academicYear}
              onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
              placeholder="2026-2027"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Register & Provision School
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit School Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit ${selectedSchool?.name}`}
        size="lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="School Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <Input
              label="Legal Registered Name"
              value={formData.legalName}
              onChange={(e) => setFormData({ ...formData, legalName: e.target.value })}
            />
            <Input
              label="Contact Person"
              value={formData.contactPerson}
              onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
            />
            <Input
              label="Contact Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <Input
              label="City"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
            <Input
              label="Country"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
            />
            <Input
              label="Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsEditModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* School Details Modal */}
      <Modal
        isOpen={isDetailsModalOpen}
        onClose={() => setIsDetailsModalOpen(false)}
        title={selectedSchool?.name || 'School Details'}
        size="lg"
      >
        {selectedSchool && (
          <div className="space-y-5 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: selectedSchool.branding.primaryColor }}
                  className="w-12 h-12 rounded-2xl text-white flex items-center justify-center font-bold text-base shadow-sm"
                >
                  {selectedSchool.code}
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">{selectedSchool.name}</h3>
                  <p className="text-slate-500">{selectedSchool.legalName}</p>
                </div>
              </div>
              <Badge variant={selectedSchool.status === 'active' ? 'emerald' : 'slate'} size="md">
                {selectedSchool.status.toUpperCase()}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-[10px] uppercase font-bold">Plan Tier</p>
                <p className="text-sm font-bold text-slate-800 capitalize">{selectedSchool.subscriptionTier}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-[10px] uppercase font-bold">Campuses</p>
                <p className="text-sm font-bold text-slate-800">{selectedSchool.campusCount}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-[10px] uppercase font-bold">Students</p>
                <p className="text-sm font-bold text-slate-800">{selectedSchool.totalStudents}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <p className="text-slate-500 text-[10px] uppercase font-bold">Storage</p>
                <p className="text-sm font-bold text-slate-800">{selectedSchool.storageUsedGb} GB</p>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>{selectedSchool.email}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>{selectedSchool.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>{selectedSchool.address}, {selectedSchool.city}, {selectedSchool.country}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
              <Button variant="outline" onClick={() => setIsDetailsModalOpen(false)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  setIsDetailsModalOpen(false);
                  setIsImpersonateModalOpen(true);
                }}
                leftIcon={<UserCheck className="w-4 h-4" />}
              >
                Impersonate Admin
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Impersonation Security Confirmation Modal */}
      <Modal
        isOpen={isImpersonateModalOpen}
        onClose={() => setIsImpersonateModalOpen(false)}
        title="Secure School Admin Impersonation"
        size="md"
      >
        <div className="space-y-4 text-xs">
          <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" />
              <span>Immutable Audit Trail Protection</span>
            </div>
            <p className="leading-relaxed">
              You are about to log in as <strong>School Admin</strong> for{' '}
              <strong>{selectedSchool?.name}</strong>.
            </p>
            <ul className="list-disc pl-4 space-y-1 text-[11px] opacity-90">
              <li>This action is recorded in the platform immutable audit ledger.</li>
              <li>A persistent security banner will appear throughout your session.</li>
              <li>You can return to Super Admin Control Center at any moment.</li>
            </ul>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1">
              Audit Justification / Support Ticket ID <span className="text-rose-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={impersonationReason}
              onChange={(e) => setImpersonationReason(e.target.value)}
              placeholder="e.g. Diagnosing Term 1 fee schedule report as requested in support ticket #9042"
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" onClick={() => setIsImpersonateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleStartImpersonation}
              leftIcon={<UserCheck className="w-4 h-4" />}
            >
              Confirm & Start Session
            </Button>
          </div>
        </div>
      </Modal>

      {/* Status Change Confirmation */}
      <ConfirmationDialog
        isOpen={!!statusActionSchool}
        onClose={() => setStatusActionSchool(null)}
        onConfirm={handleConfirmStatusChange}
        title={`${statusActionSchool?.action.toUpperCase()} School Tenant`}
        message={`Are you sure you want to ${statusActionSchool?.action} the school "${statusActionSchool?.school.name}"? This will immediately affect all user access for this institution.`}
        confirmText={`Yes, ${statusActionSchool?.action}`}
        variant={statusActionSchool?.action === 'suspend' ? 'danger' : 'primary'}
      />
    </div>
  );
};
