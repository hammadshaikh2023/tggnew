/**
 * The Great Garden School OS - Shared Schema Validation Layer
 * Used for both Client-Side UX validation and Server-Side Security enforcement.
 */

export interface ValidationResult<T = unknown> {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
}

/**
 * Validates Email addresses with RFC-compliant regex
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
}

/**
 * Validates Password strength (Minimum 8 chars, 1 number or special char)
 */
export function isValidPassword(password: string): { isValid: boolean; message?: string } {
  if (!password || password.length < 8) {
    return { isValid: false, message: 'Password must be at least 8 characters long.' };
  }
  if (!/\d/.test(password) && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return { isValid: false, message: 'Password must include at least one number or special character.' };
  }
  return { isValid: true };
}

/**
 * Authentication Credentials Validation Schema
 */
export function validateLoginPayload(payload: {
  email?: string;
  password?: string;
}): ValidationResult<{ email: string; password: string }> {
  const errors: Record<string, string> = {};

  if (!payload.email || !payload.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(payload.email)) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!payload.password || !payload.password.trim()) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      email: payload.email!.trim().toLowerCase(),
      password: payload.password!,
    },
  };
}

/**
 * 2FA OTP Token Validation Schema
 */
export function validateTwoFactorOtp(token: string): ValidationResult<{ token: string }> {
  const clean = token.trim().replace(/\s+/g, '');
  if (!clean || clean.length !== 6 || !/^\d{6}$/.test(clean)) {
    return {
      success: false,
      errors: { token: 'Two-factor authentication code must be a 6-digit number.' },
    };
  }
  return { success: true, data: { token: clean } };
}

/**
 * Password Reset Validation Schema
 */
export function validatePasswordReset(payload: {
  password?: string;
  confirmPassword?: string;
}): ValidationResult<{ password: string }> {
  const errors: Record<string, string> = {};

  const passCheck = isValidPassword(payload.password || '');
  if (!passCheck.isValid) {
    errors.password = passCheck.message || 'Invalid password.';
  }

  if (payload.password !== payload.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: { password: payload.password! } };
}

/**
 * Student Enrollment Validation Schema
 */
export function validateStudentProfile(payload: Record<string, any>): ValidationResult {
  const errors: Record<string, string> = {};

  if (!payload.firstName || !payload.firstName.trim()) errors.firstName = 'First name is required.';
  if (!payload.lastName || !payload.lastName.trim()) errors.lastName = 'Last name is required.';
  if (!payload.gradeId) errors.gradeId = 'Grade selection is required.';
  if (!payload.sectionId) errors.sectionId = 'Section selection is required.';
  if (!payload.dateOfBirth) errors.dateOfBirth = 'Date of birth is required.';

  if (!payload.parentDetails?.primaryGuardianName) {
    errors['parentDetails.primaryGuardianName'] = 'Guardian name is required.';
  }
  if (!payload.parentDetails?.phone) {
    errors['parentDetails.phone'] = 'Guardian phone is required.';
  }
  if (payload.parentDetails?.email && !isValidEmail(payload.parentDetails.email)) {
    errors['parentDetails.email'] = 'Guardian email must be valid.';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: payload };
}

/**
 * Custom Role Creation Validation Schema
 */
export function validateCustomRole(payload: {
  name?: string;
  description?: string;
  scope?: string;
  permissions?: string[];
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!payload.name || payload.name.trim().length < 3) {
    errors.name = 'Role title must be at least 3 characters.';
  }
  if (!payload.scope) {
    errors.scope = 'Delegated scope must be specified.';
  }
  if (!payload.permissions || payload.permissions.length === 0) {
    errors.permissions = 'At least one module permission must be granted.';
  }

  if (Object.keys(errors).length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: payload };
}
