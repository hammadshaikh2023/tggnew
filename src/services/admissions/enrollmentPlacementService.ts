/**
 * The Great Garden School OS - Phase 16C Enrollment Placement Service
 * Validates and coordinates academic placement into target Academic Year, Grade/Class,
 * Section, and collision-safe Roll Number assignment.
 */

import { academicYearService } from '../academic/academicYearService';
import { classSectionService } from '../academic/classSectionService';
import { studentEnrollmentService } from '../students/studentEnrollmentService';
import { AcademicYearModel, ClassModel, SectionModel } from '../../types/academic';

export interface PlacementValidationResult {
  valid: boolean;
  academicYear?: AcademicYearModel;
  classModel?: ClassModel;
  sectionModel?: SectionModel;
  suggestedRollNumber?: string;
  errors: string[];
}

export class EnrollmentPlacementService {
  private static instance: EnrollmentPlacementService;

  private constructor() {}

  public static getInstance(): EnrollmentPlacementService {
    if (!EnrollmentPlacementService.instance) {
      EnrollmentPlacementService.instance = new EnrollmentPlacementService();
    }
    return EnrollmentPlacementService.instance;
  }

  public getAvailableAcademicYears(): AcademicYearModel[] {
    return academicYearService.getAllAcademicYears();
  }

  public getAvailableClasses(campusId?: string): ClassModel[] {
    return classSectionService.getClasses(campusId);
  }

  public getAvailableSections(classId?: string): SectionModel[] {
    if (!classId) return [];
    return classSectionService.getSections({ classId });
  }

  /**
   * Suggests next sequential roll number for a section without collisions.
   */
  public generateNextRollNumber(
    academicYearId: string,
    sectionId: string
  ): string {
    const section = classSectionService.getSectionById(sectionId);
    const prefix = section ? (section.code || section.name.split(' ')[0] || 'SEC') : 'STD';

    // Query active enrollments for this section in the academic year
    const existingEnrollments = studentEnrollmentService.getEnrollments({
      academicYearId,
      sectionId,
      status: 'active',
      pageSize: 500,
    }).enrollments || [];

    let candidateNumber = existingEnrollments.length + 1;
    let candidateRoll = `${prefix}-${String(candidateNumber).padStart(2, '0')}`;

    // Ensure no collision
    while (existingEnrollments.some((e) => e.rollNumber.toLowerCase() === candidateRoll.toLowerCase())) {
      candidateNumber++;
      candidateRoll = `${prefix}-${String(candidateNumber).padStart(2, '0')}`;
    }

    return candidateRoll;
  }

  /**
   * Validate whether a placement configuration is legally executable.
   */
  public validatePlacement(
    academicYearId: string,
    classId: string,
    sectionId?: string,
    customRollNumber?: string
  ): PlacementValidationResult {
    const errors: string[] = [];

    const academicYear = academicYearService.getAcademicYearById(academicYearId);
    if (!academicYear) {
      errors.push(`Specified Academic Year (${academicYearId}) not found.`);
    }

    const classModel = classSectionService.getClassById(classId);
    if (!classModel) {
      errors.push(`Specified Grade/Class (${classId}) not found.`);
    }

    let sectionModel: SectionModel | undefined;
    let suggestedRollNumber = customRollNumber;

    if (sectionId) {
      sectionModel = classSectionService.getSectionById(sectionId);
      if (!sectionModel) {
        errors.push(`Specified Section (${sectionId}) not found.`);
      } else {
        // Check capacity
        const enrolled = sectionModel.enrolledCount ?? sectionModel.studentCount ?? 0;
        if (sectionModel.capacity && enrolled >= sectionModel.capacity) {
          // Warning/notice
          errors.push(`Section ${sectionModel.name} has reached full capacity (${sectionModel.capacity} students).`);
        }

        if (!suggestedRollNumber) {
          suggestedRollNumber = this.generateNextRollNumber(academicYearId, sectionId);
        } else {
          // Validate uniqueness of provided roll number
          const existingCollision = (studentEnrollmentService.getEnrollments({
            academicYearId,
            sectionId,
            status: 'active',
            pageSize: 500,
          }).enrollments || []).find((e) => e.rollNumber.toLowerCase() === suggestedRollNumber!.toLowerCase());

          if (existingCollision) {
            errors.push(`Roll number ${suggestedRollNumber} is already occupied by ${existingCollision.studentName} in ${sectionModel.name}.`);
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      academicYear,
      classModel,
      sectionModel,
      suggestedRollNumber,
      errors,
    };
  }
}

export const enrollmentPlacementService = EnrollmentPlacementService.getInstance();
