import React from 'react';
import { Badge } from './Badge';

export interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const normalized = status.toLowerCase();

  switch (normalized) {
    case 'active':
    case 'paid':
    case 'approved':
    case 'present':
    case 'success':
    case 'synced':
      return <Badge variant="emerald" size={size} dot>{status.toUpperCase()}</Badge>;

    case 'issued':
    case 'pending':
    case 'upcoming':
    case 'partial_paid':
    case 'partially_paid':
    case 'late':
      return <Badge variant="amber" size={size} dot>{status.replace('_', ' ').toUpperCase()}</Badge>;

    case 'absent':
    case 'overdue':
    case 'suspended':
    case 'failed':
    case 'conflict':
    case 'terminated':
      return <Badge variant="rose" size={size} dot>{status.toUpperCase()}</Badge>;

    default:
      return <Badge variant="slate" size={size}>{status.toUpperCase()}</Badge>;
  }
};
