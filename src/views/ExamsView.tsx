/**
 * The Great Garden School OS - Exams View (Phase 11A)
 * Canonical entry point for Examination Types, Assessment Structure, and Exam Setup Foundation.
 */

import React from 'react';
import { ExamSetupDashboard } from '../components/exams/ExamSetupDashboard';
import { ExamOperationsDashboard } from '../components/exams/ExamOperationsDashboard';
import { MarksDashboard } from '../components/exams/MarksDashboard';
import { authService } from '../services/auth/authService';
import { UserSession } from '../types/auth';

interface ExamsViewProps {
  session?: UserSession | null;
  initialTab?: 'assessments' | 'exam_types' | 'grading' | 'templates' | 'results' | 'operations' | 'marks' | 'audit';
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
        <p className="font-semibold text-sm">Session required to access examination control center.</p>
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
