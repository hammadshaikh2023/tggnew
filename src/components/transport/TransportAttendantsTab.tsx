import React, { useState } from 'react';
import {
  Users,
  Plus,
  Search,
  ShieldCheck,
  CheckCircle2,
  Phone,
  Route,
} from 'lucide-react';
import { TransportAttendantProfile, TransportRoute } from '../../types/transport';
import { Card, CardContent } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface TransportAttendantsTabProps {
  attendants: TransportAttendantProfile[];
  routes: TransportRoute[];
  onOpenCreateAttendant: () => void;
}

export const TransportAttendantsTab: React.FC<TransportAttendantsTabProps> = ({
  attendants,
  routes,
  onOpenCreateAttendant,
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredAttendants = attendants.filter((a) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = a.fullName.toLowerCase().includes(q);
      const matchCode = a.attendantCode.toLowerCase().includes(q);
      const matchPhone = a.phone.includes(q);
      if (!matchName && !matchCode && !matchPhone) return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Control Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative min-w-[240px] flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by attendant name, attendant code, or phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <Button variant="primary" size="sm" onClick={onOpenCreateAttendant} className="h-9">
          <Plus className="w-4 h-4 mr-1.5" />
          Enroll Bus Attendant
        </Button>
      </div>

      {/* Attendants Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredAttendants.length === 0 ? (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-semibold text-slate-700">No Attendants Registered</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Add trained bus monitors and attendants to supervise student safety during transit.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-4 text-xs"
              onClick={onOpenCreateAttendant}
            >
              <Plus className="w-3.5 h-3.5 mr-1" />
              Enroll Attendant
            </Button>
          </div>
        ) : (
          filteredAttendants.map((attendant) => {
            const assignedRoute = routes.find((r) => r.id === attendant.currentAssignedRouteId);

            return (
              <Card
                key={attendant.id}
                className="border-slate-200 shadow-sm hover:border-slate-300 transition-colors bg-white flex flex-col justify-between"
              >
                <CardContent className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-3">
                    {/* Header: Code & Status */}
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                        {attendant.attendantCode}
                      </span>
                      <Badge variant={attendant.status === 'ACTIVE' ? 'emerald' : 'neutral'}>
                        {attendant.status}
                      </Badge>
                    </div>

                    {/* Profile Header */}
                    <div className="flex items-center gap-3">
                      {attendant.avatarUrl ? (
                        <img
                          src={attendant.avatarUrl}
                          alt={attendant.fullName}
                          className="w-11 h-11 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-purple-100 text-purple-800 flex items-center justify-center font-bold">
                          {attendant.fullName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {attendant.fullName}
                        </h3>
                        <p className="text-xs text-slate-500">Student Transit Monitor</p>
                      </div>
                    </div>

                    {/* Safety Certifications */}
                    <div className="space-y-1.5 pt-1">
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                        Safety Qualifications
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {attendant.firstAidCertified && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            First Aid & CPR
                          </span>
                        )}
                        {attendant.childSafetyTrained && (
                          <span className="text-[11px] px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-blue-600" />
                            Child Safety Trained
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Phone & Contact */}
                    <div className="text-xs text-slate-600 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{attendant.phone}</span>
                    </div>
                  </div>

                  {/* Footer: Route Assignment */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Route className="w-3.5 h-3.5 text-slate-400" /> Assigned:
                    </span>
                    <span className="font-semibold text-slate-800">
                      {assignedRoute ? assignedRoute.routeCode : 'Unassigned'}
                    </span>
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
