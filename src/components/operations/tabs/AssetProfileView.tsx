import React, { useState } from 'react';
import {
  ArrowLeft,
  Laptop,
  QrCode,
  ShieldCheck,
  Calendar,
  MapPin,
  UserCheck,
  History,
  AlertTriangle,
  ArrowRightLeft,
  CornerDownLeft,
  CheckCircle2,
  FileText,
  Wrench,
  Ban,
} from 'lucide-react';
import { SchoolAsset, AssetCondition } from '../../../types/assetInventory';
import { assetService } from '../../../services/operations/assetService';
import { UserSession } from '../../../types/auth';

interface AssetProfileViewProps {
  asset: SchoolAsset;
  onBack: () => void;
  onOpenAssignModal: (asset: SchoolAsset) => void;
  onOpenReturnModal: (asset: SchoolAsset) => void;
  onOpenTransferModal: (asset: SchoolAsset) => void;
  onOpenVerifyModal: (asset: SchoolAsset) => void;
  session?: UserSession | null;
}

export const AssetProfileView: React.FC<AssetProfileViewProps> = ({
  asset: initialAsset,
  onBack,
  onOpenAssignModal,
  onOpenReturnModal,
  onOpenTransferModal,
  onOpenVerifyModal,
  session,
}) => {
  const [asset, setAsset] = useState<SchoolAsset>(initialAsset);
  const locationHistories = assetService.getLocationHistories(asset.id);
  const assignments = assetService.getAssignments(asset.id);
  const verifications = assetService.getVerifications(asset.id);

  const [conditionNotes, setConditionNotes] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<AssetCondition>(asset.currentCondition);
  const [isUpdatingCondition, setIsUpdatingCondition] = useState(false);

  const handleConditionUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = assetService.updateAssetCondition(
      asset.id,
      selectedCondition,
      conditionNotes || 'Condition update from asset profile',
      session
    );
    setAsset(updated);
    setIsUpdatingCondition(false);
  };

  const handleRetire = () => {
    if (confirm(`Are you sure you want to retire asset ${asset.assetNumber}? It will be marked decommissioned.`)) {
      const updated = assetService.retireAsset(asset.id, 'Decommissioned from asset profile', session);
      setAsset(updated);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Action Header */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">{asset.name}</h1>
              <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md">
                {asset.assetTag}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono">
              {asset.assetNumber} · {asset.categoryName} ({asset.assetClassName})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onOpenVerifyModal(asset)}
            className="px-3 py-1.5 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-50 transition-colors flex items-center gap-1.5"
          >
            <QrCode className="w-3.5 h-3.5 text-teal-600" />
            Verify
          </button>

          {asset.lifecycleStatus !== 'ASSIGNED' ? (
            <button
              onClick={() => onOpenAssignModal(asset)}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <UserCheck className="w-3.5 h-3.5" />
              Assign Custodian
            </button>
          ) : (
            <button
              onClick={() => onOpenReturnModal(asset)}
              className="px-3 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-semibold hover:bg-amber-700 shadow-xs transition-colors flex items-center gap-1.5"
            >
              <CornerDownLeft className="w-3.5 h-3.5" />
              Return Asset
            </button>
          )}

          <button
            onClick={() => onOpenTransferModal(asset)}
            className="px-3 py-1.5 border border-purple-200 text-purple-700 hover:bg-purple-50 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            Transfer
          </button>

          {asset.lifecycleStatus !== 'RETIRED' && (
            <button
              onClick={handleRetire}
              className="px-3 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold transition-colors"
            >
              Retire Asset
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Core Details + Metadata Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Details & History */}
        <div className="lg:col-span-2 space-y-6">
          {/* General Information Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Identification & Hardware Specifications
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Asset Number:</span>
                <span className="font-mono font-bold text-slate-800">{asset.assetNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Physical Tag:</span>
                <span className="font-mono font-bold text-slate-800">{asset.assetTag}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Manufacturer:</span>
                <span className="font-semibold text-slate-800">{asset.manufacturer || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Model:</span>
                <span className="font-semibold text-slate-800">{asset.model || 'N/A'}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Manufacturer Serial Number:</span>
                <span className="font-mono font-semibold text-slate-800">{asset.serialNumber || 'Not Required / None'}</span>
              </div>
              <div>
                <span className="text-slate-400 block mb-0.5">Barcode Scanned Token (Opaque):</span>
                <span className="font-mono text-[11px] text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                  {asset.barcodeOpaqueToken}
                </span>
              </div>
            </div>

            {asset.customAttributes && Object.keys(asset.customAttributes).length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Configured Hardware Attributes
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {Object.entries(asset.customAttributes).map(([k, v]) => (
                    <div key={k} className="p-2 bg-slate-50 rounded-lg">
                      <span className="text-slate-400 block capitalize">{k}:</span>
                      <span className="font-semibold text-slate-800">{String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Location & Location History */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Physical Location & Placement History
            </h3>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">Current Location:</span>
                <span className="font-bold text-slate-900">{asset.locationName}</span>
                <p className="text-[11px] text-slate-500">
                  Campus: {asset.campusName} · Dept: {asset.departmentName}
                </p>
              </div>
              <button
                onClick={() => onOpenTransferModal(asset)}
                className="text-xs font-semibold text-purple-700 hover:text-purple-900 underline"
              >
                Transfer Location
              </button>
            </div>

            {locationHistories.length > 0 ? (
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Movement History Journal
                </span>
                <div className="space-y-1.5 text-xs">
                  {locationHistories.map((h) => (
                    <div key={h.id} className="p-2.5 bg-white border border-slate-200 rounded-xl flex justify-between items-center">
                      <div>
                        <div className="font-medium text-slate-800">
                          From: <span className="text-slate-500">{h.previousLocationName}</span> → To:{' '}
                          <span className="font-semibold text-slate-900">{h.newLocationName}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {h.effectiveDate} · Reason: {h.reason} ({h.movedByUserName})
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No historical relocations recorded.</p>
            )}
          </div>

          {/* Assignment & Custodian Journal */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Custodian Assignments ({assignments.length})
            </h3>

            {assignments.length > 0 ? (
              <div className="space-y-2">
                {assignments.map((asgn) => (
                  <div
                    key={asgn.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between text-xs"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {asgn.employeeName || asgn.studentName || asgn.departmentName}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {asgn.assigneeType}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Assigned on {asgn.assignedDate} by {asgn.assignedByUserName}
                        {asgn.expectedReturnDate && ` · Due: ${asgn.expectedReturnDate}`}
                      </p>
                      {asgn.notes && <p className="text-[11px] text-slate-600 italic">"{asgn.notes}"</p>}
                    </div>

                    <div className="text-right">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          asgn.status === 'ACTIVE'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {asgn.status}
                      </span>
                      {asgn.returnedDate && (
                        <div className="text-[10px] text-slate-400 mt-1">
                          Returned: {asgn.returnedDate} ({asgn.conditionAtReturn})
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">No custodian assignment history.</p>
            )}
          </div>
        </div>

        {/* Right 1 Col: Status, Condition, Warranty */}
        <div className="space-y-6">
          {/* Status & Condition Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Operational Status
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-1">Lifecycle Status:</span>
                <span
                  className={`inline-block px-2.5 py-1 text-xs font-bold rounded-lg ${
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
              </div>

              <div>
                <span className="text-slate-400 block mb-1">Physical Condition:</span>
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-block px-2.5 py-1 text-xs font-bold rounded-lg ${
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
                  <button
                    onClick={() => setIsUpdatingCondition(!isUpdatingCondition)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline"
                  >
                    {isUpdatingCondition ? 'Cancel' : 'Change Condition'}
                  </button>
                </div>
              </div>

              {isUpdatingCondition && (
                <form onSubmit={handleConditionUpdate} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700">Update Condition</label>
                  <select
                    value={selectedCondition}
                    onChange={(e) => setSelectedCondition(e.target.value as AssetCondition)}
                    className="w-full text-xs rounded-lg border border-slate-200 p-2 bg-white"
                  >
                    <option value="NEW">NEW</option>
                    <option value="GOOD">GOOD</option>
                    <option value="FAIR">FAIR</option>
                    <option value="DAMAGED">DAMAGED</option>
                    <option value="CRITICAL">CRITICAL</option>
                    <option value="UNUSABLE">UNUSABLE</option>
                  </select>
                  <input
                    type="text"
                    value={conditionNotes}
                    onChange={(e) => setConditionNotes(e.target.value)}
                    placeholder="Inspection remarks..."
                    className="w-full text-xs rounded-lg border border-slate-200 p-2"
                  />
                  <button
                    type="submit"
                    className="w-full py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                  >
                    Save Condition
                  </button>
                </form>
              )}

              <div>
                <span className="text-slate-400 block mb-1">Physical Verification:</span>
                <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Verified on {asset.lastVerifiedDate || 'Not Verified'}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">By {asset.lastVerifiedBy}</div>
              </div>
            </div>
          </div>

          {/* Warranty & Acquisition Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2">
              Warranty & Finance Reference
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-slate-400 block mb-0.5">Warranty Status:</span>
                <span
                  className={`inline-block px-2 py-0.5 text-[10px] font-bold rounded-md uppercase ${
                    asset.warrantyStatus === 'ACTIVE'
                      ? 'bg-emerald-100 text-emerald-800'
                      : asset.warrantyStatus === 'EXPIRING'
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {asset.warrantyStatus}
                </span>
                {asset.warrantyEndDate && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    Expires on <span className="font-mono font-semibold">{asset.warrantyEndDate}</span>
                  </p>
                )}
              </div>

              {asset.warrantyProviderReference && (
                <div>
                  <span className="text-slate-400 block mb-0.5">Service Provider:</span>
                  <span className="font-medium text-slate-800">{asset.warrantyProviderReference}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block mb-0.5">Acquisition Date:</span>
                <span className="font-mono text-slate-800">{asset.acquisitionDate}</span>
              </div>

              {asset.acquisitionReference && (
                <div>
                  <span className="text-slate-400 block mb-0.5">Acquisition Reference:</span>
                  <span className="font-mono text-slate-800">{asset.acquisitionReference}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
