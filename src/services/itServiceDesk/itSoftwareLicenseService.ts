/**
 * The Great Garden School OS - Software License & IT Contracts Service
 * Phase 19D: Software product registry, academic license seat allocation,
 * seat oversubscription protection, expiry alerting, and IT vendor contracts.
 */

import {
  SoftwareProduct,
  SoftwareLicense,
  SoftwareLicenseAssignment,
  ITSupportContract,
} from '../../types/itServiceDesk';
import {
  SEED_SOFTWARE_PRODUCTS,
  SEED_SOFTWARE_LICENSES,
  SEED_SUPPORT_CONTRACTS,
} from '../../db/itServiceDeskSeeds';
import { auditService } from '../audit/auditService';
import { UserSession } from '../../types/auth';

const STORAGE_KEY_PRODUCTS = 'tgg_it_products_v1';
const STORAGE_KEY_LICENSES = 'tgg_it_licenses_v1';
const STORAGE_KEY_CONTRACTS = 'tgg_it_contracts_v1';

export class ITSoftwareLicenseService {
  private products: SoftwareProduct[] = [];
  private licenses: SoftwareLicense[] = [];
  private contracts: ITSupportContract[] = [];

  constructor() {
    this.loadFromStorage();
  }

  private loadFromStorage(): void {
    try {
      const storedProd = localStorage.getItem(STORAGE_KEY_PRODUCTS);
      if (storedProd) {
        this.products = JSON.parse(storedProd);
      } else {
        this.products = [...SEED_SOFTWARE_PRODUCTS];
        this.saveProducts();
      }

      const storedLic = localStorage.getItem(STORAGE_KEY_LICENSES);
      if (storedLic) {
        this.licenses = JSON.parse(storedLic);
      } else {
        this.licenses = [...SEED_SOFTWARE_LICENSES];
        this.saveLicenses();
      }

      const storedCnt = localStorage.getItem(STORAGE_KEY_CONTRACTS);
      if (storedCnt) {
        this.contracts = JSON.parse(storedCnt);
      } else {
        this.contracts = [...SEED_SUPPORT_CONTRACTS];
        this.saveContracts();
      }
    } catch {
      this.products = [...SEED_SOFTWARE_PRODUCTS];
      this.licenses = [...SEED_SOFTWARE_LICENSES];
      this.contracts = [...SEED_SUPPORT_CONTRACTS];
    }
  }

  private saveProducts(): void {
    try {
      localStorage.setItem(STORAGE_KEY_PRODUCTS, JSON.stringify(this.products));
    } catch {
      // ignore
    }
  }

  private saveLicenses(): void {
    try {
      localStorage.setItem(STORAGE_KEY_LICENSES, JSON.stringify(this.licenses));
    } catch {
      // ignore
    }
  }

  private saveContracts(): void {
    try {
      localStorage.setItem(STORAGE_KEY_CONTRACTS, JSON.stringify(this.contracts));
    } catch {
      // ignore
    }
  }

  // ==========================================================================
  // PRODUCTS
  // ==========================================================================

  public getProducts(): SoftwareProduct[] {
    return this.products;
  }

  public addProduct(product: Omit<SoftwareProduct, 'id'>, session: UserSession): SoftwareProduct {
    const id = `sp-${Date.now()}`;
    const newProduct: SoftwareProduct = { ...product, id };
    this.products.push(newProduct);
    this.saveProducts();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newProduct.id,
      `Software product registered: ${product.name} (${product.version})`
    );

    return newProduct;
  }

  // ==========================================================================
  // LICENSES
  // ==========================================================================

  public getLicenses(organizationId: string, campusId?: string): SoftwareLicense[] {
    const now = new Date();
    // compute dynamic status (EXPIRING_SOON vs EXPIRED)
    return this.licenses.map((lic) => {
      const end = new Date(lic.endDate);
      const daysUntilExpiry = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      if (daysUntilExpiry < 0) {
        lic.status = 'EXPIRED';
      } else if (daysUntilExpiry <= 30) {
        lic.status = 'EXPIRING_SOON';
      } else if (lic.status !== 'CANCELLED') {
        lic.status = 'ACTIVE';
      }
      return lic;
    }).filter((lic) => {
      if (organizationId && lic.organizationId !== organizationId) return false;
      if (campusId && lic.campusId !== campusId) return false;
      return true;
    });
  }

  public getLicenseById(id: string): SoftwareLicense | undefined {
    return this.licenses.find((l) => l.id === id || l.licenseNumber === id);
  }

  public createLicense(
    payload: {
      campusId?: string;
      softwareProductId: string;
      purchaseReference?: string;
      procurementReference?: string;
      startDate: string;
      endDate: string;
      renewalDate?: string;
      quantityPurchased: number;
      costReference?: string;
    },
    session: UserSession
  ): SoftwareLicense {
    const product = this.products.find((p) => p.id === payload.softwareProductId);
    if (!product) throw new Error(`Software product not found: ${payload.softwareProductId}`);

    const year = new Date().getFullYear();
    const count = this.licenses.length + 1;
    const licenseNumber = `TGG-LIC-${year}-${String(count).padStart(6, '0')}`;
    const id = `lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    const newLic: SoftwareLicense = {
      id,
      licenseNumber,
      organizationId: session.organizationId || 'org-main',
      campusId: payload.campusId || session.campusId || 'campus-main',
      campusName: 'Main Campus',
      softwareProductId: product.id,
      softwareProductName: product.name,
      publisher: product.publisher,
      vendorName: product.vendorName,
      purchaseReference: payload.purchaseReference,
      procurementReference: payload.procurementReference,
      startDate: payload.startDate,
      endDate: payload.endDate,
      renewalDate: payload.renewalDate,
      quantityPurchased: payload.quantityPurchased,
      quantityAssigned: 0,
      quantityAvailable: payload.quantityPurchased,
      assignments: [],
      costReference: payload.costReference,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.licenses.unshift(newLic);
    this.saveLicenses();

    auditService.logAction(
      session,
      'create',
      'it_service_desk',
      newLic.id,
      `Software License recorded: ${licenseNumber} (${product.name}) [Seats: ${payload.quantityPurchased}]`
    );

    return newLic;
  }

  public assignSeat(
    licenseId: string,
    payload: {
      assignedType: SoftwareLicenseAssignment['assignedType'];
      assignedEntityId: string;
      assignedEntityName: string;
    },
    session: UserSession
  ): SoftwareLicense {
    const license = this.licenses.find((l) => l.id === licenseId);
    if (!license) throw new Error(`License not found: ${licenseId}`);

    if (license.quantityAvailable <= 0) {
      throw new Error(`License oversubscription rejected: 0 seats remaining for ${license.softwareProductName}`);
    }

    const newAssignment: SoftwareLicenseAssignment = {
      id: `asgn-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      assignedType: payload.assignedType,
      assignedEntityId: payload.assignedEntityId,
      assignedEntityName: payload.assignedEntityName,
      assignedDate: new Date().toISOString().split('T')[0],
      status: 'ACTIVE',
    };

    license.assignments.push(newAssignment);
    license.quantityAssigned += 1;
    license.quantityAvailable = Math.max(0, license.quantityPurchased - license.quantityAssigned);
    license.updatedAt = new Date().toISOString();

    this.saveLicenses();

    auditService.logAction(
      session,
      'assign',
      'it_service_desk',
      license.id,
      `License seat on ${license.softwareProductName} assigned to ${payload.assignedEntityName}`
    );

    return license;
  }

  public releaseSeat(
    licenseId: string,
    assignmentId: string,
    session: UserSession
  ): SoftwareLicense {
    const license = this.licenses.find((l) => l.id === licenseId);
    if (!license) throw new Error(`License not found: ${licenseId}`);

    const assignment = license.assignments.find((a) => a.id === assignmentId);
    if (!assignment) throw new Error(`Assignment not found: ${assignmentId}`);

    assignment.status = 'RELEASED';
    assignment.releasedDate = new Date().toISOString().split('T')[0];

    const activeCount = license.assignments.filter((a) => a.status === 'ACTIVE').length;
    license.quantityAssigned = activeCount;
    license.quantityAvailable = Math.max(0, license.quantityPurchased - activeCount);
    license.updatedAt = new Date().toISOString();

    this.saveLicenses();

    auditService.logAction(
      session,
      'edit',
      'it_service_desk',
      license.id,
      `License seat on ${license.softwareProductName} released from ${assignment.assignedEntityName}`
    );

    return license;
  }

  // ==========================================================================
  // IT SUPPORT CONTRACTS
  // ==========================================================================

  public getContracts(organizationId: string, campusId?: string): ITSupportContract[] {
    return this.contracts.filter((c) => {
      if (organizationId && c.organizationId !== organizationId) return false;
      if (campusId && c.campusId !== campusId) return false;
      return true;
    });
  }
}

export const itSoftwareLicenseService = new ITSoftwareLicenseService();
