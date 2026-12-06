import React from 'react';
import { ExamOperationsDashboard } from '../exams/ExamOperationsDashboard';
import { authService } from '../../services/auth/authService';
import { UserSession } from '../../types/auth';

interface ExamOperationsViewProps {
  session?: UserSession | null;
  initialAssessmentId?: string;
}

export const ExamOperationsView: React.FC<ExamOperationsViewProps> = ({
  session: propSession,
  initialAssessmentId,
}) => {
  const activeSession = propSession || authService.getSession();

  if (!activeSession) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
        <p className="font-semibold text-sm">Session required to access Exam Operations & Hall Scheduling.</p>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <ExamOperationsDashboard session={activeSession} initialAssessmentId={initialAssessmentId} />
    </div>
  );
};
