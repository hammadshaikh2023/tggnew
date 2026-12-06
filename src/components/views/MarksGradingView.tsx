import React from 'react';
import { MarksDashboard } from '../exams/MarksDashboard';
import { authService } from '../../services/auth/authService';
import { UserSession } from '../../types/auth';

interface MarksGradingViewProps {
  session?: UserSession | null;
}

export const MarksGradingView: React.FC<MarksGradingViewProps> = ({ session: propSession }) => {
  const activeSession = propSession || authService.getSession();

  if (!activeSession) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
        <p className="font-semibold text-sm">Session required to access Marks & Grading Engine.</p>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <MarksDashboard session={activeSession} />
    </div>
  );
};
