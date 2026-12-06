import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Building2,
  Phone,
  Mail,
  FileCheck,
  AlertTriangle,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { ProcurementVendor } from '../../../types/procurement';
import { UserSession } from '../../../types/auth';
import { vendorService } from '../../../services/procurement/vendorService';

interface VendorDirectoryViewProps {
  session?: UserSession | null;
  onSelectVendor: (vendor: ProcurementVendor) => void;
  onOpenCreate: () => void;
  onOpenDuplicateReview: (vendor: ProcurementVendor) => void;
}

export const VendorDirectoryView: React.FC<VendorDirectoryViewProps> = ({
  session,
  onSelectVendor,
  onOpenCreate,
  onOpenDuplicateReview,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const vendors = vendorService.getAllVendors({
    search,
    category: categoryFilter || undefined,
    status: statusFilter || undefined,
    session,
  });

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search vendor name, code, contact or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-indigo-500 focus:bg-white"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Categories</option>
            <option value="IT">IT Equipment</option>
            <option value="Laboratory">Laboratory</option>
            <option value="Furniture">Furniture</option>
            <option value="Books/Academic Supplies">Books & Academic</option>
            <option value="Sports">Sports</option>
            <option value="Cleaning">Cleaning & Hygiene</option>
            <option value="Facilities">Facilities</option>
            <option value="Transport Equipment">Transport Equipment</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="INACTIVE">Inactive</option>
            <option value="BLOCKED">Blocked</option>
          </select>
        </div>

        <button
          onClick={onOpenCreate}
          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Vendor
        </button>
      </div>

      {/* Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map((vendor) => {
          const primaryContact = vendor.contacts.find((c) => c.isPrimary) || vendor.contacts[0];
          const hasExpiredQual = vendor.qualifications.some((q) => q.status === 'EXPIRED');

          return (
            <div
              key={vendor.id}
              className={`bg-white rounded-xl border p-4 shadow-xs hover:border-indigo-300 transition-all flex flex-col justify-between ${
                vendor.isDuplicateFlagged
                  ? 'border-amber-300 bg-amber-50/20'
                  : 'border-slate-200'
              }`}
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                        {vendor.vendorCode}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          vendor.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : vendor.status === 'PENDING_REVIEW'
                            ? 'bg-amber-100 text-amber-800'
                            : vendor.status === 'SUSPENDED' || vendor.status === 'BLOCKED'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {vendor.status}
                      </span>
                      {vendor.isDuplicateFlagged && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenDuplicateReview(vendor);
                          }}
                          className="bg-amber-100 hover:bg-amber-200 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                        >
                          <ShieldAlert className="w-3 h-3 text-amber-700" />
                          Duplicate Warning
                        </button>
                      )}
                    </div>
                    <h3 className="font-bold text-slate-900 text-sm mt-1.5 leading-snug line-clamp-1">
                      {vendor.legalName}
                    </h3>
                    {vendor.tradingName && (
                      <p className="text-xs text-slate-500">{vendor.tradingName}</p>
                    )}
                  </div>
                </div>

                {/* Badges / Category */}
                <div className="flex items-center gap-2 mb-3 text-xs">
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium text-[11px]">
                    {vendor.category}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 text-[11px]">{vendor.vendorType}</span>
                </div>

                {/* Contacts & Address Snippet */}
                <div className="space-y-1.5 text-xs text-slate-600 mb-3 border-t border-slate-100 pt-2.5">
                  {primaryContact && (
                    <div className="flex items-center gap-2 text-slate-700">
                      <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium truncate">
                        {primaryContact.name} ({primaryContact.designation})
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-slate-600 truncate">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{vendor.primaryEmail}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{vendor.primaryPhone}</span>
                  </div>
                </div>
              </div>

              {/* Card Footer / Actions */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between mt-2">
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>{vendor.documents.length} docs</span>
                  <span>•</span>
                  <span>{vendor.qualifications.length} quals</span>
                </div>
                <button
                  onClick={() => onSelectVendor(vendor)}
                  className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition-colors flex items-center gap-1"
                >
                  View Details <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {vendors.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-slate-200 p-8">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-800">No Vendors Found</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search query or category filters, or register a new educational supplier.
          </p>
          <button
            onClick={onOpenCreate}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
          >
            Register Supplier
          </button>
        </div>
      )}
    </div>
  );
};
