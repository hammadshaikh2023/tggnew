/**
 * The Great Garden School OS - Phase 12A
 * Fee Structure & Student Billing Foundation Hub
 */

import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Users,
  Layers,
  Award,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { FeeStructuresTab } from './FeeStructuresTab';
import { StudentFeePlansTab } from './StudentFeePlansTab';
import { FeeTypesTab } from './FeeTypesTab';
import { DiscountsScholarshipsTab } from './DiscountsScholarshipsTab';
import { FinanceSettingsTab } from './FinanceSettingsTab';
import { UserSession } from '../../types/auth';

export type FinanceHubTab =
  | 'structures'
  | 'student_plans'
  | 'fee_types'
  | 'discounts_scholarships'
  | 'settings';

interface FeeStructureHubProps {
  session?: UserSession | null;
  initialTab?: FinanceHubTab;
}

export const FeeStructureHub: React.FC<FeeStructureHubProps> = ({
  session,
  initialTab = 'structures',
}) => {
  const [activeTab, setActiveTab] = useState<FinanceHubTab>(initialTab);

  return (
    <div className="space-y-6">
      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('structures')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'structures'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Fee Structures & Pricing</span>
        </button>

        <button
          onClick={() => setActiveTab('student_plans')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'student_plans'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Student Fee Plans</span>
        </button>

        <button
          onClick={() => setActiveTab('fee_types')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'fee_types'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Fee Heads & Categories</span>
        </button>

        <button
          onClick={() => setActiveTab('discounts_scholarships')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'discounts_scholarships'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Discounts & Sibling Policy</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'settings'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Currency & Policies</span>
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'structures' && <FeeStructuresTab session={session} />}
      {activeTab === 'student_plans' && <StudentFeePlansTab session={session} />}
      {activeTab === 'fee_types' && <FeeTypesTab session={session} />}
      {activeTab === 'discounts_scholarships' && <DiscountsScholarshipsTab session={session} />}
      {activeTab === 'settings' && <FinanceSettingsTab session={session} />}
    </div>
  );
};
