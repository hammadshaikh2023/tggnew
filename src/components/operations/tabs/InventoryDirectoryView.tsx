import React, { useState } from 'react';
import {
  Package,
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  Eye,
  AlertTriangle,
  Layers,
} from 'lucide-react';
import { inventoryService } from '../../../services/operations/inventoryService';
import { InventoryItem } from '../../../types/assetInventory';
import { UserSession } from '../../../types/auth';

interface InventoryDirectoryViewProps {
  session?: UserSession | null;
  onSelectItem: (item: InventoryItem) => void;
  onOpenMovementModal: (item: InventoryItem, initialType?: 'ISSUE' | 'RECEIPT') => void;
  onOpenAdjustmentModal: (item: InventoryItem) => void;
}

export const InventoryDirectoryView: React.FC<InventoryDirectoryViewProps> = ({
  session,
  onSelectItem,
  onOpenMovementModal,
  onOpenAdjustmentModal,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const categories = inventoryService.getAllCategories();
  const items = inventoryService.getAllItems({
    campusId: session?.campusId,
    categoryId: selectedCategory || undefined,
    stockStatus: selectedStatus || undefined,
    search: search.trim() || undefined,
  });

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search inventory by item name, SKU, item code (TGG-INV-000101)..."
              className="w-full text-xs rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full text-xs rounded-xl border border-slate-200 p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Inventory Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full text-xs rounded-xl border border-slate-200 p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Stock Levels</option>
            <option value="NORMAL">NORMAL - Healthy Levels</option>
            <option value="LOW">LOW - Below Reorder Threshold</option>
            <option value="CRITICAL">CRITICAL - Below Minimum Level</option>
            <option value="OUT_OF_STOCK">OUT OF STOCK (Zero Balance)</option>
          </select>
        </div>
      </div>

      {/* Inventory Items Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Item & Code</th>
                <th className="py-3 px-4">Category & SKU</th>
                <th className="py-3 px-4">Available Stock</th>
                <th className="py-3 px-4">Reorder / Min / Max</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No inventory items found matching your filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Item */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-xs">{item.itemName}</div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">{item.itemCode}</div>
                    </td>

                    {/* Category & SKU */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 text-xs">{item.categoryName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{item.sku}</div>
                    </td>

                    {/* Available Stock */}
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-sm text-slate-900 font-mono">
                        {item.currentAvailableStock}
                      </span>{' '}
                      <span className="text-[11px] text-slate-500 font-medium">{item.unitOfMeasure}</span>
                    </td>

                    {/* Reorder / Min / Max */}
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                      <div>
                        Reorder: <span className="font-bold text-slate-800">{item.reorderLevel}</span>
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Min: {item.minimumStock} · Max: {item.maximumStock}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                          item.stockStatus === 'NORMAL'
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.stockStatus === 'LOW'
                            ? 'bg-amber-100 text-amber-800'
                            : item.stockStatus === 'CRITICAL'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-200 text-slate-800'
                        }`}
                      >
                        {item.stockStatus.replace(/_/g, ' ')}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectItem(item)}
                          title="View Item Profile & Movements"
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onOpenMovementModal(item, 'ISSUE')}
                          title="Issue Stock"
                          className="p-1.5 text-rose-600 hover:text-rose-900 hover:bg-rose-50 rounded-lg transition-colors"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onOpenMovementModal(item, 'RECEIPT')}
                          title="Receive Stock"
                          className="p-1.5 text-emerald-600 hover:text-emerald-900 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <ArrowDownRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onOpenAdjustmentModal(item)}
                          title="Adjust Balance"
                          className="p-1.5 text-amber-600 hover:text-amber-900 hover:bg-amber-50 rounded-lg transition-colors"
                        >
                          <SlidersHorizontal className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
