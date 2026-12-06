import React, { useState, useEffect } from 'react';
import {
  School,
  Plus,
  Search,
  Building2,
  MapPin,
  Phone,
  Mail,
  User,
  Users,
  CheckCircle2,
  Edit2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Badge } from '../../ui/Badge';
import { Input } from '../../ui/Input';
import { Select } from '../../ui/Select';
import { Modal } from '../../ui/Modal';
import { campusService } from '../../../services/saas/campusService';
import { schoolService } from '../../../services/saas/schoolService';
import { Campus } from '../../../types/tenant';
import { authService } from '../../../services/auth/authService';

interface CampusesManagementViewProps {
  filterSchoolId?: string;
}

export const CampusesManagementView: React.FC<CampusesManagementViewProps> = ({ filterSchoolId }) => {
  const [campuses, setCampuses] = useState<Campus[]>(campusService.getAll());
  const [schools, setSchools] = useState(schoolService.getAll());
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>(filterSchoolId || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCampus, setSelectedCampus] = useState<Campus | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    organizationId: schools[0]?.id || '',
    code: '',
    name: '',
    shortName: '',
    isMainCampus: false,
    address: '',
    city: '',
    state: '',
    country: 'United States',
    phone: '',
    email: '',
    principalName: '',
    capacity: 1000,
    currentEnrollment: 0,
  });

  useEffect(() => {
    return campusService.subscribe((c) => setCampuses(c));
  }, []);

  const handleOpenAdd = () => {
    setFormData({
      organizationId: selectedSchoolId !== 'all' ? selectedSchoolId : schools[0]?.id || '',
      code: '',
      name: '',
      shortName: '',
      isMainCampus: false,
      address: '',
      city: '',
      state: '',
      country: 'United States',
      phone: '',
      email: '',
      principalName: '',
      capacity: 1000,
      currentEnrollment: 0,
    });
    setIsAddModalOpen(true);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const currentSession = authService.getSession();
    campusService.create(formData, currentSession);
    setIsAddModalOpen(false);
  };

  const handleOpenEdit = (campus: Campus) => {
    setSelectedCampus(campus);
    setFormData({
      organizationId: campus.organizationId,
      code: campus.code,
      name: campus.name,
      shortName: campus.shortName,
      isMainCampus: campus.isMainCampus,
      address: campus.address,
      city: campus.city,
      state: campus.state,
      country: campus.country,
      phone: campus.phone,
      email: campus.email,
      principalName: campus.principalName,
      capacity: campus.capacity,
      currentEnrollment: campus.currentEnrollment,
    });
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampus) return;
    const currentSession = authService.getSession();
    campusService.update(
      selectedCampus.id,
      {
        name: formData.name,
        shortName: formData.shortName,
        isMainCampus: formData.isMainCampus,
        address: formData.address,
        city: formData.city,
        state: formData.state,
        country: formData.country,
        phone: formData.phone,
        email: formData.email,
        principalName: formData.principalName,
        capacity: Number(formData.capacity),
        currentEnrollment: Number(formData.currentEnrollment),
      },
      currentSession
    );
    setIsEditModalOpen(false);
  };

  const filteredCampuses = campuses.filter((c) => {
    const matchesSchool = selectedSchoolId === 'all' || c.organizationId === selectedSchoolId;
    const matchesSearch =
      searchTerm === '' ||
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.principalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.city.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSchool && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <School className="w-6 h-6 text-emerald-600" />
            Multi-Campus Infrastructure
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Manage physical campuses, student seat allocations, principal heads, and localized facilities
          </p>
        </div>
        <Button variant="primary" onClick={handleOpenAdd} leftIcon={<Plus className="w-4 h-4" />}>
          Register Campus
        </Button>
      </div>

      {/* Filter and Search */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* School Filter Dropdown */}
            <div className="w-full sm:w-72">
              <Select
                value={selectedSchoolId}
                onChange={(e) => setSelectedSchoolId(e.target.value)}
                options={[
                  { value: 'all', label: 'All Schools (Multi-Tenant)' },
                  ...schools.map((s) => ({ value: s.id, label: `${s.name} (${s.code})` })),
                ]}
              />
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-72">
              <Input
                placeholder="Search campus name, code, city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                leftIcon={<Search className="w-4 h-4 text-slate-400" />}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campuses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredCampuses.map((campus) => {
          const school = schools.find((s) => s.id === campus.organizationId);
          const utilization = campus.capacity > 0 ? Math.round((campus.currentEnrollment / campus.capacity) * 100) : 0;

          return (
            <Card key={campus.id} className="flex flex-col justify-between hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                      {school?.name || 'School'}
                    </span>
                    <h3 className="font-bold text-base text-slate-900 mt-1.5">{campus.name}</h3>
                    <p className="text-xs text-slate-500 font-mono">{campus.code}</p>
                  </div>
                  {campus.isMainCampus ? (
                    <Badge variant="emerald" size="sm">Main Campus</Badge>
                  ) : (
                    <Badge variant="slate" size="sm">Branch Campus</Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4 text-xs">
                {/* Principal and Contact */}
                <div className="space-y-2 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-semibold text-slate-800">{campus.principalName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{campus.address}, {campus.city}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span className="font-mono text-[11px]">{campus.email}</span>
                  </div>
                </div>

                {/* Capacity & Enrollment Progress */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Enrollment Capacity</span>
                    <span className="font-mono">{campus.currentEnrollment} / {campus.capacity} ({utilization}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(utilization, 100)}%` }}
                      className={`h-2 rounded-full transition-all ${
                        utilization > 90 ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <Button
                    variant="outline"
                    size="xs"
                    onClick={() => handleOpenEdit(campus)}
                    leftIcon={<Edit2 className="w-3 h-3" />}
                  >
                    Edit Campus
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Register Campus Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Register New Campus"
        size="lg"
      >
        <form onSubmit={handleSaveAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Parent School Organization"
              required
              value={formData.organizationId}
              onChange={(e) => setFormData({ ...formData, organizationId: e.target.value })}
              options={schools.map((s) => ({ value: s.id, label: s.name }))}
            />
            <Input
              label="Campus Code (e.g. TGG-NORTH)"
              required
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
            />
            <Input
              label="Campus Full Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. The Great Garden - North Campus"
            />
            <Input
              label="Short Display Name"
              required
              value={formData.shortName}
              onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
              placeholder="e.g. North Campus"
            />
            <Input
              label="Principal / Campus Head"
              required
              value={formData.principalName}
              onChange={(e) => setFormData({ ...formData, principalName: e.target.value })}
            />
            <Input
              label="Campus Email"
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Phone Number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            <Input
              label="Student Capacity"
              type="number"
              required
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
            />
            <Input
              label="Street Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
            <Input
              label="City"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
            />
          </div>

          <div className="flex items-center gap-2 pt-2">
            <input
              type="checkbox"
              id="isMainCampusCheck"
              checked={formData.isMainCampus}
              onChange={(e) => setFormData({ ...formData, isMainCampus: e.target.checked })}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="isMainCampusCheck" className="text-xs font-semibold text-slate-700">
              Designate as Primary / Main Campus for this School
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Register Campus
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Campus Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title={`Edit ${selectedCampus?.name}`}
        size="lg"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Campus Full Name"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <Input
              label="Short Display Name"
              value={formData.shortName}
              onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
            />
            <Input
              label="Principal / Headmaster"
              value={formData.principalName}
              onChange={(e) => setFormData({ ...formData, principalName: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
            <Input
              label="Capacity"
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
            />
            <Input
              label="Current Enrollment"
              type="number"
              value={formData.currentEnrollment}
              onChange={(e) => setFormData({ ...formData, currentEnrollment: Number(e.target.value) })}
            />
            <Input
              label="Address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
            <Input
              label="City"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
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
    </div>
  );
};
