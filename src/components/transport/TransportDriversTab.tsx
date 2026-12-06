import React, { useState } from 'react';
import {
  User,
  Plus,
  Search,
  ShieldCheck,
  AlertTriangle,
  FileText,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Calendar,
  Phone,
  Edit2,
  Route,
} from 'lucide-react';
import {
  TransportDriverProfile,
  DriverEligibilityStatus,
} from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportDriversTabProps {
  drivers: TransportDriverProfile[];
  onOpenCreateDriver: () => void;
  onUpdateEligibility: (
    driverId: string,
    checklist: TransportDriverProfile['eligibilityChecklist']
  ) => void;
}

export const TransportDriversTab: React.FC<TransportDriversTabProps> = ({
  drivers,
  onOpenCreateDriver,
  onUpdateEligibility,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [eligibilityFilter, setEligibilityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [revealedLicenseIds, setRevealedLicenseIds] = useState<Record<string, boolean>>({});
  const [editingDriver, setEditingDriver] = useState<TransportDriverProfile | null>(null);
  const [tempChecklist, setTempChecklist] = useState<
    TransportDriverProfile['eligibilityChecklist']
  >({
    licenseValid: true,
    medicalFitnessValid: true,
    backgroundCheckCleared: true,
    defensiveDrivingCertified: true,
    schoolAuthorizationApproved: true,
  });

  const toggleRevealLicense = (driverId: string) => {
    setRevealedLicenseIds((prev) => ({
      ...prev,
      [driverId]: !prev[driverId],
    }));
  };

  const handleOpenEligibilityModal = (driver: TransportDriverProfile) => {
    setEditingDriver(driver);
    setTempChecklist({ ...driver.eligibilityChecklist });
  };

  const handleSaveEligibility = () => {
    if (!editingDriver) return;
    onUpdateEligibility(editingDriver.id, tempChecklist);
    setEditingDriver(null);
  };

  const filteredDrivers = drivers.filter((d) => {
    if (eligibilityFilter !== 'ALL' && d.eligibilityStatus !== eligibilityFilter) return false;
    if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = d.fullName.toLowerCase().includes(q);
      const matchCode = d.driverCode.toLowerCase().includes(q);
      const matchPhone = d.phone.includes(q);
      if (!matchName && !matchCode && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by driver name, driver code, or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            value={eligibilityFilter}
            onChange={(e) => setEligibilityFilter(e.target.value)}
            aria-label="Filter drivers by eligibility status"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Eligibility</option>
            <option value="ELIGIBLE">Fully Eligible</option>
            <option value="PROVISIONAL">Provisional</option>
            <option value="NOT_ELIGIBLE">Not Eligible</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter drivers by operational status"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_LEAVE">On Leave</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateDriver} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Enroll Driver Profile
        </Button>
      </div>

      {/* Drivers List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDrivers.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200">
            <User className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Drivers Found</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Link existing staff members or enroll verified commercial school bus drivers.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateDriver}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Enroll Driver
            </Button>
          </div>
        ) : (
          filteredDrivers.map((driver) => {
            const isRevealed = !!revealedLicenseIds[driver.id];
            const checklistCount = Object.values(driver.eligibilityChecklist).filter(Boolean).length;

            return (
              <Card
                key={driver.id}
                className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white flex flex-col justify-between"
              >
                <CardContent className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Header: Driver Code & Status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                          {driver.driverCode}
                        </span>
                        <Badge
                          variant={
                            driver.status === 'ACTIVE'
                              ? 'emerald'
                              : driver.status === 'ON_LEAVE'
                              ? 'amber'
                              : 'rose'
                          }
                        >
                          {driver.status.replace('_', ' ')}
                        </Badge>
                      </div>

                      <Badge
                        variant={
                          driver.eligibilityStatus === 'ELIGIBLE'
                            ? 'emerald'
                            : driver.eligibilityStatus === 'PROVISIONAL'
                            ? 'amber'
                            : 'rose'
                        }
                      >
                        {driver.eligibilityStatus}
                      </Badge>
                    </div>

                    {/* Profile Header */}
                    <div className="flex items-center gap-3">
                      {driver.avatarUrl ? (
                        <img
                          src={driver.avatarUrl}
                          alt={driver.fullName}
                          className="w-11 h-11 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
                          {driver.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{driver.fullName}</h3>
                        <p className="text-xs text-slate-500 capitalize">
                          {driver.licenseCategory.replace(/_/g, ' ')} • {driver.yearsExperience} yrs exp
                        </p>
                      </div>
                    </div>

                    {/* Masked License Card */}
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-slate-400 block text-[10px]">
                          Commercial License
                        </span>
                        <span className="font-mono font-bold text-slate-800">
                          {isRevealed
                            ? driver.licenseNumberEncrypted || driver.licenseNumberMasked
                            : driver.licenseNumberMasked}
                        </span>
                      </div>
                      <button
                        onClick={() => toggleRevealLicense(driver.id)}
                        className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                        title={isRevealed ? 'Hide License' : 'Show License'}
                      >
                        {isRevealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {/* Contact Phone & License Expiry */}
                    <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{driver.phone}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>Expires: {driver.licenseExpiryDate}</span>
                      </div>
                    </div>

                    {/* 5-Point Eligibility Progress */}
                    <div className="p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-emerald-900 flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" /> Safety Clearance
                        </span>
                        <span className="font-bold text-emerald-800">
                          {checklistCount}/5 Checked
                        </span>
                      </div>
                      <div className="w-full bg-emerald-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-emerald-600 h-full rounded-full transition-all"
                          style={{ width: `${(checklistCount / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {driver.documents.length} document(s)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8"
                      onClick={() => handleOpenEligibilityModal(driver)}
                    >
                      <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                      Verify Eligibility
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Eligibility Verification Modal */}
      {editingDriver && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Driver Safety & Eligibility Checklist
                </h3>
              </div>
              <button
                onClick={() => setEditingDriver(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Review and certify the 5 statutory driver verification standards for{' '}
              <strong className="text-slate-900">{editingDriver.fullName}</strong>:
            </p>

            <div className="space-y-2.5 text-xs">
              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempChecklist.licenseValid}
                  onChange={(e) =>
                    setTempChecklist((prev) => ({ ...prev, licenseValid: e.target.checked }))
                  }
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Valid Commercial Driver License (CDL)
                  </span>
                  <span className="text-[11px] text-slate-500">
                    License verified against state DMV records.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempChecklist.medicalFitnessValid}
                  onChange={(e) =>
                    setTempChecklist((prev) => ({
                      ...prev,
                      medicalFitnessValid: e.target.checked,
                    }))
                  }
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Annual DOT Medical Fitness Clearance
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Physical exam and vision certificate on file.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempChecklist.backgroundCheckCleared}
                  onChange={(e) =>
                    setTempChecklist((prev) => ({
                      ...prev,
                      backgroundCheckCleared: e.target.checked,
                    }))
                  }
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Criminal & Child Safety Background Check
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Clean criminal history and child registry check.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempChecklist.defensiveDrivingCertified}
                  onChange={(e) =>
                    setTempChecklist((prev) => ({
                      ...prev,
                      defensiveDrivingCertified: e.target.checked,
                    }))
                  }
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Defensive Driving & Student Transit Course
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Certified within the last 24 months.
                  </span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tempChecklist.schoolAuthorizationApproved}
                  onChange={(e) =>
                    setTempChecklist((prev) => ({
                      ...prev,
                      schoolAuthorizationApproved: e.target.checked,
                    }))
                  }
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <div>
                  <span className="font-bold text-slate-900 block">
                    Institutional Transport Board Authorization
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Signed by School Administrator / Principal.
                  </span>
                </div>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setEditingDriver(null)}>
                Cancel
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveEligibility}>
                Save Verification
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
