/**
 * The Great Garden School OS - Library Management View (Phase 14A)
 * Connects to the complete Library Foundation system (Catalog, Physical Copies,
 * Members & Cards, Multi-Campus Branches, Shelf Stacks, Transfers, and Audit System).
 */

import React from 'react';
import { LibraryDashboard } from '../library/LibraryDashboard';
import { authService } from '../../services/auth/authService';
import { UserSession } from '../../types/auth';

interface LibraryViewProps {
  session?: UserSession | null;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ session }) => {
  const currentSession = session || authService.getSession();

  return <LibraryDashboard session={currentSession} />;
};
