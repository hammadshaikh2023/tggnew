/**
 * The Great Garden School OS - School Operations Models
 */

export interface BusRoute {
  id: string;
  organizationId: string;
  campusId: string;
  routeNumber: string;
  routeName: string;
  driverName: string;
  driverPhone: string;
  vehicleNumber: string;
  totalStops: number;
  capacity: number;
  assignedStudentsCount: number;
  gpsActive: boolean;
  status: 'active' | 'maintenance' | 'idle';
}

export interface LibraryBook {
  id: string;
  organizationId: string;
  campusId: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  issuedCount: number;
}

export interface MedicalRecord {
  id: string;
  organizationId: string;
  campusId: string;
  studentId: string;
  studentName: string;
  gradeSection: string;
  visitDate: string;
  complaint: string;
  treatmentProvided: string;
  medicationGiven?: string;
  attendedByStaffId: string;
  attendedByStaffName: string;
  parentNotified: boolean;
  outcome: 'returned_to_class' | 'sent_home' | 'hospitalized' | 'resting_in_clinic';
}

export interface HostelRoom {
  id: string;
  organizationId: string;
  campusId: string;
  blockName: string;
  roomNumber: string;
  capacity: number;
  occupiedBeds: number;
  wardenName: string;
  wardenPhone: string;
}
