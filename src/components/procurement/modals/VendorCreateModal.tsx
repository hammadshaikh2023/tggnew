import React, { useState } from 'react';
import { X, Building2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { VendorType, VendorCategory, ProcurementVendor } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { vendorService } from '../../../services/procurement/vendorService';

interface VendorCreateModalProps {
  session?: UserSession | null;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (vendor: ProcurementVendor) => void;
}

export const VendorCreateModal: React.FC<VendorCreateModalProps> = ({
  session,
  isOpen,
  onClose,
  onCreated,
}) => {
  const [legalName, setLegalName] = useState('');
  const [tradingName, setTradingName] = useState('');
  const [vendorType, setVendorType] = useState<VendorType>('SUPPLIER');
  const [category, setCategory] = useState<VendorCategory>('IT');
  const [taxReference, setTaxReference] = useState('');
  const [registrationReference, setRegistrationReference] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [primaryEmail, setPrimaryEmail] = useState('');
  const [primaryPhone, setPrimaryPhone] = useState('');
  const [paymentTermsReference, setPaymentTermsReference] = useState('Net 30 Days');
  const [currencyPreference, setCurrencyPreference] = useState('USD');
  const [notes, setNotes] = useState('');

  // Primary Contact
  const [contactName, setContactName] = useState('');
  const [contactDesignation, setContactDesignation] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  if (!isOpen) return null;

  // Real-time duplicate check
  const candidateDuplicates = legalName.trim().length > 3
    ? vendorService.detectDuplicates({
        legalName,
        tradingName,
        taxReference,
        registrationReference,
        primaryEmail,
        primaryPhone,
      })
    : [];

  const hasHighRiskMatch = candidateDuplicates.some(
    (d) => d.matchLevel === 'EXACT_MATCH' || d.matchLevel === 'LIKELY_MATCH'
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!legalName || !primaryEmail || !primaryPhone || !billingAddress) return;

    try {
      const newVendor = vendorService.createVendor(
        {
          legalName,
          tradingName: tradingName || undefined,
          vendorType,
          category,
          taxReference: taxReference || undefined,
          registrationReference: registrationReference || undefined,
          billingAddress,
          website: website || undefined,
          primaryEmail,
          primaryPhone,
          paymentTermsReference,
          currencyPreference,
          notes: notes || undefined,
          contacts: contactName
            ? [
                {
                  name: contactName,
                  designation: contactDesignation || 'Representative',
                  email: contactEmail || primaryEmail,
                  phone: contactPhone || primaryPhone,
                  isPrimary: true,
                  active: true,
                },
              ]
            : undefined,
        },
        session
      );

      onCreated(newVendor);
      onClose();
    } catch (err: any) {
      alert(err.message || 'Error registering vendor');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 my-8">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Register Educational Vendor / Supplier</h2>
              <p className="text-xs text-slate-500">Phase 18B: Unique vendor code, deterministic duplicate checking</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Realtime Duplicate Warning Banner */}
        {candidateDuplicates.length > 0 && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Duplicate Entity Warning ({candidateDuplicates[0].matchLevel.replace('_', ' ')})</span>
            </div>
            <p>
              Potential duplicate match detected with registered vendor:{' '}
              <strong>{candidateDuplicates[0].candidateName}</strong> ({candidateDuplicates[0].candidateCode}).
            </p>
            <ul className="list-disc list-inside text-[11px] text-amber-700">
              {candidateDuplicates[0].reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Section 1: Business Identity */}
          <div>
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
              1. Business Identity
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Legal Registered Name *</label>
                <input
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="e.g. Apex Educational Technology Solutions LLC"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Trading / Brand Name</label>
                <input
                  type="text"
                  value={tradingName}
                  onChange={(e) => setTradingName(e.target.value)}
                  placeholder="e.g. Apex School Tech"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Vendor Type *</label>
                <select
                  value={vendorType}
                  onChange={(e) => setVendorType(e.target.value as VendorType)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="SUPPLIER">Supplier / Trader</option>
                  <option value="SERVICE_PROVIDER">Service Provider</option>
                  <option value="CONTRACTOR">Contractor</option>
                  <option value="MANUFACTURER">Manufacturer</option>
                  <option value="DISTRIBUTOR">Distributor</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Procurement Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VendorCategory)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="IT">IT Equipment</option>
                  <option value="Laboratory">Laboratory & Science</option>
                  <option value="Furniture">Furniture & Fittings</option>
                  <option value="Books/Academic Supplies">Books & Academic Supplies</option>
                  <option value="Sports">Sports & Athletics</option>
                  <option value="Stationery">General Stationery</option>
                  <option value="Cleaning">Cleaning & Hygiene</option>
                  <option value="Facilities">Facilities & Maintenance</option>
                  <option value="Food/Catering">Food & Catering</option>
                  <option value="Uniforms">Uniforms & Textiles</option>
                  <option value="Transport Equipment">Transport Equipment</option>
                  <option value="Professional Services">Professional Services</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Commercial Registration Ref</label>
                <input
                  type="text"
                  value={registrationReference}
                  onChange={(e) => setRegistrationReference(e.target.value)}
                  placeholder="e.g. REG-2018-DXB-4412"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Contact & Address */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
              2. Contacts & Communication
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Primary Email *</label>
                <input
                  type="email"
                  required
                  value={primaryEmail}
                  onChange={(e) => setPrimaryEmail(e.target.value)}
                  placeholder="orders@vendor.example.com"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Primary Phone *</label>
                <input
                  type="tel"
                  required
                  value={primaryPhone}
                  onChange={(e) => setPrimaryPhone(e.target.value)}
                  placeholder="+971 4 888 1234"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Website URL</label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://vendor.example.com"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-slate-700 block mb-1">Billing / Dispatch Address *</label>
                <input
                  type="text"
                  required
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  placeholder="Building, Street, District, City, Country"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Commercial & Tax */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
              3. Commercial & Finance Settings
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tax / VAT Reference</label>
                <input
                  type="text"
                  value={taxReference}
                  onChange={(e) => setTaxReference(e.target.value)}
                  placeholder="TRN-12345678"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 font-mono"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Payment Terms</label>
                <select
                  value={paymentTermsReference}
                  onChange={(e) => setPaymentTermsReference(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="Net 30 Days">Net 30 Days</option>
                  <option value="Net 15 Days">Net 15 Days</option>
                  <option value="Net 45 Days">Net 45 Days</option>
                  <option value="Due Upon Delivery">Due Upon Delivery</option>
                  <option value="Advance Payment">Advance Payment</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Currency Preference</label>
                <select
                  value={currencyPreference}
                  onChange={(e) => setCurrencyPreference(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="USD">USD ($)</option>
                  <option value="AED">AED (AED)</option>
                  <option value="PKR">PKR (₨)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 4: Primary Contact Person */}
          <div className="pt-2 border-t border-slate-100">
            <h3 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] mb-2">
              4. Primary Representative (Optional)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Contact Name</label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Tariq Al-Mansoor"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Designation</label>
                <input
                  type="text"
                  value={contactDesignation}
                  onChange={(e) => setContactDesignation(e.target.value)}
                  placeholder="e.g. Sales Director"
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-lg shadow-xs transition-colors"
            >
              {hasHighRiskMatch ? 'Register Anyway (Flagged)' : 'Register Vendor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
