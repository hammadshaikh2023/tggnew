import React, { useState } from 'react';
import {
  Laptop,
  Search,
  Filter,
  Plus,
  QrCode,
  ShieldCheck,
  AlertTriangle,
  ArrowRightLeft,
  CornerDownLeft,
  UserCheck,
  Eye,
  SlidersHorizontal,
} from 'lucide-react';
import { assetService } from '../../../services/operations/assetService';
import { SchoolAsset, AssetCondition, AssetLifecycleStatus } from '../../../types/assetInventory';
import { UserSession } from '../../../types/auth';

interface AssetDirectoryViewProps {
  session?: UserSession | null;
  onSelectAsset: (asset: SchoolAsset) => void;
  onOpenCreateModal: () => void;
  onOpenAssignModal: (asset: SchoolAsset) => void;
  onOpenReturnModal: (asset: SchoolAsset) => void;
  onOpenTransferModal: (asset: SchoolAsset) => void;
  onOpenVerifyModal: (asset: SchoolAsset) => void;
}

export const AssetDirectoryView: React.FC<AssetDirectoryViewProps> = ({
  session,
  onSelectAsset,
  onOpenCreateModal,
  onOpenAssignModal,
  onOpenReturnModal,
  onOpenTransferModal,
  onOpenVerifyModal,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedCondition, setSelectedCondition] = useState('');

  const categories = assetService.getAllCategories();
  const assets = assetService.getAllAssets({
    campusId: session?.campusId,
    categoryId: selectedCategory || undefined,
    status: selectedStatus || undefined,
    condition: selectedCondition || undefined,
    search: search.trim() || undefined,
  });

  return (
    <div className="space-y-4">
      {/* Header Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets by name, tag (AST-000101), serial number, model..."
              className="w-full text-xs rounded-xl border border-slate-200 pl-9 pr-3 py-2.5 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenCreateModal}
              className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 shadow-xs transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-400" />
              Register Asset
            </button>
          </div>
        </div>

        {/* Filter Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-xs">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full text-xs rounded-xl border border-slate-200 p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Categories</option>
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
            <option value="">All Lifecycle Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="ASSIGNED">ASSIGNED</option>
            <option value="IN_STORAGE">IN STORAGE</option>
            <option value="IN_REPAIR">IN REPAIR</option>
            <option value="LOST">LOST</option>
            <option value="RETIRED">RETIRED</option>
          </select>

          <select
            value={selectedCondition}
            onChange={(e) => setSelectedCondition(e.target.value)}
            className="w-full text-xs rounded-xl border border-slate-200 p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-900"
          >
            <option value="">All Physical Conditions</option>
            <option value="NEW">NEW</option>
            <option value="GOOD">GOOD</option>
            <option value="FAIR">FAIR</option>
            <option value="DAMAGED">DAMAGED</option>
            <option value="CRITICAL">CRITICAL</option>
            <option value="UNUSABLE">UNUSABLE</option>
          </select>
        </div>
      </div>

      {/* Asset Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Asset Identification</th>
                <th className="py-3 px-4">Category / Class</th>
                <th className="py-3 px-4">Location & Department</th>
                <th className="py-3 px-4">Condition</th>
                <th className="py-3 px-4">Custodian / Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {assets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No school assets found matching your filter criteria.
                  </td>
                </tr>
              ) : (
                assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Identification */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-xs flex items-center gap-1.5">
                        {asset.name}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded-md">
                          {asset.assetTag}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {asset.assetNumber}
                        </span>
                      </div>
                      {asset.serialNumber && (
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          S/N: {asset.serialNumber}
                        </div>
                      )}
                    </td>

                    {/* Category & Class */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 text-xs">{asset.categoryName}</div>
                      <div className="text-[11px] text-slate-500">{asset.assetClassName}</div>
                      {asset.manufacturer && (
                        <div className="text-[10px] text-slate-400">{asset.manufacturer} {asset.model}</div>
                      )}
                    </td>

                    {/* Location & Dept */}
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-800 text-xs">{asset.locationName}</div>
                      <div className="text-[11px] text-slate-500">{asset.departmentName}</div>
                      <div className="text-[10px] text-slate-400">{asset.campusName}</div>
                    </td>

                    {/* Condition */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md ${
                          asset.currentCondition === 'NEW'
                            ? 'bg-emerald-100 text-emerald-800'
                            : asset.currentCondition === 'GOOD'
                            ? 'bg-blue-100 text-blue-800'
                            : asset.currentCondition === 'FAIR'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {asset.currentCondition}
                      </span>
                      {asset.verificationStatus === 'DISCREPANCY' && (
                        <div className="text-[10px] text-rose-600 font-bold mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Audit Discrepancy
                        </div>
                      )}
                    </td>

                    {/* Custodian & Lifecycle Status */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md ${
                          asset.lifecycleStatus === 'ASSIGNED'
                            ? 'bg-blue-100 text-blue-800'
                            : asset.lifecycleStatus === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : asset.lifecycleStatus === 'IN_REPAIR'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {asset.lifecycleStatus}
                      </span>
                      <div className="text-xs text-slate-800 font-medium mt-1">
                        {asset.custodianEmployeeName || asset.assignedStudentName || (
                          <span className="text-slate-400 italic">No Custodian</span>
                        )}
                      </div>
                      {asset.expectedReturnDate && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          Due: {asset.expectedReturnDate}
                        </div>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => onSelectAsset(asset)}
                          title="View Full Asset Profile"
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onOpenVerifyModal(asset)}
                          title="Verify Physical Asset"
                          className="p-1.5 text-teal-600 hover:text-teal-900 hover:bg-teal-50 rounded-lg transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        {asset.lifecycleStatus !== 'ASSIGNED' ? (
                          <button
                            onClick={() => onOpenAssignModal(asset)}
                            title="Assign to Custodian"
                            className="p-1.5 text-blue-600 hover:text-blue-900 hover:bg-blue-50 rounded-lg transition-colors"
                          >
                            <UserCheck className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => onOpenReturnModal(asset)}
                            title="Return to Storage"
                            className="p-1.5 text-amber-600 hover:text-amber-900 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <CornerDownLeft className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          onClick={() => onOpenTransferModal(asset)}
                          title="Transfer Asset"
                          className="p-1.5 text-purple-600 hover:text-purple-900 hover:bg-purple-50 rounded-lg transition-colors"
                        >
                          <ArrowRightLeft className="w-4 h-4" />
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
