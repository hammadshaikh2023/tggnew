/**
 * The Great Garden School OS - Transport & Fleet Management View (Phase 13A)
 * Canonical entry point for Routes, Stops, Fleet Vehicles, Drivers, Attendants & Transport Config.
 */

import React from 'react';
import { TransportManagement } from '../transport/TransportManagement';

export const TransportView: React.FC = () => {
  return (
    <div className="animate-in fade-in duration-200">
      <TransportManagement />
    </div>
  );
};
