/**
 * The Great Garden School OS - Core Relational Database Entities
 * Corresponds to PostgreSQL DDL with foreign keys, compound indexes, and timestamps.
 */

export interface DbOrganization {
  id: string;
  code: string;
  name: string;
  legal_name: string;
  domain: string;
  logo_url?: string;
  subscription_plan: string;
  features_json: Record<string, boolean>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DbCampus {
  id: string;
  organization_id: string; // Foreign Key -> DbOrganization.id
  code: string;
  name: string;
  short_name: string;
  is_main_campus: boolean;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  capacity: number;
  is_active: boolean;
  created_at: string;
}

export interface DbUser {
  id: string;
  organization_id: string; // Foreign Key -> DbOrganization.id
  campus_id?: string;       // Foreign Key -> DbCampus.id
  email: string;
  password_hash: string;
  full_name: string;
  avatar_url?: string;
  phone?: string;
  primary_role: string;
  is_two_factor_enabled: boolean;
  two_factor_secret?: string;
  failed_login_attempts: number;
  locked_until?: string;
  last_login_at?: string;
  is_active: boolean;
  deleted_at?: string;      // Soft Delete
  created_at: string;
  updated_at: string;
}

export interface DbRole {
  id: string;
  organization_id: string; // Foreign Key -> DbOrganization.id
  code: string;
  name: string;
  description: string;
  is_system_role: boolean;
  created_at: string;
}

export interface DbPermission {
  id: string;
  module: string;
  resource: string;
  action: string;
  description: string;
}

export interface DbRolePermission {
  id: string;
  role_id: string;       // Foreign Key -> DbRole.id
  permission_id: string; // Foreign Key -> DbPermission.id
  scope: string;         // 'all_school' | 'campus' | 'grade' | 'class' | 'own_students' | 'self_only'
  conditions_json?: Record<string, unknown>;
  created_at: string;
}

export interface DbUserRole {
  id: string;
  user_id: string; // Foreign Key -> DbUser.id
  role_id: string; // Foreign Key -> DbRole.id
  campus_id?: string;
  is_primary: boolean;
  assigned_at: string;
}

export interface DbSession {
  id: string;
  user_id: string;         // Foreign Key -> DbUser.id
  organization_id: string; // Foreign Key -> DbOrganization.id
  campus_id?: string;
  token_hash: string;
  refresh_token_hash?: string;
  ip_address: string;
  user_agent: string;
  device_id: string;
  is_revoked: boolean;
  expires_at: string;
  created_at: string;
}

export interface DbAuditLog {
  id: string;
  organization_id: string; // Foreign Key -> DbOrganization.id
  campus_id?: string;
  actor_id: string;        // Foreign Key -> DbUser.id
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  previous_state_json?: Record<string, unknown>;
  new_state_json?: Record<string, unknown>;
  changes_summary?: string;
  ip_address: string;
  user_agent: string;
  status: 'SUCCESS' | 'FAILURE' | 'WARNING';
  created_at: string;
}

export interface DbNotification {
  id: string;
  organization_id: string;
  campus_id?: string;
  recipient_id: string;
  title: string;
  message: string;
  channels_json: string[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  is_read: boolean;
  delivered_at?: string;
  created_at: string;
}

export interface DbSystemSetting {
  id: string;
  organization_id: string;
  campus_id?: string;
  setting_key: string;
  setting_value_json: unknown;
  is_encrypted: boolean;
  updated_by_id: string;
  updated_at: string;
}
