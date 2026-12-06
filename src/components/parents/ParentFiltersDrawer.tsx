import React from 'react';
import { X, Filter, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';
import { ParentFilterParams, ParentRelationshipType, ParentAccountStatus, CommunicationChannelPreference } from '../../types/parent';

interface ParentFiltersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: ParentFilterParams;
  onChange: (updated: Partial<ParentFilterParams>) => void;
  onReset: () => void;
}

export const ParentFiltersDrawer: React.FC<ParentFiltersDrawerProps> = ({
  isOpen,
  onClose,
  filters,
  onChange,
  onReset,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-xs" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-sm bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-sm">Advanced Guardian Filters</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Filter Controls */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Campus Assignment</label>
              <select
                value={filters.campusId || 'all'}
                onChange={(e) => onChange({ campusId: e.target.value, page: 1 })}
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="all">All Campuses</option>
                <option value="campus_tgg_main">Main Campus (Grades 6–12)</option>
                <option value="campus_tgg_junior">Junior Campus (Grades K–5)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Account Status</label>
              <select
                value={filters.accountStatus || 'all'}
                onChange={(e) =>
                  onChange({ accountStatus: e.target.value as ParentAccountStatus | 'all', page: 1 })
                }
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="all">All Account Statuses</option>
                <option value="Active">Active Portal Access</option>
                <option value="Pending">Pending Verification</option>
                <option value="Inactive">Inactive / Graduated</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Primary Relationship</label>
              <select
                value={filters.relationship || 'all'}
                onChange={(e) =>
                  onChange({ relationship: e.target.value as ParentRelationshipType | 'all', page: 1 })
                }
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="all">All Relationships</option>
                <option value="Mother">Mother</option>
                <option value="Father">Father</option>
                <option value="Legal Guardian">Legal Guardian</option>
                <option value="Grandparent">Grandparent</option>
                <option value="Uncle/Aunt">Uncle / Aunt</option>
                <option value="Foster Parent">Foster Parent</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Enrolled Child Class / Grade</label>
              <select
                value={filters.childClass || 'all'}
                onChange={(e) => onChange({ childClass: e.target.value, page: 1 })}
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="all">All Grades</option>
                <option value="Grade 8">Grade 8</option>
                <option value="Grade 9">Grade 9</option>
                <option value="Grade 10">Grade 10</option>
                <option value="Grade 11">Grade 11</option>
                <option value="Grade 12">Grade 12</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Communication Channel</label>
              <select
                value={filters.communicationPreference || 'all'}
                onChange={(e) =>
                  onChange({
                    communicationPreference: e.target.value as CommunicationChannelPreference | 'all',
                    page: 1,
                  })
                }
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 outline-none text-slate-800"
              >
                <option value="all">All Delivery Channels</option>
                <option value="in_app">In-App Portal</option>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
              </select>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-slate-200 flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={onReset}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              Reset
            </Button>
            <Button variant="primary" size="sm" onClick={onClose}>
              Apply Filters
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
