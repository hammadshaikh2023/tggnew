import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  ShieldCheck,
  Award,
  AlertTriangle,
  Plus,
  Clock,
  Briefcase,
  Lock,
} from 'lucide-react';
import { ProcurementVendor, VendorStatus, VendorQualificationType, VendorQualificationStatus } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { vendorService } from '../../../services/procurement/vendorService';
import { purchaseOrderService } from '../../../services/procurement/purchaseOrderService';
import { MoneyUtil } from '../../../utils/money';

interface VendorProfileViewProps {
  vendor: ProcurementVendor;
  session?: UserSession | null;
  onBack: () => void;
  onRefresh: () => void;
}

export const VendorProfileView: React.FC<VendorProfileViewProps> = ({
  vendor: initialVendor,
  session,
  onBack,
  onRefresh,
}) => {
  const [vendor, setVendor] = useState<ProcurementVendor>(initialVendor);
  const [activeTab, setActiveTab] = useState<'profile' | 'contacts' | 'qualifications' | 'documents' | 'orders'>('profile');
  const [isStatusTransitionOpen, setIsStatusTransitionOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<VendorStatus>('ACTIVE');
  const [statusReason, setStatusReason] = useState('');

  // Add Contact Modal State
  const [isAddContactOpen, setIsAddContactOpen] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactDesignation, setContactDesignation] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactIsPrimary, setContactIsPrimary] = useState(false);

  // Add Qualification Modal State
  const [isAddQualOpen, setIsAddQualOpen] = useState(false);
  const [qualType, setQualType] = useState<VendorQualificationType>('APPROVED_SUPPLIER');
  const [qualStatus, setQualStatus] = useState<VendorQualificationStatus>('QUALIFIED');
  const [qualExpiry, setQualExpiry] = useState('');
  const [qualRemarks, setQualRemarks] = useState('');

  // Add Document Modal State
  const [isAddDocOpen, setIsAddDocOpen] = useState(false);
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<any>('CERTIFICATION');
  const [docFileName, setDocFileName] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docConfidential, setDocConfidential] = useState(false);

  // Related POs
  const relatedPOs = purchaseOrderService.getAllPurchaseOrders({ vendorId: vendor.id });

  const handleStatusChange = () => {
    try {
      const updated = vendorService.transitionStatus(vendor.id, targetStatus, statusReason, session);
      setVendor({ ...updated });
      setIsStatusTransitionOpen(false);
      setStatusReason('');
      onRefresh();
    } catch (err: any) {
      alert(err.message || 'Status transition error');
    }
  };

  const handleAddContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName || !contactEmail || !contactPhone) return;
    vendorService.addContact(
      vendor.id,
      {
        name: contactName,
        designation: contactDesignation || 'Representative',
        email: contactEmail,
        phone: contactPhone,
        isPrimary: contactIsPrimary,
        active: true,
      },
      session
    );
    const updated = vendorService.getVendorById(vendor.id, session);
    if (updated) setVendor(updated);
    setIsAddContactOpen(false);
    setContactName('');
    setContactDesignation('');
    setContactEmail('');
    setContactPhone('');
  };

  const handleAddQualification = (e: React.FormEvent) => {
    e.preventDefault();
    vendorService.setQualification(
      vendor.id,
      {
        qualificationType: qualType,
        status: qualStatus,
        expiryDate: qualExpiry || undefined,
        remarks: qualRemarks,
      },
      session
    );
    const updated = vendorService.getVendorById(vendor.id, session);
    if (updated) setVendor(updated);
    setIsAddQualOpen(false);
    setQualRemarks('');
    setQualExpiry('');
  };

  const handleAddDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle) return;
    vendorService.addDocument(
      vendor.id,
      {
        documentType: docType,
        title: docTitle,
        fileName: docFileName || `${docTitle.replace(/\s+/g, '_')}.pdf`,
        fileSize: 450000,
        mimeType: 'application/pdf',
        expiryDate: docExpiry || undefined,
        isConfidential: docConfidential,
        fileReference: `sec_doc_${Date.now()}`,
      },
      session
    );
    const updated = vendorService.getVendorById(vendor.id, session);
    if (updated) setVendor(updated);
    setIsAddDocOpen(false);
    setDocTitle('');
    setDocFileName('');
    setDocExpiry('');
  };

  return (
    <div className="space-y-5">
      {/* Top Bar with Back Button */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 py-1 px-2.5 rounded-lg hover:bg-slate-100 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Vendor Directory
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsStatusTransitionOpen(true)}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            Change Status ({vendor.status})
          </button>
        </div>
      </div>

      {/* Main Vendor Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                {vendor.vendorCode}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                  vendor.status === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : vendor.status === 'PENDING_REVIEW'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {vendor.status}
              </span>
              <span className="text-xs font-medium bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded">
                {vendor.category}
              </span>
              <span className="text-xs font-medium bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                {vendor.vendorType}
              </span>
            </div>

            <h1 className="text-xl font-bold text-slate-900">{vendor.legalName}</h1>
            {vendor.tradingName && (
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Trading as: {vendor.tradingName}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-4">
              <div className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>{vendor.primaryEmail}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>{vendor.primaryPhone}</span>
              </div>
              {vendor.website && (
                <div className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <a
                    href={vendor.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline"
                  >
                    {vendor.website}
                  </a>
                </div>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 text-xs space-y-2 shrink-0 sm:min-w-64">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Commercial Terms
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Terms:</span>
              <span className="font-semibold text-slate-800">{vendor.paymentTermsReference || 'Net 30 Days'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Currency:</span>
              <span className="font-semibold text-slate-800">{vendor.currencyPreference}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tax Reference:</span>
              <span className="font-mono text-slate-800 font-semibold">{vendor.taxReference || 'Unregistered'}</span>
            </div>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex items-center gap-2 border-t border-slate-100 mt-6 pt-3 overflow-x-auto">
          {[
            { key: 'profile', label: 'Overview & Profile', icon: Building2 },
            { key: 'contacts', label: `Contacts (${vendor.contacts.length})`, icon: Phone },
            { key: 'qualifications', label: `Qualifications (${vendor.qualifications.length})`, icon: Award },
            { key: 'documents', label: `Documents (${vendor.documents.length})`, icon: FileText },
            { key: 'orders', label: `Purchase Orders (${relatedPOs.length})`, icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Profile & Commercial Overview */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Registration & Physical Address
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-0.5">Commercial Registration Ref</label>
                <div className="font-mono text-slate-800 font-semibold">
                  {vendor.registrationReference || 'None on record'}
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-0.5">Billing & Physical Address</label>
                <div className="text-slate-800 flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{vendor.billingAddress}</span>
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-0.5">Preferred Payment Method</label>
                <div className="text-slate-800 font-medium">
                  {vendor.preferredPaymentMethodReference || 'Standard Bank Wire / Corporate Transfer'}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Procurement Notes & History
            </h3>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 whitespace-pre-wrap leading-relaxed min-h-24">
              {vendor.notes || 'No internal procurement notes logged.'}
            </div>
            <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100 flex justify-between">
              <span>Created: {new Date(vendor.createdAt).toLocaleDateString()}</span>
              <span>Updated: {new Date(vendor.updatedAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Contacts */}
      {activeTab === 'contacts' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Vendor Representatives & Contacts</h3>
              <p className="text-xs text-slate-500">Authorized contacts for orders and commercial queries</p>
            </div>
            <button
              onClick={() => setIsAddContactOpen(true)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Contact
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {vendor.contacts.map((c) => (
              <div key={c.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{c.name}</span>
                  {c.isPrimary && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full">
                      Primary Contact
                    </span>
                  )}
                </div>
                <div className="text-slate-600 font-medium">{c.designation}</div>
                <div className="pt-2 border-t border-slate-200/60 flex flex-col gap-1 text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-400" /> {c.phone}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Qualifications */}
      {activeTab === 'qualifications' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Supplier Qualifications & Accreditations</h3>
              <p className="text-xs text-slate-500">Compliance validation, approved vendor status, and expiry schedules</p>
            </div>
            <button
              onClick={() => setIsAddQualOpen(true)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Qualification
            </button>
          </div>

          <div className="space-y-3">
            {vendor.qualifications.map((q) => (
              <div key={q.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{q.qualificationType.replace(/_/g, ' ')}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        q.status === 'QUALIFIED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : q.status === 'EXPIRED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {q.status}
                    </span>
                  </div>
                  {q.remarks && <p className="text-slate-600 mt-1">{q.remarks}</p>}
                </div>
                <div className="text-right shrink-0 text-slate-500">
                  <div>Expiry: <strong className="text-slate-800">{q.expiryDate || 'Perpetual'}</strong></div>
                  {q.verifiedAt && <div className="text-[10px]">Verified: {new Date(q.verifiedAt).toLocaleDateString()}</div>}
                </div>
              </div>
            ))}
            {vendor.qualifications.length === 0 && (
              <div className="text-center py-6 text-slate-400 text-xs">No qualifications logged yet.</div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: Documents */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Secure Procurement Documents</h3>
              <p className="text-xs text-slate-500">VAT registrations, corporate catalogs, and ISO certificates</p>
            </div>
            <button
              onClick={() => setIsAddDocOpen(true)}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Attach Document
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {vendor.documents.map((d) => (
              <div key={d.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex items-start gap-3 text-xs">
                <FileText className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-900 truncate">{d.title}</span>
                    {d.isConfidential && (
                      <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 text-[10px] font-bold rounded flex items-center gap-0.5">
                        <Lock className="w-2.5 h-2.5" /> Confidential
                      </span>
                    )}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5">{d.documentType.replace(/_/g, ' ')} • {d.fileName}</div>
                  {d.expiryDate && (
                    <div className="text-amber-700 font-medium text-[11px] mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Expires: {d.expiryDate}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {vendor.documents.length === 0 && (
              <div className="col-span-2 text-center py-6 text-slate-400 text-xs">No documents attached.</div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: Purchase Orders History */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Purchase Orders History</h3>
            <p className="text-xs text-slate-500">All purchase commitments placed with {vendor.legalName}</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">PO Number</th>
                  <th className="py-2.5 px-3">Issue Date</th>
                  <th className="py-2.5 px-3">Delivery Expected</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {relatedPOs.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{po.purchaseOrderNumber}</td>
                    <td className="py-2.5 px-3">{po.issueDate}</td>
                    <td className="py-2.5 px-3">{po.expectedDeliveryDate}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-slate-800">
                        {po.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                      {MoneyUtil.format(po.total, po.currency)}
                    </td>
                  </tr>
                ))}
                {relatedPOs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">
                      No purchase orders recorded yet with this supplier.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Status Transition */}
      {isStatusTransitionOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-2">Controlled Vendor Status Change</h3>
            <p className="text-xs text-slate-500 mb-4">
              Current status: <strong className="text-slate-800">{vendor.status}</strong>. Every transition is audited.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Status</label>
                <select
                  value={targetStatus}
                  onChange={(e) => setTargetStatus(e.target.value as VendorStatus)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="PENDING_REVIEW">PENDING_REVIEW</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="BLOCKED">BLOCKED</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Transition Reason / Notes</label>
                <textarea
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  placeholder="State the formal procurement decision rationale..."
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 h-20"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setIsStatusTransitionOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleStatusChange}
                className="px-4 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800"
              >
                Confirm Transition
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Add Contact */}
      {isAddContactOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddContact} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Add Vendor Contact</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  placeholder="e.g. Tariq Al-Mansoor"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Designation</label>
                <input
                  type="text"
                  value={contactDesignation}
                  onChange={(e) => setContactDesignation(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  placeholder="e.g. Senior Accounts Manager"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                    placeholder="+971 50 123 4567"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="primaryContactCheck"
                  checked={contactIsPrimary}
                  onChange={(e) => setContactIsPrimary(e.target.checked)}
                />
                <label htmlFor="primaryContactCheck" className="text-slate-700 font-medium">
                  Set as primary representative
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsAddContactOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
              >
                Save Contact
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Qualification */}
      {isAddQualOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddQualification} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Add Qualification / Accreditation</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Qualification Type</label>
                <select
                  value={qualType}
                  onChange={(e) => setQualType(e.target.value as VendorQualificationType)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                >
                  <option value="APPROVED_SUPPLIER">Approved Supplier</option>
                  <option value="TAX_VERIFIED">Tax Details Verified</option>
                  <option value="DOCUMENTATION_COMPLETE">Documentation Complete</option>
                  <option value="CERTIFICATION_VERIFIED">Required Certification Verified</option>
                  <option value="CONTRACT_AVAILABLE">Active Contract Available</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Status</label>
                  <select
                    value={qualStatus}
                    onChange={(e) => setQualStatus(e.target.value as VendorQualificationStatus)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  >
                    <option value="QUALIFIED">QUALIFIED</option>
                    <option value="CONDITIONALLY_QUALIFIED">CONDITIONALLY_QUALIFIED</option>
                    <option value="PENDING">PENDING</option>
                    <option value="NOT_QUALIFIED">NOT_QUALIFIED</option>
                    <option value="EXPIRED">EXPIRED</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={qualExpiry}
                    onChange={(e) => setQualExpiry(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Remarks / Justification</label>
                <textarea
                  value={qualRemarks}
                  onChange={(e) => setQualRemarks(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 h-16"
                  placeholder="e.g. Verified by Procurement Director per annual audit..."
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsAddQualOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
              >
                Save Qualification
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Add Document */}
      {isAddDocOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleAddDocument} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-4">Attach Procurement Document</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  placeholder="e.g. VAT Certificate 2026-2027"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  >
                    <option value="REGISTRATION_CERTIFICATE">Registration Certificate</option>
                    <option value="TAX_DOCUMENT">Tax Document</option>
                    <option value="CERTIFICATION">Certification</option>
                    <option value="COMPLIANCE_EVIDENCE">Compliance Evidence</option>
                    <option value="BANK_REFERENCE">Bank Reference</option>
                    <option value="CONTRACT_REFERENCE">Contract Reference</option>
                    <option value="PRODUCT_CATALOG">Product Catalog</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={docExpiry}
                    onChange={(e) => setDocExpiry(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="confDocCheck"
                  checked={docConfidential}
                  onChange={(e) => setDocConfidential(e.target.checked)}
                />
                <label htmlFor="confDocCheck" className="text-slate-700 font-medium">
                  Confidential (Finance/Procurement Admin only)
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setIsAddDocOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700"
              >
                Attach Document
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
