/**
 * The Great Garden School OS - Phase 16C Student Onboarding Dashboard
 * Tracks operational steps following enrollment conversion (portal setup, kit delivery, transport allocation).
 */

import React, { useState, useEffect } from 'react';
import {
  EnrollmentOnboardingChecklist,
  AdmissionEnrollmentConversion,
} from '../../../types/admissions';
import { enrollmentOnboardingService } from '../../../services/admissions/enrollmentOnboardingService';
import { admissionEnrollmentConversionService } from '../../../services/admissions/admissionEnrollmentConversionService';
import { useAuth } from '../../../context/AuthContext';
import {
  CheckCircle2,
  Clock,
  Send,
  CreditCard,
  Bus,
  BookOpen,
  Mail,
  UserCheck,
  FileCheck,
  ShieldCheck,
  Sparkles,
  ChevronRight,
} from 'lucide-react';

interface StudentOnboardingDashboardProps {
  campusId?: string;
}

export const StudentOnboardingDashboard: React.FC<StudentOnboardingDashboardProps> = ({ campusId }) => {
  const { session } = useAuth();
  const [conversions, setConversions] = useState<AdmissionEnrollmentConversion[]>([]);
  const [selectedConversionId, setSelectedConversionId] = useState<string>('');
  const [activeChecklist, setActiveChecklist] = useState<EnrollmentOnboardingChecklist | null>(null);
  const [stepNotes, setStepNotes] = useState<Record<string, string>>({});

  const reloadData = () => {
    const list = admissionEnrollmentConversionService.getConversions({ campusId });
    const completedList = list.filter((c) => c.conversionStatus === 'COMPLETED');
    setConversions(completedList);

    if (completedList.length > 0 && !selectedConversionId) {
      setSelectedConversionId(completedList[0].id);
      loadChecklist(completedList[0].id, completedList[0].studentId || '', completedList[0].applicationId);
    } else if (selectedConversionId) {
      const current = completedList.find((c) => c.id === selectedConversionId);
      if (current) {
        loadChecklist(current.id, current.studentId || '', current.applicationId);
      }
    }
  };

  const loadChecklist = (convId: string, studentId: string, applicationId: string) => {
    let chk = enrollmentOnboardingService.getChecklist(convId);
    if (!chk) {
      chk = enrollmentOnboardingService.createChecklist(convId, studentId, applicationId);
    }
    setActiveChecklist(chk);
  };

  useEffect(() => {
    reloadData();
    const unsub = admissionEnrollmentConversionService.subscribe(reloadData);
    const unsubOnb = enrollmentOnboardingService.subscribe(reloadData);
    return () => {
      unsub();
      unsubOnb();
    };
  }, [campusId]);

  const handleSelectConversion = (conv: AdmissionEnrollmentConversion) => {
    setSelectedConversionId(conv.id);
    loadChecklist(conv.id, conv.studentId || '', conv.applicationId);
  };

  const handleToggleStep = (stepCode: string) => {
    if (!selectedConversionId) return;
    try {
      const notes = stepNotes[stepCode];
      enrollmentOnboardingService.completeStep(selectedConversionId, stepCode, notes, session);
      loadChecklist(
        selectedConversionId,
        activeChecklist?.studentId || '',
        activeChecklist?.applicationId || ''
      );
    } catch (err) {
      alert(`Error updating step: ${(err as Error).message}`);
    }
  };

  const selectedConversion = conversions.find((c) => c.id === selectedConversionId);
  const percentCompleted = activeChecklist
    ? Math.round((activeChecklist.completedCount / activeChecklist.totalCount) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Student Onboarding & Handoff Operations</h1>
          <p className="text-xs text-gray-500 mt-1">
            Track operational readiness post-conversion: account credentials, ID badges, transport routes, and welcome dossiers.
          </p>
        </div>
        <div className="text-xs text-right text-gray-500">
          <span className="font-bold text-emerald-800 text-sm">{conversions.length}</span> Newly Conrolled Students
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Student Selector List */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3">
          <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            Enrolled Students ({conversions.length})
          </h2>

          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {conversions.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">No completed enrollments yet.</p>
            ) : (
              conversions.map((conv) => {
                const chk = enrollmentOnboardingService.getChecklist(conv.id);
                const isSelected = conv.id === selectedConversionId;
                const progress = chk ? Math.round((chk.completedCount / chk.totalCount) * 100) : 0;

                return (
                  <div
                    key={conv.id}
                    onClick={() => handleSelectConversion(conv)}
                    className={`p-3 rounded-xl border text-xs cursor-pointer transition flex items-center justify-between ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/70 shadow-xs'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-gray-900">{conv.applicantName}</p>
                      <p className="text-[11px] text-gray-500 font-mono">
                        {conv.studentAdmissionNumber} • {conv.targetGradeName}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] font-bold text-emerald-800">{progress}%</span>
                      <div className="w-14 bg-gray-200 h-1.5 rounded-full overflow-hidden mt-1">
                        <div
                          className="bg-emerald-600 h-full rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 2 Columns: Onboarding Steps */}
        <div className="lg:col-span-2 space-y-4">
          {selectedConversion && activeChecklist ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
              {/* Student Header */}
              <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-gray-100 gap-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-lg font-bold text-gray-900">{selectedConversion.applicantName}</h2>
                    <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                      {selectedConversion.studentAdmissionNumber}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Grade: <span className="font-medium text-gray-800">{selectedConversion.targetGradeName}</span> •
                    Section:{' '}
                    <span className="font-medium text-gray-800">
                      {selectedConversion.targetSectionName || 'Unassigned'}
                    </span>{' '}
                    • Roll: <span className="font-mono">{selectedConversion.assignedRollNumber || 'N/A'}</span>
                  </p>
                </div>

                <div className="w-full md:w-48 text-right">
                  <div className="flex justify-between text-xs font-semibold text-gray-600 mb-1">
                    <span>Onboarding Progress</span>
                    <span className="text-emerald-700">{percentCompleted}%</span>
                  </div>
                  <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${percentCompleted}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 block">
                    {activeChecklist.completedCount} of {activeChecklist.totalCount} operational tasks finished
                  </span>
                </div>
              </div>

              {/* Steps List */}
              <div className="space-y-3">
                {activeChecklist.steps.map((step) => (
                  <div
                    key={step.id}
                    className={`p-4 rounded-xl border text-xs transition flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                      step.isCompleted
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-start space-x-3">
                      <button
                        onClick={() => !step.isCompleted && handleToggleStep(step.code)}
                        className={`p-1.5 rounded-lg transition mt-0.5 shrink-0 ${
                          step.isCompleted
                            ? 'bg-emerald-600 text-white cursor-default'
                            : 'bg-gray-100 text-gray-400 hover:bg-emerald-100 hover:text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-gray-900">{step.title}</span>
                          <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-mono uppercase">
                            {step.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-600">{step.description}</p>
                        {step.completedAt && (
                          <p className="text-[10px] text-emerald-700">
                            Completed {new Date(step.completedAt).toLocaleDateString()} by{' '}
                            {step.completedByUserName || 'System'}
                          </p>
                        )}
                      </div>
                    </div>

                    {!step.isCompleted && (
                      <div className="flex items-center space-x-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => handleToggleStep(step.code)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition"
                        >
                          Mark Done
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-400">
              <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30 text-emerald-600" />
              <p className="text-sm font-medium">Select an enrolled student on the left to review onboarding.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
