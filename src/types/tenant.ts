/**
 * The Great Garden School OS - Multi-Tenant Architecture Types
 */

export interface Organization {
  id: string;
  code: string; // e.g. "TGG"
  name: string; // "The Great Garden"
  legalName: string;
  domain: string;
  logoUrl: string;
  faviconUrl?: string;
  theme: {
    primaryColor: string;
    accentColor: string;
    fontFamily: string;
    mode: 'light' | 'dark' | 'system';
  };
  contactEmail: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subscriptionPlan: 'enterprise_growth' | 'enterprise_multi_campus' | 'enterprise_global';
  featuresEnabled: {
    pwaOffline: boolean;
    geminiAi: boolean;
    biometricAttendance: boolean;
    gpsTransportTracking: boolean;
    multiCurrencyFees: boolean;
    whatsappNotifications: boolean;
    twoFactorAuth: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Campus {
  id: string;
  organizationId: string;
  code: string; // "TGG-MAIN", "TGG-JUNIOR"
  name: string; // "The Great Garden - Main Campus"
  shortName: string;
  isMainCampus: boolean;
  address: string;
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  principalName: string;
  activeAcademicYearId: string;
  status: 'active' | 'inactive';
  capacity: number;
  currentEnrollment: number;
}

export interface AcademicYear {
  id: string;
  organizationId: string;
  campusId?: string;
  name: string; // "2026-2027"
  code: string; // "AY-2026-2027"
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  terms: AcademicTerm[];
  status: 'active' | 'upcoming' | 'archived';
}

export interface AcademicTerm {
  id: string;
  academicYearId: string;
  name: string; // "Term 1 - Fall", "Term 2 - Spring", "Term 3 - Summer"
  code: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  examinationPeriod?: {
    startDate: string;
    endDate: string;
  };
}
