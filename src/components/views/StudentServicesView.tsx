import React from 'react';
import { UserSession } from '../../types/auth';
import { StudentServicesHub, StudentServicesTabId } from '../studentServices/StudentServicesHub';

interface StudentServicesViewProps {
  session?: UserSession | null;
  initialTab?: StudentServicesTabId;
}

export const StudentServicesView: React.FC<StudentServicesViewProps> = ({
  session = null,
  initialTab = 'dashboard',
}) => {
  return <StudentServicesHub session={session} initialTab={initialTab} />;
};
