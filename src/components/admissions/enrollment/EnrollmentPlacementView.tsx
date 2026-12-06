/**
 * The Great Garden School OS - Enrollment Academic Placement View
 * Class, Grade, and Section capacity analysis and enrollment placement coordination.
 */

import React, { useState } from 'react';
import { enrollmentPlacementService } from '../../../services/admissions/enrollmentPlacementService';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { GraduationCap, Users, Building, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface EnrollmentPlacementViewProps {
  campusId?: string;
}

export const EnrollmentPlacementView: React.FC<EnrollmentPlacementViewProps> = ({ campusId }) => {
  const classes = enrollmentPlacementService.getAvailableClasses(campusId);
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id || '');
  const conversions = admissionEnrollmentConversionService.getConversions({ campusId });

  const sections = enrollmentPlacementService.getAvailableSections(selectedClassId);
  const currentClass = classes.find((c) => c.id === selectedClassId);

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Academic Placement & Section Rosters</h1>
          <p className="text-xs text-gray-500 mt-1">
            Monitor target class capacities, section student ratios, and recently converted intake placements.
          </p>
        </div>
      </div>

      {/* Grade Selector Tabs */}
      <div className="flex space-x-2 overflow-x-auto pb-1">
        {classes.map((cls) => (
          <button
            key={cls.id}
            onClick={() => setSelectedClassId(cls.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
              selectedClassId === cls.id
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {cls.name}
          </button>
        ))}
      </div>

      {/* Sections Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sections.length === 0 ? (
          <div className="col-span-3 bg-white p-8 rounded-2xl border border-gray-200 text-center text-gray-400 text-xs">
            No sections configured for this grade level.
          </div>
        ) : (
          sections.map((sec) => {
            const cap = sec.capacity || 30;
            const filled = sec.enrolledCount ?? sec.studentCount ?? 0;
            const percent = Math.min(100, Math.round((filled / cap) * 100));

            return (
              <div key={sec.id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">{sec.name}</h3>
                    <p className="text-[11px] text-gray-500 font-mono">Code: {sec.code}</p>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      filled >= cap
                        ? 'bg-rose-100 text-rose-800'
                        : percent >= 80
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {filled >= cap ? 'FULL' : `${cap - filled} Seats Available`}
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold text-gray-600 mb-1">
                    <span>Enrolled / Capacity</span>
                    <span>
                      {filled} / {cap} ({percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        percent >= 90 ? 'bg-rose-500' : percent >= 75 ? 'bg-amber-500' : 'bg-emerald-600'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                  <span>Room: {sec.roomNumber || 'Main Building'}</span>
                  <span>Next Roll: <strong className="font-mono text-gray-800">{enrollmentPlacementService.generateNextRollNumber('ay_2027_2028', sec.id)}</strong></span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Converted Students placed in this grade */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-5 space-y-3">
        <h2 className="text-sm font-bold text-gray-900">
          Newly Placed Admissions in {currentClass?.name || 'Selected Grade'} ({conversions.filter((c) => c.targetGradeId === selectedClassId || c.targetGradeName === currentClass?.name).length})
        </h2>

        <div className="space-y-2">
          {conversions
            .filter((c) => c.targetGradeId === selectedClassId || c.targetGradeName === currentClass?.name)
            .map((c) => (
              <div
                key={c.id}
                className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-gray-900">{c.applicantName}</span>
                  <span className="font-mono text-emerald-800 text-[11px] ml-2">
                    {c.studentAdmissionNumber}
                  </span>
                  <p className="text-[11px] text-gray-500 mt-0.5">
                    Section: <strong className="text-gray-800">{c.targetSectionName || 'Unassigned'}</strong> • Roll:{' '}
                    <strong className="font-mono text-gray-800">{c.assignedRollNumber || 'N/A'}</strong>
                  </p>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                  Active Enrollment
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
