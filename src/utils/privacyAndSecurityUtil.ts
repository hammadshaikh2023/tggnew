/**
 * The Great Garden School OS - Privacy & Security Utilities
 * Phase 22C: PII masking, secret sanitization, sensitive data redaction,
 * minimum necessary disclosure helpers, and tenant isolation validators.
 */

import { UserSession } from '../types/auth';

/**
 * Masks a National ID or Social Security Number, revealing only the last 4 characters.
 * Example: 'NAT-ID-884920' -> '***-**-4920'
 */
export function maskNationalId(id?: string | null): string {
  if (!id) return '';
  const trimmed = id.trim();
  if (trimmed.length <= 4) return '****';
  const lastFour = trimmed.slice(-4);
  return `***-**-${lastFour}`;
}

/**
 * Masks an email address preserving only the initial character, domain structure.
 * Example: 'amanda.lawrence@gmail.com' -> 'a***e@gmail.com'
 */
export function maskEmail(email?: string | null): string {
  if (!email || !email.includes('@')) return '****@****';
  const [local, domain] = email.split('@');
  if (local.length <= 2) {
    return `${local.charAt(0)}***@${domain}`;
  }
  return `${local.charAt(0)}***${local.charAt(local.length - 1)}@${domain}`;
}

/**
 * Masks phone numbers preserving country prefix and last 4 digits.
 * Example: '+1 (555) 392-1084' -> '+1 (555) ***-1084'
 */
export function maskPhone(phone?: string | null): string {
  if (!phone) return '';
  const trimmed = phone.trim();
  if (trimmed.length <= 6) return '***-***-****';
  const lastFour = trimmed.slice(-4);
  const prefix = trimmed.slice(0, Math.min(6, trimmed.length - 6));
  return `${prefix}***-${lastFour}`;
}

/**
 * Masks bank account or payment card numbers.
 * Example: '1234567890123456' -> '**** **** **** 3456'
 */
export function maskBankAccount(account?: string | null): string {
  if (!account) return '';
  const clean = account.replace(/[\s-]/g, '');
  if (clean.length <= 4) return '****';
  const lastFour = clean.slice(-4);
  return `**** **** **** ${lastFour}`;
}

/**
 * Masks API secret keys and auth tokens.
 * Example: 'sk_live_948f98a3b82193f9a' -> 'sk_live_***...3f9a'
 */
export function maskSecretKey(secret?: string | null): string {
  if (!secret) return '';
  if (secret.length <= 8) return '********';
  const prefix = secret.slice(0, 4);
  const suffix = secret.slice(-4);
  return `${prefix}***...${suffix}`;
}

/**
 * Sensitive field name patterns that must be redacted from audit logs and error dumps.
 */
const SENSITIVE_KEY_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /apikey/i,
  /api_key/i,
  /clientsecret/i,
  /client_secret/i,
  /credential/i,
  /privatekey/i,
  /private_key/i,
  /authorization/i,
  /cvv/i,
  /pin/i,
  /nationalid/i,
  /national_id/i,
  /ssn/i,
  /bankaccount/i,
  /creditcard/i,
];

/**
 * Deep sanitization for audit trails, error messages, and operational logs.
 * Recursively scans objects and replaces sensitive fields with `[REDACTED]`.
 */
export function sanitizeLogPayload(data: any, depth = 0): any {
  if (data === null || data === undefined) return data;
  if (depth > 6) return '[MAX_DEPTH_REACHED]';

  if (typeof data === 'string') {
    // Check if string contains JWT token format
    if (data.startsWith('jwt_') || data.startsWith('eyJh') || data.startsWith('Bearer ')) {
      return maskSecretKey(data);
    }
    return data;
  }

  if (typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeLogPayload(item, depth + 1));
  }

  const cleanObj: Record<string, any> = {};
  for (const [key, val] of Object.entries(data)) {
    const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
    if (isSensitive) {
      if (typeof val === 'string' && val.length > 0) {
        cleanObj[key] = maskSecretKey(val);
      } else {
        cleanObj[key] = '[REDACTED]';
      }
    } else {
      cleanObj[key] = sanitizeLogPayload(val, depth + 1);
    }
  }

  return cleanObj;
}

/**
 * Evaluates whether a session has access to a target organization and campus boundary.
 */
export function validateTenantAccess(
  session: UserSession | null,
  targetOrgId?: string,
  targetCampusId?: string
): { allowed: boolean; reason?: string } {
  if (!session) {
    return { allowed: false, reason: 'Unauthenticated session.' };
  }

  // Super Admin possesses global governance access across all schools
  if (session.activeRole === 'super_admin') {
    return { allowed: true };
  }

  // Organization Isolation Boundary
  if (targetOrgId && targetOrgId !== session.organizationId) {
    return {
      allowed: false,
      reason: `Tenant Boundary Violation: Session organization (${session.organizationId}) does not match target (${targetOrgId}).`,
    };
  }

  // Campus Isolation Boundary
  if (targetCampusId && targetCampusId !== 'all') {
    // Multi-campus executive roles for the organization
    const isMultiCampusOrgExecutive = ['school_admin', 'director', 'board_member'].includes(session.activeRole);
    if (!isMultiCampusOrgExecutive && session.campusId && session.campusId !== targetCampusId) {
      return {
        allowed: false,
        reason: `Campus Boundary Violation: Session campus (${session.campusId}) is not authorized for target campus (${targetCampusId}).`,
      };
    }
  }

  return { allowed: true };
}
