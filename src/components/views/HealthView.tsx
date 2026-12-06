import React from 'react';
import { UserSession } from '../../types/auth';
import { HealthHub, HealthTabId } from '../health/HealthHub';

interface HealthViewProps {
  session?: UserSession | null;
  initialTab?: HealthTabId;
}

export const HealthView: React.FC<HealthViewProps> = ({
  session = null,
  initialTab = 'dashboard',
}) => {
  return <HealthHub session={session} initialTab={initialTab} />;
};
