/**
 * The Great Garden School OS - Class & Section Management Service (Phase 7B)
 * Manages Academic Levels, Classes, and Sections with multi-campus isolation,
 * academic year awareness, compound uniqueness, capacity validation, and audit logging.
 */

import {
  AcademicLevelModel,
  ClassModel,
  SectionModel,
  CreateAcademicLevelPayload,
  UpdateAcademicLevelPayload,
  CreateClassPayload,
  UpdateClassPayload,
  CreateSectionPayload,
  UpdateSectionPayload,
} from '../../types/academic';
import { UserSession } from '../../types/auth';
import { auditService } from '../audit/auditService';
import {
  SEED_ACADEMIC_LEVELS,
  SEED_CLASSES,
  SEED_SECTIONS,
} from '../../db/academicSeeds';

const STORAGE_KEYS = {
  LEVELS: 'tgg_academic_levels_v1',
  CLASSES: 'tgg_academic_classes_v1',
  SECTIONS: 'tgg_academic_sections_v1',
};

export class ClassSectionService {
  private static instance: ClassSectionService;
  private levels: AcademicLevelModel[] = [];
  private classes: ClassModel[] = [];
  private sections: SectionModel[] = [];
  private listeners: (() => void)[] = [];

  private constructor() {
    this.loadFromStorage();
  }

  public static getInstance(): ClassSectionService {
    if (!ClassSectionService.instance) {
      ClassSectionService.instance = new ClassSectionService();
    }
    return ClassSectionService.instance;
  }

  private loadFromStorage(): void {
    try {
      const storedLevels = localStorage.getItem(STORAGE_KEYS.LEVELS);
      this.levels = storedLevels ? JSON.parse(storedLevels) : [...SEED_ACADEMIC_LEVELS];

      const storedClasses = localStorage.getItem(STORAGE_KEYS.CLASSES);
      this.classes = storedClasses ? JSON.parse(storedClasses) : [...SEED_CLASSES];

      const storedSections = localStorage.getItem(STORAGE_KEYS.SECTIONS);
      this.sections = storedSections ? JSON.parse(storedSections) : [...SEED_SECTIONS];
    } catch {
      this.levels = [...SEED_ACADEMIC_LEVELS];
      this.classes = [...SEED_CLASSES];
      this.sections = [...SEED_SECTIONS];
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEYS.LEVELS, JSON.stringify(this.levels));
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));
      localStorage.setItem(STORAGE_KEYS.SECTIONS, JSON.stringify(this.sections));
    } catch (e) {
      console.error('Failed to persist academic class & section state:', e);
    }
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(): void {
    this.listeners.forEach((l) => {
      try {
        l();
      } catch (err) {
        console.error('Error in ClassSectionService listener:', err);
      }
    });
  }

  // ============================================================
  // ACADEMIC LEVELS
  // ============================================================

  public getAcademicLevels(campusId?: string): AcademicLevelModel[] {
    let result = this.levels;
    if (campusId && campusId !== 'all') {
      result = result.filter((l) => l.campusScope === 'all' || l.campusId === campusId);
    }
    // Calculate live classes count for each level
    return result
      .map((l) => ({
        ...l,
        classesCount: this.classes.filter((c) => c.academicLevelId === l.id && c.status !== 'archived').length,
      }))
      .sort((a, b) => a.sequence - b.sequence);
  }

  public getAcademicLevelById(id: string): AcademicLevelModel | undefined {
    const level = this.levels.find((l) => l.id === id);
    if (!level) return undefined;
    return {
      ...level,
      classesCount: this.classes.filter((c) => c.academicLevelId === level.id && c.status !== 'archived').length,
    };
  }

  public createAcademicLevel(payload: CreateAcademicLevelPayload, session: UserSession | null): AcademicLevelModel {
    if (!payload.name?.trim()) throw new Error('Academic level name is required.');
    if (!payload.code?.trim()) throw new Error('Academic level code is required.');

    const cleanCode = payload.code.trim().toUpperCase();
    const cleanName = payload.name.trim();

    // Duplicate code check
    const existing = this.levels.find((l) => l.code.toUpperCase() === cleanCode);
    if (existing) throw new Error(`Academic Level with code "${cleanCode}" already exists.`);

    const newLevel: AcademicLevelModel = {
      id: `lev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusScope: payload.campusScope || 'all',
      campusId: payload.campusId,
      name: cleanName,
      code: cleanCode,
      description: payload.description?.trim() || '',
      sequence: Number(payload.sequence) || this.levels.length + 1,
      status: 'active',
      classesCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.levels.push(newLevel);
    this.persist();

    auditService.log({
      organizationId: newLevel.organizationId,
      campusId: newLevel.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'ACADEMIC_LEVEL_CREATED',
      entityType: 'AcademicLevel',
      entityId: newLevel.id,
      entityName: newLevel.name,
      changesSummary: `Created academic level ${newLevel.name} (${newLevel.code}) sequence #${newLevel.sequence}`,
      status: 'SUCCESS',
    });

    return newLevel;
  }

  public updateAcademicLevel(
    id: string,
    payload: UpdateAcademicLevelPayload,
    session: UserSession | null
  ): AcademicLevelModel {
    const index = this.levels.findIndex((l) => l.id === id);
    if (index === -1) throw new Error('Academic level not found.');

    const current = this.levels[index];

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const cleanCode = payload.code.trim().toUpperCase();
      const duplicate = this.levels.find((l) => l.id !== id && l.code.toUpperCase() === cleanCode);
      if (duplicate) throw new Error(`Academic Level with code "${cleanCode}" already exists.`);
    }

    const updated: AcademicLevelModel = {
      ...current,
      name: payload.name?.trim() ?? current.name,
      code: payload.code ? payload.code.trim().toUpperCase() : current.code,
      description: payload.description !== undefined ? payload.description.trim() : current.description,
      sequence: payload.sequence !== undefined ? Number(payload.sequence) : current.sequence,
      status: payload.status ?? current.status,
      campusScope: payload.campusScope ?? current.campusScope,
      campusId: payload.campusId ?? current.campusId,
      updatedAt: new Date().toISOString(),
    };

    this.levels[index] = updated;

    // Update level name denormalized in classes if changed
    if (updated.name !== current.name) {
      this.classes = this.classes.map((c) =>
        c.academicLevelId === id ? { ...c, academicLevelName: updated.name } : c
      );
    }

    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'ACADEMIC_LEVEL_UPDATED',
      entityType: 'AcademicLevel',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated academic level ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveAcademicLevel(id: string, session: UserSession | null): void {
    const level = this.levels.find((l) => l.id === id);
    if (!level) throw new Error('Academic level not found.');

    const activeClasses = this.classes.filter((c) => c.academicLevelId === id && c.status === 'active');
    if (activeClasses.length > 0) {
      throw new Error(`Cannot archive level with ${activeClasses.length} active classes. Reassign or archive classes first.`);
    }

    this.updateAcademicLevel(id, { status: 'archived' }, session);

    auditService.log({
      organizationId: level.organizationId,
      campusId: level.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'ACADEMIC_LEVEL_ARCHIVED',
      entityType: 'AcademicLevel',
      entityId: level.id,
      entityName: level.name,
      changesSummary: `Archived academic level ${level.name}`,
      status: 'SUCCESS',
    });
  }

  // ============================================================
  // CLASSES
  // ============================================================

  public getClasses(
    campusIdOrSession?: string | UserSession | null,
    academicLevelId?: string
  ): ClassModel[] {
    let result = this.classes;
    const campusId =
      typeof campusIdOrSession === 'string'
        ? campusIdOrSession
        : campusIdOrSession?.campusId || undefined;

    if (campusId && campusId !== 'all') {
      result = result.filter((c) => c.campusScope === 'all' || c.campusId === campusId);
    }
    if (academicLevelId && academicLevelId !== 'all') {
      result = result.filter((c) => c.academicLevelId === academicLevelId);
    }

    // Enrich with dynamic live section count and capacity
    return result
      .map((c) => {
        const classSections = this.sections.filter((s) => s.classId === c.id && s.status !== 'archived');
        const totalCapacity = classSections.reduce((acc, s) => acc + (s.capacity || 0), 0);
        const totalEnrolled = classSections.reduce((acc, s) => acc + (s.enrolledCount || 0), 0);
        return {
          ...c,
          sectionsCount: classSections.length,
          capacity: totalCapacity > 0 ? totalCapacity : c.capacity,
          studentsCount: totalEnrolled > 0 ? totalEnrolled : c.studentsCount,
        };
      })
      .sort((a, b) => a.sequence - b.sequence);
  }

  public getAllClasses(): ClassModel[] {
    return this.getClasses();
  }

  public getClassById(id: string): ClassModel | undefined {
    const cls = this.classes.find((c) => c.id === id);
    if (!cls) return undefined;
    const classSections = this.sections.filter((s) => s.classId === cls.id && s.status !== 'archived');
    const totalCapacity = classSections.reduce((acc, s) => acc + (s.capacity || 0), 0);
    const totalEnrolled = classSections.reduce((acc, s) => acc + (s.enrolledCount || 0), 0);
    return {
      ...cls,
      sectionsCount: classSections.length,
      capacity: totalCapacity > 0 ? totalCapacity : cls.capacity,
      studentsCount: totalEnrolled > 0 ? totalEnrolled : cls.studentsCount,
    };
  }

  public createClass(payload: CreateClassPayload, session: UserSession | null): ClassModel {
    if (!payload.name?.trim()) throw new Error('Class name is required.');
    if (!payload.code?.trim()) throw new Error('Class code is required.');
    if (!payload.academicLevelId) throw new Error('Academic level is required.');

    const level = this.levels.find((l) => l.id === payload.academicLevelId);
    if (!level) throw new Error('Selected academic level does not exist.');

    const cleanCode = payload.code.trim().toUpperCase();
    const cleanName = payload.name.trim();

    // Check code uniqueness
    const existing = this.classes.find(
      (c) => c.code.toUpperCase() === cleanCode && (payload.campusScope === 'all' || c.campusId === payload.campusId)
    );
    if (existing) throw new Error(`Class with code "${cleanCode}" already exists.`);

    const newClass: ClassModel = {
      id: `cls_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusScope: payload.campusScope || 'all',
      campusId: payload.campusId,
      academicLevelId: payload.academicLevelId,
      academicLevelName: level.name,
      name: cleanName,
      shortName: payload.shortName?.trim() || cleanName,
      code: cleanCode,
      sequence: Number(payload.sequence) || this.classes.length + 1,
      description: payload.description?.trim() || '',
      status: 'active',
      sectionsCount: 0,
      studentsCount: 0,
      subjectsCount: 0,
      capacity: 35,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.classes.push(newClass);
    this.persist();

    auditService.log({
      organizationId: newClass.organizationId,
      campusId: newClass.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_CREATED',
      entityType: 'Class',
      entityId: newClass.id,
      entityName: newClass.name,
      changesSummary: `Created class ${newClass.name} (${newClass.code}) under level ${level.name}`,
      status: 'SUCCESS',
    });

    return newClass;
  }

  public updateClass(id: string, payload: UpdateClassPayload, session: UserSession | null): ClassModel {
    const index = this.classes.findIndex((c) => c.id === id);
    if (index === -1) throw new Error('Class not found.');

    const current = this.classes[index];

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      const cleanCode = payload.code.trim().toUpperCase();
      const duplicate = this.classes.find(
        (c) => c.id !== id && c.code.toUpperCase() === cleanCode
      );
      if (duplicate) throw new Error(`Class with code "${cleanCode}" already exists.`);
    }

    let levelName = current.academicLevelName;
    if (payload.academicLevelId && payload.academicLevelId !== current.academicLevelId) {
      const level = this.levels.find((l) => l.id === payload.academicLevelId);
      if (!level) throw new Error('Selected academic level does not exist.');
      levelName = level.name;
    }

    const updated: ClassModel = {
      ...current,
      academicLevelId: payload.academicLevelId ?? current.academicLevelId,
      academicLevelName: levelName,
      name: payload.name?.trim() ?? current.name,
      shortName: payload.shortName?.trim() ?? current.shortName,
      code: payload.code ? payload.code.trim().toUpperCase() : current.code,
      sequence: payload.sequence !== undefined ? Number(payload.sequence) : current.sequence,
      description: payload.description !== undefined ? payload.description.trim() : current.description,
      status: payload.status ?? current.status,
      campusScope: payload.campusScope ?? current.campusScope,
      campusId: payload.campusId ?? current.campusId,
      updatedAt: new Date().toISOString(),
    };

    this.classes[index] = updated;

    // Update class name denormalized in sections if changed
    if (updated.name !== current.name || updated.code !== current.code) {
      this.sections = this.sections.map((s) =>
        s.classId === id
          ? {
              ...s,
              className: updated.name,
              classCode: updated.code,
              academicLevelId: updated.academicLevelId,
              academicLevelName: updated.academicLevelName,
            }
          : s
      );
    }

    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_UPDATED',
      entityType: 'Class',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated class details for ${updated.name}`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveClass(id: string, session: UserSession | null): void {
    const cls = this.classes.find((c) => c.id === id);
    if (!cls) throw new Error('Class not found.');

    const activeSections = this.sections.filter((s) => s.classId === id && s.status === 'active');
    if (activeSections.length > 0) {
      throw new Error(`Cannot archive class with ${activeSections.length} active sections. Archive sections first.`);
    }

    this.updateClass(id, { status: 'archived' }, session);

    auditService.log({
      organizationId: cls.organizationId,
      campusId: cls.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_ARCHIVED',
      entityType: 'Class',
      entityId: cls.id,
      entityName: cls.name,
      changesSummary: `Archived class ${cls.name}`,
      status: 'SUCCESS',
    });
  }

  public restoreClass(id: string, session: UserSession | null): void {
    const cls = this.classes.find((c) => c.id === id);
    if (!cls) throw new Error('Class not found.');

    this.updateClass(id, { status: 'active' }, session);

    auditService.log({
      organizationId: cls.organizationId,
      campusId: cls.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'CLASS_RESTORED',
      entityType: 'Class',
      entityId: cls.id,
      entityName: cls.name,
      changesSummary: `Restored active status for class ${cls.name}`,
      status: 'SUCCESS',
    });
  }

  // ============================================================
  // SECTIONS (Contextual per Academic Year + Campus + Class)
  // ============================================================

  public getSections(filtersOrSession?: {
    campusId?: string;
    academicYearId?: string;
    classId?: string;
    status?: string;
  } | UserSession | null): SectionModel[] {
    let result = this.sections;
    let campusId: string | undefined;
    let academicYearId: string | undefined;
    let classId: string | undefined;
    let status: string | undefined;

    if (filtersOrSession && 'userId' in filtersOrSession) {
      campusId = filtersOrSession.campusId;
    } else if (filtersOrSession) {
      const f = filtersOrSession as {
        campusId?: string;
        academicYearId?: string;
        classId?: string;
        status?: string;
      };
      campusId = f.campusId;
      academicYearId = f.academicYearId;
      classId = f.classId;
      status = f.status;
    }

    if (campusId && campusId !== 'all') {
      result = result.filter((s) => s.campusId === campusId);
    }
    if (academicYearId && academicYearId !== 'all') {
      result = result.filter((s) => s.academicYearId === academicYearId);
    }
    if (classId && classId !== 'all') {
      result = result.filter((s) => s.classId === classId);
    }
    if (status && status !== 'all') {
      result = result.filter((s) => s.status === status);
    }

    return result.sort((a, b) => a.fullCode.localeCompare(b.fullCode));
  }

  public getSectionById(id: string): SectionModel | undefined {
    return this.sections.find((s) => s.id === id);
  }

  public createSection(payload: CreateSectionPayload, session: UserSession | null): SectionModel {
    if (!payload.name?.trim()) throw new Error('Section name is required.');
    if (!payload.code?.trim()) throw new Error('Section code is required.');
    if (!payload.classId) throw new Error('Class assignment is required.');
    if (!payload.academicYearId) throw new Error('Academic Year assignment is required.');
    if (!payload.campusId) throw new Error('Campus assignment is required.');

    const cls = this.classes.find((c) => c.id === payload.classId);
    if (!cls) throw new Error('Associated class does not exist.');

    const cleanCode = payload.code.trim().toUpperCase();
    const cleanName = payload.name.trim();
    const fullCode = `${cls.code}-${cleanCode}`;

    // Compound unique constraint: (academicYearId + campusId + classId + code)
    const existing = this.sections.find(
      (s) =>
        s.academicYearId === payload.academicYearId &&
        s.campusId === payload.campusId &&
        s.classId === payload.classId &&
        (s.code.toUpperCase() === cleanCode || s.fullCode.toUpperCase() === fullCode) &&
        s.status !== 'archived'
    );
    if (existing) {
      throw new Error(`Section with code "${fullCode}" already exists for this class in this academic year and campus.`);
    }

    const capacity = Number(payload.capacity) > 0 ? Number(payload.capacity) : 35;

    const newSection: SectionModel = {
      id: `sec_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: session?.organizationId || 'org_the_great_garden',
      campusId: payload.campusId,
      campusName: payload.campusId === 'campus_tgg_main' ? 'Main Campus' : 'Junior Campus',
      academicYearId: payload.academicYearId,
      academicYearName: payload.academicYearId === 'ay_2026_2027' ? '2026–2027' : '2027–2028',
      classId: payload.classId,
      className: cls.name,
      classCode: cls.code,
      academicLevelId: cls.academicLevelId,
      academicLevelName: cls.academicLevelName,
      name: cleanName,
      code: cleanCode,
      fullCode,
      roomNumber: payload.roomNumber?.trim() || '',
      roomName: payload.roomName?.trim() || '',
      building: payload.building?.trim() || '',
      floor: payload.floor?.trim() || '',
      capacity,
      enrolledCount: 0,
      primaryClassTeacherId: payload.primaryClassTeacherId,
      assistantClassTeacherId: payload.assistantClassTeacherId,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.sections.push(newSection);
    this.persist();

    auditService.log({
      organizationId: newSection.organizationId,
      campusId: newSection.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SECTION_CREATED',
      entityType: 'Section',
      entityId: newSection.id,
      entityName: newSection.name,
      changesSummary: `Created section ${newSection.fullCode} (${newSection.name}) for ${cls.name} [Capacity: ${newSection.capacity}]`,
      status: 'SUCCESS',
    });

    return newSection;
  }

  public updateSection(id: string, payload: UpdateSectionPayload, session: UserSession | null): SectionModel {
    const index = this.sections.findIndex((s) => s.id === id);
    if (index === -1) throw new Error('Section not found.');

    const current = this.sections[index];

    let fullCode = current.fullCode;
    let cleanCode = current.code;

    if (payload.code && payload.code.trim().toUpperCase() !== current.code) {
      cleanCode = payload.code.trim().toUpperCase();
      fullCode = `${current.classCode || 'CLS'}-${cleanCode}`;

      // Compound uniqueness check
      const duplicate = this.sections.find(
        (s) =>
          s.id !== id &&
          s.academicYearId === current.academicYearId &&
          s.campusId === current.campusId &&
          s.classId === current.classId &&
          (s.code.toUpperCase() === cleanCode || s.fullCode.toUpperCase() === fullCode) &&
          s.status !== 'archived'
      );
      if (duplicate) {
        throw new Error(`Section with code "${fullCode}" already exists for this class.`);
      }
    }

    const updated: SectionModel = {
      ...current,
      name: payload.name?.trim() ?? current.name,
      code: cleanCode,
      fullCode,
      roomNumber: payload.roomNumber !== undefined ? payload.roomNumber.trim() : current.roomNumber,
      roomName: payload.roomName !== undefined ? payload.roomName.trim() : current.roomName,
      building: payload.building !== undefined ? payload.building.trim() : current.building,
      floor: payload.floor !== undefined ? payload.floor.trim() : current.floor,
      capacity: payload.capacity !== undefined && Number(payload.capacity) > 0 ? Number(payload.capacity) : current.capacity,
      primaryClassTeacherId: payload.primaryClassTeacherId !== undefined ? payload.primaryClassTeacherId : current.primaryClassTeacherId,
      assistantClassTeacherId: payload.assistantClassTeacherId !== undefined ? payload.assistantClassTeacherId : current.assistantClassTeacherId,
      status: payload.status ?? current.status,
      updatedAt: new Date().toISOString(),
    };

    this.sections[index] = updated;
    this.persist();

    auditService.log({
      organizationId: updated.organizationId,
      campusId: updated.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SECTION_UPDATED',
      entityType: 'Section',
      entityId: updated.id,
      entityName: updated.name,
      changesSummary: `Updated section ${updated.fullCode} (Capacity: ${updated.capacity}, Room: ${updated.roomNumber || 'N/A'})`,
      status: 'SUCCESS',
    });

    return updated;
  }

  public archiveSection(id: string, session: UserSession | null): void {
    const sec = this.sections.find((s) => s.id === id);
    if (!sec) throw new Error('Section not found.');

    if (sec.enrolledCount > 0) {
      throw new Error(`Cannot archive section with ${sec.enrolledCount} enrolled students. Reassign students first.`);
    }

    this.updateSection(id, { status: 'archived' }, session);

    auditService.log({
      organizationId: sec.organizationId,
      campusId: sec.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SECTION_ARCHIVED',
      entityType: 'Section',
      entityId: sec.id,
      entityName: sec.name,
      changesSummary: `Archived section ${sec.fullCode}`,
      status: 'SUCCESS',
    });
  }

  public restoreSection(id: string, session: UserSession | null): void {
    const sec = this.sections.find((s) => s.id === id);
    if (!sec) throw new Error('Section not found.');

    this.updateSection(id, { status: 'active' }, session);

    auditService.log({
      organizationId: sec.organizationId,
      campusId: sec.campusId,
      actorId: session?.userId || 'usr_admin_01',
      actorName: session?.fullName || 'School Administrator',
      actorEmail: session?.email || 'admin@thegreatgarden.edu',
      actorRole: session?.activeRole || 'school_admin',
      action: 'SECTION_RESTORED',
      entityType: 'Section',
      entityId: sec.id,
      entityName: sec.name,
      changesSummary: `Restored active status for section ${sec.fullCode}`,
      status: 'SUCCESS',
    });
  }

  // ============================================================
  // BULK IMPORT & EXPORT
  // ============================================================

  public exportClassesAndSectionsJSON(): string {
    return JSON.stringify(
      {
        levels: this.levels,
        classes: this.classes,
        sections: this.sections,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
  }

  public importClassesBatch(
    items: Partial<CreateClassPayload>[],
    session: UserSession | null
  ): { successCount: number; errors: string[] } {
    let successCount = 0;
    const errors: string[] = [];

    items.forEach((item, index) => {
      try {
        if (!item.name || !item.code || !item.academicLevelId) {
          throw new Error(`Row ${index + 1}: Missing name, code, or academicLevelId`);
        }
        this.createClass(
          {
            name: item.name,
            shortName: item.shortName || item.name,
            code: item.code,
            academicLevelId: item.academicLevelId,
            sequence: item.sequence || this.classes.length + 1,
            description: item.description,
            campusScope: item.campusScope || 'all',
            campusId: item.campusId,
          },
          session
        );
        successCount++;
      } catch (err: any) {
        errors.push(err.message || `Row ${index + 1} failed.`);
      }
    });

    if (successCount > 0) {
      auditService.log({
        organizationId: session?.organizationId || 'org_the_great_garden',
        actorId: session?.userId || 'usr_admin_01',
        actorName: session?.fullName || 'School Administrator',
        actorEmail: session?.email || 'admin@thegreatgarden.edu',
        actorRole: session?.activeRole || 'school_admin',
        action: 'BULK_CLASSES_IMPORTED',
        entityType: 'Class',
        entityId: 'bulk_import',
        entityName: 'Bulk Classes Import',
        changesSummary: `Imported ${successCount} classes successfully with ${errors.length} errors`,
        status: 'SUCCESS',
      });
    }

    return { successCount, errors };
  }
}

export const classSectionService = ClassSectionService.getInstance();
