import React from 'react';
import { RoleType } from '../../types/auth';
import { SYSTEM_ROLES } from '../../config/roles.config';
import { Badge } from './Badge';

export interface RoleBadgeProps {
  role: RoleType;
  customName?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({ role, customName, size = 'sm' }) => {
  const roleDef = SYSTEM_ROLES[role] || SYSTEM_ROLES.custom;
  const label = customName || roleDef?.name || role;
  const variant = roleDef?.badgeVariant || 'slate';

  return (
    <Badge variant={variant} size={size} dot>
      {label}
    </Badge>
  );
};
