/**
 * The Great Garden School OS - Professional Development & Training Tab
 * Tracks individual staff growth plans, competencies targeted, and verified in-service training hours.
 */

import React, { useState, useEffect } from 'react';
import { DevelopmentPlan, EmployeeTrainingRecord, TrainingCategory } from '../../../types/hrIntelligence';
import { hrPerformanceService } from '../../../services/hr/hrPerformanceService';
import { employeeService } from '../../../services/hr/employeeService';
import { useAuth } from '../../../context/AuthContext';
import {
  BookOpen,
  GraduationCap,
  Plus,
  CheckCircle2,
  Clock,
  Calendar,
  Building,
  BadgeCheck,
  Search,
  Filter,
} from 'lucide-react';

export const DevelopmentTrainingTab: React.FC = () => {
  const { user } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'PLANS' | 'TRAINING'>('PLANS');
  const [plans, setPlans] = useState<DevelopmentPlan[]>([]);
  const [trainings, setTrainings] = useState<EmployeeTrainingRecord[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('ALL');

  // Modals
  const [isAddPlanOpen, setIsAddPlanOpen] = useState(false);
  const [isAddTrainingOpen, setIsAddTrainingOpen] = useState(false);

  // Form states for Plan
  const allEmployees = employeeService.getAllEmployees();
  const [planEmpId, setPlanEmpId] = useState(allEmployees[0]?.id || '');
  const [planObjective, setPlanObjective] = useState('');
  const [planCompetency, setPlanCompetency] = useState('');
  const [planAction, setPlanAction] = useState('');
  const [planTargetDate, setPlanTargetDate] = useState(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Form states for Training
  const [trainEmpId, setTrainEmpId] = useState(allEmployees[0]?.id || '');
  const [trainTitle, setTrainTitle] = useState('');
  const [trainProvider, setTrainProvider] = useState('');
  const [trainCategory, setTrainCategory] = useState<TrainingCategory>('SAFEGUARDING');
  const [trainHours, setTrainHours] = useState(8);
  const [trainCompDate, setTrainCompDate] = useState(new Date().toISOString().split('T')[0]);
  const [trainExpDate, setTrainExpDate] = useState('');

  const loadData = () => {
    const empId = selectedEmployeeId !== 'ALL' ? selectedEmployeeId : undefined;
    setPlans(hrPerformanceService.getDevelopmentPlans(empId));
    setTrainings(hrPerformanceService.getTrainingRecords(empId));
  };

  useEffect(() => {
    loadData();
    const unsub = hrPerformanceService.subscribe(loadData);
    return unsub;
  }, [selectedEmployeeId]);

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x.id === planEmpId);
    if (!emp) return;

    hrPerformanceService.createDevelopmentPlan(
      {
        employeeId: emp.id,
        objective: planObjective,
        competencyOrSkill: planCompetency,
        actionItem: planAction,
        targetCompletionDate: planTargetDate,
        status: 'PLANNED',
      },
      user
    );

    setIsAddPlanOpen(false);
    setPlanObjective('');
    setPlanCompetency('');
    setPlanAction('');
  };

  const handleCreateTraining = (e: React.FormEvent) => {
    e.preventDefault();
    const emp = allEmployees.find((x) => x.id === trainEmpId);
    if (!emp) return;

    hrPerformanceService.recordTraining(
      {
        employeeId: emp.id,
        trainingTitle: trainTitle,
        provider: trainProvider,
        category: trainCategory,
        durationHours: Number(trainHours),
        completionDate: trainCompDate,
        expiryDate: trainExpDate || undefined,
        status: 'COMPLETED',
        isVerified: true,
      },
      user
    );

    setIsAddTrainingOpen(false);
    setTrainTitle('');
    setTrainProvider('');
  };

  return (
    <div id="development_training_tab" className="space-y-6">
      {/* Sub-Tabs & Actions */}
      <div className="bg-white p-4 rounded-xl border border-stone-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="tab_dev_plans"
            onClick={() => setActiveSubTab('PLANS')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'PLANS'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Development Plans ({plans.length})</span>
          </button>

          <button
            type="button"
            id="tab_trainings"
            onClick={() => setActiveSubTab('TRAINING')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeSubTab === 'TRAINING'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Training & Professional Hours ({trainings.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <select
            id="filter_dev_emp"
            value={selectedEmployeeId}
            onChange={(e) => setSelectedEmployeeId(e.target.value)}
            className="px-3 py-1.5 text-xs bg-stone-50 border border-stone-300 rounded-lg text-stone-800"
          >
            <option value="ALL">All Staff Members</option>
            {allEmployees.map((e) => (
              <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
            ))}
          </select>

          {activeSubTab === 'PLANS' ? (
            <button
              type="button"
              id="btn_add_dev_plan"
              onClick={() => setIsAddPlanOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create Growth Plan</span>
            </button>
          ) : (
            <button
              type="button"
              id="btn_record_training"
              onClick={() => setIsAddTrainingOpen(true)}
              className="px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Record Training</span>
            </button>
          )}
        </div>
      </div>

      {/* 1. Development Plans */}
      {activeSubTab === 'PLANS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {plans.map((p) => {
            const emp = allEmployees.find((e) => e.id === p.employeeId);
            return (
              <div
                key={p.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 uppercase tracking-wider">
                        {p.competencyOrSkill}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 mt-1">{p.objective}</h4>
                    </div>
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-amber-100 text-amber-800">
                      {p.status}
                    </span>
                  </div>

                  <div className="mt-3 text-xs text-stone-600 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                    <span className="font-semibold text-stone-800">Action Plan:</span> {p.actionItem}
                  </div>

                  <div className="mt-2 text-xs text-stone-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-stone-400" />
                    <span>Target Completion: <strong>{p.targetCompletionDate}</strong></span>
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 text-xs text-stone-500">
                  Staff Member: <strong className="text-stone-800">{emp?.fullName || p.employeeId}</strong>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Training Records */}
      {activeSubTab === 'TRAINING' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trainings.map((t) => {
            const emp = allEmployees.find((e) => e.id === t.employeeId);
            return (
              <div
                key={t.id}
                className="bg-white p-5 rounded-xl border border-stone-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 uppercase tracking-wider">
                        {t.category}
                      </span>
                      <h4 className="text-sm font-bold text-stone-900 mt-1">{t.trainingTitle}</h4>
                      <p className="text-xs text-stone-600">{t.provider}</p>
                    </div>
                    {t.isVerified && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        <BadgeCheck className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-stone-600">
                    <div>Hours Accrued: <strong className="text-stone-800">{t.durationHours} hrs</strong></div>
                    <div>Completed: <strong className="text-stone-800">{t.completionDate}</strong></div>
                    {t.expiryDate && (
                      <div className="col-span-2 text-amber-700">Recertification Due: {t.expiryDate}</div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-100 text-xs text-stone-500">
                  Employee: <strong className="text-stone-800">{emp?.fullName || t.employeeId}</strong>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Plan Modal */}
      {isAddPlanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-stone-200 text-xs space-y-3">
            <h3 className="text-base font-bold text-stone-900">Create Development Plan</h3>
            <form onSubmit={handleCreatePlan} className="space-y-3">
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Employee</label>
                <select
                  value={planEmpId}
                  onChange={(e) => setPlanEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                >
                  {allEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Growth Objective</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Differentiated Instruction for Mixed-Ability Cohorts"
                  value={planObjective}
                  onChange={(e) => setPlanObjective(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Competency Focus</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pedagogical Mastery & Inclusive Education"
                  value={planCompetency}
                  onChange={(e) => setPlanCompetency(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Action Item & Training</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Complete Harvard GSE online module on neurodiversity..."
                  value={planAction}
                  onChange={(e) => setPlanAction(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Target Date</label>
                <input
                  type="date"
                  required
                  value={planTargetDate}
                  onChange={(e) => setPlanTargetDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddPlanOpen(false)}
                  className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded-lg font-semibold"
                >
                  Save Plan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Training Modal */}
      {isAddTrainingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-stone-200 text-xs space-y-3">
            <h3 className="text-base font-bold text-stone-900">Record Professional Training</h3>
            <form onSubmit={handleCreateTraining} className="space-y-3">
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Employee</label>
                <select
                  value={trainEmpId}
                  onChange={(e) => setTrainEmpId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                >
                  {allEmployees.map((e) => (
                    <option key={e.id} value={e.id}>{e.fullName} ({e.employeeCode})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Course Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Annual Advanced Child Safeguarding & Duty of Care"
                  value={trainTitle}
                  onChange={(e) => setTrainTitle(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-stone-700 uppercase mb-1">Provider</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Council of International Schools (CIS)"
                  value={trainProvider}
                  onChange={(e) => setTrainProvider(e.target.value)}
                  className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-stone-700 uppercase mb-1">Category</label>
                  <select
                    value={trainCategory}
                    onChange={(e) => setTrainCategory(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                  >
                    <option value="SAFEGUARDING">Safeguarding</option>
                    <option value="FIRST_AID">First Aid & CPR</option>
                    <option value="PEDAGOGY">Pedagogy / Teaching</option>
                    <option value="TECHNOLOGY">Educational Tech</option>
                    <option value="LEADERSHIP">Leadership & Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 uppercase mb-1">Hours</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={trainHours}
                    onChange={(e) => setTrainHours(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-stone-700 uppercase mb-1">Completion Date</label>
                  <input
                    type="date"
                    required
                    value={trainCompDate}
                    onChange={(e) => setTrainCompDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 uppercase mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={trainExpDate}
                    onChange={(e) => setTrainExpDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsAddTrainingOpen(false)}
                  className="px-3 py-1.5 text-stone-600 hover:bg-stone-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-700 text-white rounded-lg font-semibold"
                >
                  Record Training
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
