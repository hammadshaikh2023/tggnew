/**
 * The Great Garden School OS - Phase 12A
 * Fee Types and Categories Management Tab
 */

import React, { useState, useEffect } from 'react';
import {
  Plus,
  Search,
  Filter,
  Layers,
  Tag,
  CheckCircle2,
  AlertCircle,
  Archive,
  RefreshCw,
  FolderPlus,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { FeeCategory, FeeType, BillingFrequency } from '../../types/finance';
import { feeTypeService } from '../../services/finance/feeTypeService';
import { UserSession } from '../../types/auth';

interface FeeTypesTabProps {
  session?: UserSession | null;
}

export const FeeTypesTab: React.FC<FeeTypesTabProps> = ({ session }) => {
  const [categories, setCategories] = useState<FeeCategory[]>(feeTypeService.getCategories());
  const [feeTypes, setFeeTypes] = useState<FeeType[]>(feeTypeService.getFeeTypes());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFrequency, setSelectedFrequency] = useState<string>('all');

  // Modal states
  const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
  const [isAddCatModalOpen, setIsAddCatModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New Fee Type Form
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCode, setNewTypeCode] = useState('');
  const [newTypeCatId, setNewTypeCatId] = useState(categories[0]?.id || '');
  const [newTypeDesc, setNewTypeDesc] = useState('');
  const [newTypeFrequency, setNewTypeFrequency] = useState<BillingFrequency>('termly');
  const [newTypeIsMandatory, setNewTypeIsMandatory] = useState(true);
  const [newTypeIsRecurring, setNewTypeIsRecurring] = useState(true);
  const [newTypeIsRefundable, setNewTypeIsRefundable] = useState(false);
  const [newTypeIsTaxable, setNewTypeIsTaxable] = useState(false);

  // New Category Form
  const [newCatName, setNewCatName] = useState('');
  const [newCatCode, setNewCatCode] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  const reloadData = () => {
    setCategories(feeTypeService.getCategories());
    setFeeTypes(
      feeTypeService.getFeeTypes({
        categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
      })
    );
  };

  useEffect(() => {
    const unsub = feeTypeService.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    reloadData();
  }, [selectedCategory, searchQuery]);

  const handleCreateFeeType = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!newTypeName.trim() || !newTypeCode.trim() || !newTypeCatId) {
      setErrorMsg('Please complete all required fields.');
      return;
    }

    try {
      const selectedCat = categories.find((c) => c.id === newTypeCatId);
      feeTypeService.createFeeType(
        {
          organizationId: 'org_the_great_garden',
          name: newTypeName.trim(),
          code: newTypeCode.trim(),
          categoryId: newTypeCatId,
          categoryName: selectedCat?.name || 'General',
          description: newTypeDesc.trim(),
          isMandatory: newTypeIsMandatory,
          isRecurring: newTypeIsRecurring,
          isRefundable: newTypeIsRefundable,
          isTaxable: newTypeIsTaxable,
          taxRatePercentage: newTypeIsTaxable ? 5 : 0,
          defaultBillingFrequency: newTypeFrequency,
          displayOrder: feeTypes.length + 1,
          isActive: true,
        },
        session
      );

      setIsAddTypeModalOpen(false);
      setNewTypeName('');
      setNewTypeCode('');
      setNewTypeDesc('');
      reloadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create fee type.');
    }
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!newCatName.trim() || !newCatCode.trim()) {
      setErrorMsg('Category name and code are required.');
      return;
    }

    try {
      feeTypeService.createCategory(
        {
          organizationId: 'org_the_great_garden',
          name: newCatName.trim(),
          code: newCatCode.trim(),
          description: newCatDesc.trim(),
          displayOrder: categories.length + 1,
          isActive: true,
        },
        session
      );

      setIsAddCatModalOpen(false);
      setNewCatName('');
      setNewCatCode('');
      setNewCatDesc('');
      reloadData();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to create category.');
    }
  };

  const handleArchiveFeeType = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to deactivate and archive "${name}"?`)) {
      feeTypeService.archiveFeeType(id, session);
      reloadData();
    }
  };

  const filteredFeeTypes = feeTypes.filter((ft) => {
    if (selectedFrequency !== 'all' && ft.defaultBillingFrequency !== selectedFrequency) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900">Fee Heads & Classification Master</h3>
            <Badge variant="blue" size="sm">
              {feeTypes.length} Heads Registered
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Standardized chart of fee heads, accounting categories, mandatory vs. optional tags, and billing rules.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddCatModalOpen(true)}
            leftIcon={<FolderPlus className="w-4 h-4" />}
          >
            New Category
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsAddTypeModalOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Fee Head
          </Button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
            selectedCategory === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Categories ({feeTypes.length})
        </button>
        {categories.map((cat) => {
          const count = feeTypes.filter((ft) => ft.categoryId === cat.id).length;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat.id
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search fee head name or code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <span className="text-xs text-slate-500 font-medium">Frequency:</span>
          <select
            value={selectedFrequency}
            onChange={(e) => setSelectedFrequency(e.target.value)}
            className="text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="all">All Frequencies</option>
            <option value="monthly">Monthly</option>
            <option value="termly">Termly</option>
            <option value="annual">Annual</option>
            <option value="one_time">One-Time</option>
          </select>
        </div>
      </div>

      {/* Fee Types Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Fee Head Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Billing Frequency</th>
                <th className="py-3 px-4">Nature</th>
                <th className="py-3 px-4">Tax / Refund</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredFeeTypes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No fee heads found matching the search criteria.
                  </td>
                </tr>
              ) : (
                filteredFeeTypes.map((ft) => (
                  <tr key={ft.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{ft.code}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-800">{ft.name}</div>
                      {ft.description && (
                        <div className="text-[11px] text-slate-400 line-clamp-1">{ft.description}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                        <Tag className="w-3 h-3 text-slate-400" />
                        {ft.categoryName}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="capitalize text-slate-700 font-medium">
                        {ft.defaultBillingFrequency.replace('_', ' ')}
                      </span>
                      {ft.isRecurring && (
                        <span className="ml-1.5 text-[10px] text-emerald-600 font-semibold uppercase">
                          (Recurring)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {ft.isMandatory ? (
                        <Badge variant="blue" size="sm">
                          Mandatory
                        </Badge>
                      ) : (
                        <Badge variant="amber" size="sm">
                          Optional Add-on
                        </Badge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      <div className="flex items-center gap-2">
                        {ft.isTaxable ? (
                          <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                            Taxable
                          </span>
                        ) : (
                          <span className="text-slate-400 text-[10px]">Zero-Tax</span>
                        )}
                        {ft.isRefundable && (
                          <span className="text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded text-[10px] font-semibold">
                            Refundable
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {ft.isActive ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Archive className="w-3.5 h-3.5" />
                          Archived
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {ft.isActive && (
                        <button
                          onClick={() => handleArchiveFeeType(ft.id, ft.name)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded-md transition-colors"
                          title="Archive Fee Head"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Fee Head Modal */}
      <Modal
        isOpen={isAddTypeModalOpen}
        onClose={() => setIsAddTypeModalOpen(false)}
        title="Add Standard Fee Head"
        description="Define a fee classification with standard billing defaults and taxation settings."
        size="md"
      >
        <form onSubmit={handleCreateFeeType} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Fee Head Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Science Lab & STEM Fee"
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Code (Unique) *</label>
              <input
                type="text"
                required
                placeholder="e.g. SCI-LAB"
                value={newTypeCode}
                onChange={(e) => setNewTypeCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-medium mb-1">Category *</label>
              <select
                value={newTypeCatId}
                onChange={(e) => setNewTypeCatId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Billing Frequency</label>
              <select
                value={newTypeFrequency}
                onChange={(e) => setNewTypeFrequency(e.target.value as BillingFrequency)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs bg-white"
              >
                <option value="monthly">Monthly</option>
                <option value="termly">Termly (3 Terms/Year)</option>
                <option value="semester">Semester (2 per Year)</option>
                <option value="annual">Annual</option>
                <option value="one_time">One-Time</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Description</label>
            <input
              type="text"
              placeholder="Scope and details of this fee head"
              value={newTypeDesc}
              onChange={(e) => setNewTypeDesc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newTypeIsMandatory}
                onChange={(e) => setNewTypeIsMandatory(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-800 font-medium">Mandatory for all enrolled students</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newTypeIsRecurring}
                onChange={(e) => setNewTypeIsRecurring(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-800 font-medium">Recurring billing cycle</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newTypeIsRefundable}
                onChange={(e) => setNewTypeIsRefundable(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-800 font-medium">Refundable upon withdrawal</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newTypeIsTaxable}
                onChange={(e) => setNewTypeIsTaxable(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-slate-800 font-medium">Subject to VAT / GST</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddTypeModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Save Fee Head
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Category Modal */}
      <Modal
        isOpen={isAddCatModalOpen}
        onClose={() => setIsAddCatModalOpen(false)}
        title="Add Fee Category"
        description="Group related fee heads together for financial reporting and ledger segregation."
        size="sm"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-slate-700 font-medium mb-1">Category Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Boarding & Residency"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Category Code *</label>
            <input
              type="text"
              required
              placeholder="e.g. CAT_BOARDING"
              value={newCatCode}
              onChange={(e) => setNewCatCode(e.target.value.toUpperCase())}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono uppercase"
            />
          </div>

          <div>
            <label className="block text-slate-700 font-medium mb-1">Description</label>
            <input
              type="text"
              placeholder="Description of fees in this category"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAddCatModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm">
              Create Category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
