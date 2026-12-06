import React from 'react';
import { ClassesSectionsView as AcademicClassesSectionsView } from '../academic/ClassesSectionsView';
import { authService } from '../../services/auth/authService';

export const ClassesSectionsView: React.FC = () => {
  const session = authService.getSession();

  return (
    <div className="space-y-6">
      <AcademicClassesSectionsView session={session!} />
    </div>
  );
};
