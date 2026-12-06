import React from 'react';
import { SubjectsView as AcademicSubjectsView } from '../academic/SubjectsView';
import { authService } from '../../services/auth/authService';

export const SubjectsView: React.FC = () => {
  const session = authService.getSession();

  return (
    <div className="space-y-6">
      <AcademicSubjectsView session={session!} />
    </div>
  );
};
