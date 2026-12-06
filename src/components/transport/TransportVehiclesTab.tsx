import React, { useState } from 'react';
import {
  Bus,
  Plus,
  Search,
  Filter,
  ShieldCheck,
  AlertTriangle,
  Calendar,
  FileText,
  Wrench,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronRight,
  Upload,
} from 'lucide-react';
import {
  TransportVehicle,
  VehicleOperationalStatus,
  VehicleType,
  VehicleDocument,
  VehicleInspection,
} from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportVehiclesTabProps {
  vehicles: TransportVehicle[];
  vehicleTypes: VehicleType[];
  onOpenCreateVehicle: () => void;
  onSelectVehicle: (vehicle: TransportVehicle) => void;
  onAddDocument: (vehicleId: string, doc: any) => void;
  onAddInspection: (vehicleId: string, insp: any) => void;
}

export const TransportVehiclesTab: React.FC<TransportVehiclesTabProps> = ({
  vehicles,
  vehicleTypes,
  onOpenCreateVehicle,
  onSelectVehicle,
  onAddDocument,
  onAddInspection,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const filteredVehicles = vehicles.filter((v) => {
    if (statusFilter !== 'ALL' && v.status !== statusFilter) return false;
    if (typeFilter !== 'ALL' && v.vehicleTypeId !== typeFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchFleet = v.fleetNumber.toLowerCase().includes(q);
      const matchPlate = v.registrationNumber.toLowerCase().includes(q);
      const matchMake = v.make.toLowerCase().includes(q);
      const matchModel = v.model.toLowerCase().includes(q);
      if (!matchFleet && !matchPlate && !matchMake && !matchModel) return false;
    }
    return true;
  });

  const getStatusBadge = (status: VehicleOperationalStatus) => {
    switch (status) {
      case 'AVAILABLE':
        return <Badge variant="blue">Available</Badge>;
      case 'IN_SERVICE':
        return <Badge variant="emerald">In Service</Badge>;
      case 'ASSIGNED':
        return <Badge variant="purple">Assigned</Badge>;
      case 'UNDER_INSPECTION':
        return <Badge variant="amber">Under Inspection</Badge>;
      case 'UNDER_MAINTENANCE':
        return <Badge variant="rose">Under Maintenance</Badge>;
      case 'OUT_OF_SERVICE':
      case 'RETIRED':
        return <Badge variant="neutral">{status.replace('_', ' ')}</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  const getDocumentWarningStatus = (vehicle: TransportVehicle) => {
    const today = new Date().toISOString().split('T')[0];
    const soon = new Date();
    soon.setDate(soon.getDate() + 30);
    const soonStr = soon.toISOString().split('T')[0];

    const hasExpired =
      vehicle.registrationExpiryDate < today || vehicle.insuranceExpiryDate < today;
    const hasExpiringSoon =
      vehicle.registrationExpiryDate <= soonStr || vehicle.insuranceExpiryDate <= soonStr;

    if (hasExpired) return { label: 'Expired Docs', variant: 'rose' as const };
    if (hasExpiringSoon) return { label: 'Expiry in 30d', variant: 'amber' as const };
    return { label: 'Docs Current', variant: 'emerald' as const };
  };

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search fleet by bus ID, plate number, make, or model..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter vehicles by status"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="IN_SERVICE">In Service</option>
            <option value="UNDER_INSPECTION">Under Inspection</option>
            <option value="UNDER_MAINTENANCE">Under Maintenance</option>
            <option value="RETIRED">Retired</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter vehicles by vehicle type"
            className="text-xs py-2 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          >
            <option value="ALL">All Vehicle Types</option>
            {vehicleTypes.map((vt) => (
              <option key={vt.id} value={vt.id}>
                {vt.name}
              </option>
            ))}
          </select>
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateVehicle} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Register Fleet Vehicle
        </Button>
      </div>

      {/* Vehicles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredVehicles.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200">
            <Bus className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Vehicles Found</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Register school buses, vans, and shuttles to build your operational fleet.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateVehicle}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Register First Vehicle
            </Button>
          </div>
        ) : (
          filteredVehicles.map((vehicle) => {
            const docStatus = getDocumentWarningStatus(vehicle);

            return (
              <Card
                key={vehicle.id}
                className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white flex flex-col justify-between"
              >
                <CardContent className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Header: Fleet Number, Status, Plate */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded border border-slate-200">
                          {vehicle.fleetNumber}
                        </span>
                        <span className="font-mono text-xs text-slate-500">
                          {vehicle.registrationNumber}
                        </span>
                      </div>
                      {getStatusBadge(vehicle.status)}
                    </div>

                    {/* Make & Model */}
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {vehicle.make} {vehicle.model} ({vehicle.year})
                      </h3>
                      <p className="text-xs text-slate-500">{vehicle.vehicleTypeName}</p>
                    </div>

                    {/* Physical vs Operational Capacity */}
                    <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-500 block text-[11px]">
                          Physical Seats
                        </span>
                        <span className="font-bold text-slate-800">
                          {vehicle.seatingCapacity} seats
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500 block text-[11px]">
                          Safe Operational
                        </span>
                        <span className="font-bold text-emerald-600">
                          {vehicle.operationalCapacity} seats max
                        </span>
                      </div>
                    </div>

                    {/* Features / Equipment Badges */}
                    <div className="flex flex-wrap gap-1">
                      {vehicle.accessibilityFeatures.map((feat) => (
                        <span
                          key={feat}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium capitalize"
                        >
                          {feat.replace(/_/g, ' ')}
                        </span>
                      ))}
                      {vehicle.acAvailable && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                          A/C Equipped
                        </span>
                      )}
                    </div>

                    {/* Safety Inspection and Document Expiry */}
                    <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5 text-slate-400" /> Documents:
                        </span>
                        <Badge variant={docStatus.variant} size="sm">
                          {docStatus.label}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 flex items-center gap-1">
                          <Wrench className="w-3.5 h-3.5 text-slate-400" /> Next Inspection:
                        </span>
                        <span className="font-semibold text-slate-700">
                          {vehicle.nextInspectionDueDate || 'Not Scheduled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {vehicle.documents.length} doc(s) • {vehicle.inspections.length} log(s)
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs h-8"
                      onClick={() => onSelectVehicle(vehicle)}
                    >
                      Fleet Details <ChevronRight className="w-3.5 h-3.5 ml-1" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};
