import React, { useState } from 'react';
import {
  Bus,
  X,
  FileText,
  Wrench,
  ShieldCheck,
  Upload,
  Calendar,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import {
  TransportVehicle,
  VehicleDocument,
  VehicleInspection,
} from '../../types/transport';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface VehicleDetailsModalProps {
  vehicle: TransportVehicle;
  onClose: () => void;
  onAddDocument: (doc: Omit<VehicleDocument, 'id' | 'vehicleId' | 'uploadedBy' | 'uploadedByName' | 'uploadedAt'>) => void;
  onAddInspection: (insp: Omit<VehicleInspection, 'id' | 'vehicleId' | 'conductedBy' | 'createdAt'>) => void;
  onUpdateStatus: (newStatus: TransportVehicle['status']) => void;
}

export const VehicleDetailsModal: React.FC<VehicleDetailsModalProps> = ({
  vehicle,
  onClose,
  onAddDocument,
  onAddInspection,
  onUpdateStatus,
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'documents' | 'inspections'>('info');
  const [isAddingDoc, setIsAddingDoc] = useState(false);
  const [isAddingInsp, setIsAddingInsp] = useState(false);

  // New Document State
  const [docType, setDocType] = useState<VehicleDocument['documentType']>('registration');
  const [docNumber, setDocNumber] = useState('');
  const [docAuthority, setDocAuthority] = useState('');
  const [docExpiry, setDocExpiry] = useState('');
  const [docFileName, setDocFileName] = useState('');

  // New Inspection State
  const [inspType, setInspType] = useState<VehicleInspection['inspectionType']>('routine_quarterly');
  const [inspInspector, setInspInspector] = useState('');
  const [inspResult, setInspResult] = useState<VehicleInspection['result']>('PASS');
  const [inspNextDue, setInspNextDue] = useState('');
  const [inspNotes, setInspNotes] = useState('');

  const handleCreateDocument = () => {
    if (!docNumber.trim() || !docExpiry) return;
    onAddDocument({
      documentType: docType,
      documentNumber: docNumber.trim(),
      issuingAuthority: docAuthority.trim() || 'Department of Transportation',
      issueDate: new Date().toISOString().split('T')[0],
      expiryDate: docExpiry,
      fileName: docFileName.trim() || `${docType}_${vehicle.fleetNumber}.pdf`,
      fileSize: 1024000,
      status: 'valid',
    });
    setIsAddingDoc(false);
    setDocNumber('');
    setDocExpiry('');
    setDocFileName('');
  };

  const handleCreateInspection = () => {
    if (!inspInspector.trim() || !inspNextDue) return;
    onAddInspection({
      inspectionDate: new Date().toISOString().split('T')[0],
      inspectorName: inspInspector.trim(),
      inspectionType: inspType,
      result: inspResult,
      checklist: [
        { item: 'Brake System Integrity', category: 'Mechanical', passed: inspResult !== 'FAIL' },
        { item: 'Child Safety Belts and Harnesses', category: 'Safety', passed: true },
        { item: 'Emergency Exit Operation', category: 'Safety', passed: true },
        { item: 'Fire Extinguisher & First Aid Kit', category: 'Safety', passed: true },
      ],
      nextDueDate: inspNextDue,
      notes: inspNotes.trim() || undefined,
      status: 'completed',
    });
    setIsAddingInsp(false);
    setInspInspector('');
    setInspNextDue('');
    setInspNotes('');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
              <Bus className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                  {vehicle.fleetNumber}
                </span>
                <span className="font-mono text-xs text-slate-500">
                  {vehicle.registrationNumber}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                {vehicle.make} {vehicle.model} ({vehicle.year})
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-200 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center px-5 border-b border-slate-200 text-xs font-medium bg-white">
          <button
            onClick={() => setActiveTab('info')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'info'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            Vehicle Specifications
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'documents'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Compliance Documents ({vehicle.documents.length})
          </button>
          <button
            onClick={() => setActiveTab('inspections')}
            className={`py-3 px-3 border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'inspections'
                ? 'border-emerald-600 text-emerald-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Inspection Logs ({vehicle.inspections.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {activeTab === 'info' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
                <div>
                  <span className="text-slate-500 block">Status</span>
                  <span className="font-bold text-slate-900 uppercase">
                    {vehicle.status.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Vehicle Type</span>
                  <span className="font-bold text-slate-900">{vehicle.vehicleTypeName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Physical Seats</span>
                  <span className="font-bold text-slate-900">{vehicle.seatingCapacity}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Safe Capacity</span>
                  <span className="font-bold text-emerald-600">{vehicle.operationalCapacity}</span>
                </div>
              </div>

              {/* Status Updater */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="font-bold text-slate-800 block">
                  Change Operational Status
                </span>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      'AVAILABLE',
                      'IN_SERVICE',
                      'UNDER_INSPECTION',
                      'UNDER_MAINTENANCE',
                      'RETIRED',
                    ] as const
                  ).map((st) => (
                    <button
                      key={st}
                      onClick={() => onUpdateStatus(st)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                        vehicle.status === st
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Equipment Checklist */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="font-bold text-slate-800 block">
                  Safety Equipment & Features
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {vehicle.accessibilityFeatures.map((feat) => (
                    <div
                      key={feat}
                      className="p-2 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-100 flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="capitalize">{feat.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                  {vehicle.acAvailable && (
                    <div className="p-2 rounded-lg bg-blue-50 text-blue-800 border border-blue-100 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Air Conditioning</span>
                    </div>
                  )}
                  {vehicle.speedGovernorInstalled && (
                    <div className="p-2 rounded-lg bg-purple-50 text-purple-800 border border-purple-100 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                      <span>Speed Governor</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900">Compliance & Regulatory Documents</h4>
                {!isAddingDoc && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-8"
                    onClick={() => setIsAddingDoc(true)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Upload Document
                  </Button>
                )}
              </div>

              {isAddingDoc && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
                  <h5 className="font-bold text-emerald-900">Upload New Compliance Document</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1">Document Type</label>
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as any)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="registration">Registration Certificate</option>
                        <option value="insurance">Comprehensive Insurance Policy</option>
                        <option value="fitness_certificate">Fitness Certificate</option>
                        <option value="road_permit">Commercial Road Permit</option>
                        <option value="pollution_check">Emission/Pollution Check</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Document / Policy #</label>
                      <input
                        type="text"
                        value={docNumber}
                        onChange={(e) => setDocNumber(e.target.value)}
                        placeholder="e.g. POL-884920"
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Issuing Authority</label>
                      <input
                        type="text"
                        value={docAuthority}
                        onChange={(e) => setDocAuthority(e.target.value)}
                        placeholder="e.g. State DMV / Insurer"
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={docExpiry}
                        onChange={(e) => setDocExpiry(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-8"
                      onClick={() => setIsAddingDoc(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      className="text-xs h-8"
                      onClick={handleCreateDocument}
                      disabled={!docNumber || !docExpiry}
                    >
                      Save Document
                    </Button>
                  </div>
                </div>
              )}

              {/* Document List */}
              <div className="space-y-2">
                {vehicle.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 capitalize">
                            {doc.documentType.replace('_', ' ')}
                          </span>
                          <span className="text-slate-400 font-mono text-[11px]">
                            {doc.documentNumber}
                          </span>
                        </div>
                        <span className="text-slate-500 text-[11px] block">
                          Expires: {doc.expiryDate} • Authority: {doc.issuingAuthority}
                        </span>
                      </div>
                    </div>
                    <Badge variant={doc.status === 'valid' ? 'emerald' : 'amber'}>
                      {doc.status.replace('_', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'inspections' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900">Fleet Safety Inspection History</h4>
                {!isAddingInsp && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-xs h-8"
                    onClick={() => setIsAddingInsp(true)}
                  >
                    <Plus className="w-3.5 h-3.5 mr-1" /> Log Inspection
                  </Button>
                )}
              </div>

              {isAddingInsp && (
                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50 space-y-3">
                  <h5 className="font-bold text-emerald-900">Record Vehicle Safety Inspection</h5>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-600 mb-1">Inspection Type</label>
                      <select
                        value={inspType}
                        onChange={(e) => setInspType(e.target.value as any)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="routine_quarterly">Routine Quarterly</option>
                        <option value="pre_trip_daily">Pre-Trip Daily</option>
                        <option value="annual_statutory">Annual Statutory / DOT</option>
                        <option value="post_maintenance">Post-Maintenance Clearance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Inspector / Technician</label>
                      <input
                        type="text"
                        value={inspInspector}
                        onChange={(e) => setInspInspector(e.target.value)}
                        placeholder="e.g. Master Tech Vance"
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Result</label>
                      <select
                        value={inspResult}
                        onChange={(e) => setInspResult(e.target.value as any)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="PASS">PASS (Certified)</option>
                        <option value="PASS_WITH_NOTES">PASS WITH NOTES</option>
                        <option value="FAIL">FAIL (Remove from Service)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-slate-600 mb-1">Next Inspection Due</label>
                      <input
                        type="date"
                        value={inspNextDue}
                        onChange={(e) => setInspNextDue(e.target.value)}
                        className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-slate-600 mb-1">Inspection Notes</label>
                    <textarea
                      rows={2}
                      value={inspNotes}
                      onChange={(e) => setInspNotes(e.target.value)}
                      placeholder="e.g. Brake linings inspected, safety door latch tested."
                      className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-8"
                      onClick={() => setIsAddingInsp(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      className="text-xs h-8"
                      onClick={handleCreateInspection}
                      disabled={!inspInspector || !inspNextDue}
                    >
                      Log Record
                    </Button>
                  </div>
                </div>
              )}

              {/* Inspection Logs List */}
              <div className="space-y-3">
                {vehicle.inspections.map((insp) => (
                  <div
                    key={insp.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 capitalize">
                          {insp.inspectionType.replace('_', ' ')}
                        </span>
                        <span className="text-slate-400 text-[11px]">• {insp.inspectionDate}</span>
                      </div>
                      <Badge
                        variant={
                          insp.result === 'PASS'
                            ? 'emerald'
                            : insp.result === 'FAIL'
                            ? 'rose'
                            : 'amber'
                        }
                      >
                        {insp.result}
                      </Badge>
                    </div>
                    <p className="text-slate-600">{insp.notes || 'Routine check completed.'}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100">
                      <span>Inspector: {insp.inspectorName}</span>
                      <span>Next Due: {insp.nextDueDate}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end">
          <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};
