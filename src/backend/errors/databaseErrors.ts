/**
 * The Great Garden School OS - Backend Error Definitions
 * Phase 22G-F: Fail-Closed Persistence & Security Error Classes
 */

export class DatabaseUnavailableError extends Error {
  public code = 'DATABASE_UNAVAILABLE';
  public statusCode = 503;
  public status = 503;

  constructor(message: string = 'Authoritative database storage is temporarily unavailable. Operation rejected.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

export class TenantIsolationViolationError extends Error {
  public code = 'TENANT_BOUNDARY_VIOLATION';
  public statusCode = 403;

  constructor(message: string = 'Forbidden: Cross-organization or cross-tenant access is strictly prohibited.') {
    super(message);
    this.name = 'TenantIsolationViolationError';
  }
}

export class CampusBoundaryViolationError extends Error {
  public code = 'CAMPUS_BOUNDARY_VIOLATION';
  public statusCode = 403;

  constructor(message: string = 'Forbidden: Access to this campus is not permitted for your active role.') {
    super(message);
    this.name = 'CampusBoundaryViolationError';
  }
}

export class InvalidSessionError extends Error {
  public code = 'UNAUTHORIZED';
  public statusCode = 401;

  constructor(message: string = 'Authentication required. Missing, invalid, or expired session token.') {
    super(message);
    this.name = 'InvalidSessionError';
  }
}

export class ForbiddenRoleError extends Error {
  public code = 'FORBIDDEN_ROLE';
  public statusCode = 403;

  constructor(message: string = 'Forbidden: Active role lacks required permissions for this resource.') {
    super(message);
    this.name = 'ForbiddenRoleError';
  }
}
