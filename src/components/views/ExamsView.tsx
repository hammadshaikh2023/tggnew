import React from 'react';
import { ExamSetupDashboard } from '../exams/ExamSetupDashboard';
import { ExamOperationsDashboard } from '../exams/ExamOperationsDashboard';
import { MarksDashboard } from '../exams/MarksDashboard';
import { authService } from '../../services/auth/authService';
import { UserSession } from '../../types/auth';

export interface ExamsViewProps {
  session?: UserSession | null;
  initialTab?: 'assessments' | 'exam_types' | 'grading' | 'templates' | 'results' | 'audit' | 'operations' | 'marks';
  onNavigate?: (path: string) => void;
}

export const ExamsView: React.FC<ExamsViewProps> = ({
  session: propSession,
  initialTab = 'assessments',
  onNavigate,
}) => {
  const activeSession = propSession || authService.getSession();

  if (!activeSession) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
        <p className="font-semibold text-sm">Session required to access examinations.</p>
      </div>
    );
  }

  if (initialTab === 'operations') {
    return (
      <div className="animate-in fade-in duration-200">
        <ExamOperationsDashboard session={activeSession} />
      </div>
    );
  }

  if (initialTab === 'marks') {
    return (
      <div className="animate-in fade-in duration-200">
        <MarksDashboard session={activeSession} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <ExamSetupDashboard session={activeSession} initialTab={initialTab} onNavigate={onNavigate} />
    </div>
  );
};
