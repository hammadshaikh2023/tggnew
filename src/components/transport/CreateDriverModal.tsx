import React, { useState } from 'react';
import { User, X, ShieldCheck } from 'lucide-react';
import { DriverLicenseCategory } from '../../types/transport';
import { Button } from '../ui/Button';

interface CreateDriverModalProps {
  driverPrefix: string;
  nextDriverNumber: number;
  onClose: () => void;
  onSubmit: (data: {
    driverCode: string;
    fullName: string;
    phone: string;
    email: string;
    licenseCategory: DriverLicenseCategory;
    licenseNumber: string;
    licenseExpiryDate: string;
    yearsExperience: number;
    emergencyContactName: string;
    emergencyContactPhone: string;
    eligibilityChecklist: {
      licenseValid: boolean;
      medicalFitnessValid: boolean;
      backgroundCheckCleared: boolean;
      defensiveDrivingCertified: boolean;
      schoolAuthorizationApproved: boolean;
    };
  }) => void;
}

export const CreateDriverModal: React.FC<CreateDriverModalProps> = ({
  driverPrefix,
  nextDriverNumber,
  onClose,
  onSubmit,
}) => {
  const [driverCode, setDriverCode] = useState(
    `${driverPrefix}${String(nextDriverNumber).padStart(3, '0')}`
  );
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+1 (555) ');
  const [email, setEmail] = useState('');
  const [licenseCategory, setLicenseCategory] =
    useState<DriverLicenseCategory>('commercial_passenger');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [licenseExpiryDate, setLicenseExpiryDate] = useState('2027-08-20');
  const [yearsExperience, setYearsExperience] = useState(8);
  const [emergencyContactName, setEmergencyContactName] = useState('');
  const [emergencyContactPhone, setEmergencyContactPhone] = useState('');

  // Initial eligibility
  const [licenseValid, setLicenseValid] = useState(true);
  const [medicalFitnessValid, setMedicalFitnessValid] = useState(true);
  const [backgroundCheckCleared, setBackgroundCheckCleared] = useState(true);
  const [defensiveDrivingCertified, setDefensiveDrivingCertified] = useState(true);
  const [schoolAuthorizationApproved, setSchoolAuthorizationApproved] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!driverCode.trim() || !fullName.trim() || !licenseNumber.trim()) return;

    onSubmit({
      driverCode: driverCode.trim().toUpperCase(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      licenseCategory,
      licenseNumber: licenseNumber.trim(),
      licenseExpiryDate,
      yearsExperience,
      emergencyContactName: emergencyContactName.trim() || 'Spouse / Next of Kin',
      emergencyContactPhone: emergencyContactPhone.trim() || phone.trim(),
      eligibilityChecklist: {
        licenseValid,
        medicalFitnessValid,
        backgroundCheckCleared,
        defensiveDrivingCertified,
        schoolAuthorizationApproved,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Enroll Driver Profile
              </h2>
              <p className="text-xs text-slate-500">
                Register verified school bus driver with commercial credentials & safety verification.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Driver Code *</label>
              <input
                type="text"
                required
                value={driverCode}
                onChange={(e) => setDriverCode(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg font-mono font-bold uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-semibold mb-1">Full Legal Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Thomas Wayne Sterling"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Contact Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Email Address</label>
              <input
                type="email"
                placeholder="driver@gardenschool.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-2.5 border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* License Details */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
            <span className="font-bold text-slate-900 block">
              Commercial Driving License Information
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">License Class</label>
                <select
                  value={licenseCategory}
                  onChange={(e) => setLicenseCategory(e.target.value as any)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="commercial_passenger">Commercial Passenger (Class B)</option>
                  <option value="heavy_passenger">Heavy Transport / Bus (Class A)</option>
                  <option value="light_commercial">Light Commercial Van</option>
                  <option value="standard">Standard Light Vehicle</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-600 mb-1">Commercial License # *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DL-CA-COMM-993821"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">License Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={licenseExpiryDate}
                  onChange={(e) => setLicenseExpiryDate(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-600 mb-1">Years of Commercial Experience</label>
              <input
                type="number"
                min="0"
                max="50"
                value={yearsExperience}
                onChange={(e) => setYearsExperience(Number(e.target.value))}
                className="w-32 p-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>
          </div>

          {/* 5-Point Safety Checklist */}
          <div className="space-y-2 pt-1">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Initial Statutory Eligibility Certifications
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white">
                <input
                  type="checkbox"
                  checked={licenseValid}
                  onChange={(e) => setLicenseValid(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Valid CDL License Verified</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white">
                <input
                  type="checkbox"
                  checked={medicalFitnessValid}
                  onChange={(e) => setMedicalFitnessValid(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>DOT Medical Fitness Pass</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white">
                <input
                  type="checkbox"
                  checked={backgroundCheckCleared}
                  onChange={(e) => setBackgroundCheckCleared(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Background Check Cleared</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white">
                <input
                  type="checkbox"
                  checked={defensiveDrivingCertified}
                  onChange={(e) => setDefensiveDrivingCertified(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Defensive Driving Certified</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 bg-white col-span-full">
                <input
                  type="checkbox"
                  checked={schoolAuthorizationApproved}
                  onChange={(e) => setSchoolAuthorizationApproved(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span>Institutional School Board Transit Authorization</span>
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={!driverCode || !fullName || !licenseNumber}
            >
              Enroll Driver
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
