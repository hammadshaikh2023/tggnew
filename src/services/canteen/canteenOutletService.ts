import { CafeteriaOutlet, OutletStatus } from '../../types/canteen';
import { MOCK_OUTLETS, DEFAULT_ORG_ID } from './mockCanteenData';

class CanteenOutletService {
  private outlets: CafeteriaOutlet[] = [...MOCK_OUTLETS];

  public getOutlets(orgId: string = DEFAULT_ORG_ID): CafeteriaOutlet[] {
    return this.outlets.filter((o) => o.organizationId === orgId);
  }

  public getOutletById(id: string, orgId: string = DEFAULT_ORG_ID): CafeteriaOutlet | undefined {
    return this.outlets.find((o) => o.id === id && o.organizationId === orgId);
  }

  public createOutlet(
    data: Omit<CafeteriaOutlet, 'id' | 'outletNumber' | 'organizationId' | 'createdAt' | 'updatedAt'>,
    orgId: string = DEFAULT_ORG_ID
  ): CafeteriaOutlet {
    const year = new Date().getFullYear();
    const count = this.outlets.length + 1;
    const outletNumber = `TGG-CAN-OUT-${year}-${String(count).padStart(6, '0')}`;
    const now = new Date().toISOString();

    const newOutlet: CafeteriaOutlet = {
      ...data,
      id: `out-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      outletNumber,
      organizationId: orgId,
      createdAt: now,
      updatedAt: now,
    };

    this.outlets.push(newOutlet);
    return newOutlet;
  }

  public updateOutletStatus(
    id: string,
    status: OutletStatus,
    orgId: string = DEFAULT_ORG_ID
  ): CafeteriaOutlet | undefined {
    const outlet = this.getOutletById(id, orgId);
    if (!outlet) return undefined;
    outlet.status = status;
    outlet.updatedAt = new Date().toISOString();
    return outlet;
  }

  public resetToDefault(): void {
    this.outlets = [...MOCK_OUTLETS];
  }
}

export const canteenOutletService = new CanteenOutletService();
