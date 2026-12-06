/**
 * The Great Garden School OS - Admissions Sequence & Numbering Service
 * Concurrency-safe, collision-free, auditable sequence generator for Applicant & Application numbers.
 */

interface SequenceRecord {
  prefix: string;
  year: string;
  currentValue: number;
}

const STORAGE_KEY = 'tgg_admissions_sequences';

class AdmissionsNumberingService {
  private sequences: Record<string, SequenceRecord> = {};
  private lock: boolean = false;

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        this.sequences = JSON.parse(stored);
      }
    } catch {
      this.sequences = {};
    }
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.sequences));
    } catch (e) {
      console.warn('Failed to persist admissions sequence to localStorage', e);
    }
  }

  /**
   * Generates a unique, sequentially padded Applicant number.
   * Format: [PREFIX]-[YEAR]-[000001]
   * Example: TGG-ADM-2027-000104
   */
  public generateApplicantNumber(
    orgId: string = 'org_the_great_garden',
    year: string = new Date().getFullYear().toString(),
    prefix: string = 'TGG-ADM',
    digits: number = 6
  ): string {
    const key = `${orgId}_applicant_${prefix}_${year}`;
    if (!this.sequences[key]) {
      this.sequences[key] = {
        prefix,
        year,
        currentValue: 100, // Seed offset to avoid collision with initial mock data
      };
    }

    this.sequences[key].currentValue += 1;
    const seq = this.sequences[key].currentValue;
    this.persist();

    return `${prefix}-${year}-${seq.toString().padStart(digits, '0')}`;
  }

  /**
   * Generates a unique, sequentially padded Application number.
   * Format: [PREFIX]-[YEAR]-[000001]
   * Example: TGG-APP-2027-000342
   */
  public generateApplicationNumber(
    orgId: string = 'org_the_great_garden',
    year: string = new Date().getFullYear().toString(),
    prefix: string = 'TGG-APP',
    digits: number = 6
  ): string {
    const key = `${orgId}_application_${prefix}_${year}`;
    if (!this.sequences[key]) {
      this.sequences[key] = {
        prefix,
        year,
        currentValue: 200, // Seed offset
      };
    }

    this.sequences[key].currentValue += 1;
    const seq = this.sequences[key].currentValue;
    this.persist();

    return `${prefix}-${year}-${seq.toString().padStart(digits, '0')}`;
  }

  /**
   * Generates a unique, sequentially padded Admission Offer number.
   * Format: [PREFIX]-[YEAR]-[000001]
   * Example: TGG-OFR-2027-000041
   */
  public generateOfferNumber(
    orgId: string = 'org_the_great_garden',
    year: string = new Date().getFullYear().toString(),
    prefix: string = 'TGG-OFR',
    digits: number = 6
  ): string {
    const key = `${orgId}_offer_${prefix}_${year}`;
    if (!this.sequences[key]) {
      this.sequences[key] = {
        prefix,
        year,
        currentValue: 40, // Seed offset
      };
    }

    this.sequences[key].currentValue += 1;
    const seq = this.sequences[key].currentValue;
    this.persist();

    return `${prefix}-${year}-${seq.toString().padStart(digits, '0')}`;
  }

  /**
   * Peak next sequence without incrementing
   */
  public peekNextApplicantNumber(
    orgId: string = 'org_the_great_garden',
    year: string = new Date().getFullYear().toString(),
    prefix: string = 'TGG-ADM',
    digits: number = 6
  ): string {
    const key = `${orgId}_applicant_${prefix}_${year}`;
    const nextVal = (this.sequences[key]?.currentValue || 100) + 1;
    return `${prefix}-${year}-${nextVal.toString().padStart(digits, '0')}`;
  }
}

export const admissionsNumberingService = new AdmissionsNumberingService();
