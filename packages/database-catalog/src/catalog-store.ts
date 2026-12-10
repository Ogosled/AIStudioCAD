import type { ComponentCategory } from '@cad/shared-schemas';
import {
  COMMERCIAL_CATALOG_SEED,
  CABINET_ENCLOSURES_SEED,
  type CommercialDeviceSpec,
  type CabinetEnclosureSpec,
} from './seed-catalog';

export class CatalogStore {
  private devices: Map<string, CommercialDeviceSpec> = new Map();
  private enclosures: Map<string, CabinetEnclosureSpec> = new Map();

  constructor(autoSeed: boolean = true) {
    if (autoSeed) {
      this.seedDefaults();
    }
  }

  public seedDefaults(): void {
    for (const dev of COMMERCIAL_CATALOG_SEED) {
      this.devices.set(dev.id, dev);
    }
    for (const enc of CABINET_ENCLOSURES_SEED) {
      this.enclosures.set(enc.id, enc);
    }
  }

  public getAllDevices(): CommercialDeviceSpec[] {
    return Array.from(this.devices.values());
  }

  public getDeviceById(id: string): CommercialDeviceSpec | undefined {
    return this.devices.get(id);
  }

  public findDevicesByCategory(category: ComponentCategory): CommercialDeviceSpec[] {
    return this.getAllDevices().filter((d) => d.category === category);
  }

  public findSuitableDevice(
    category: ComponentCategory,
    minCurrentA: number = 0
  ): CommercialDeviceSpec | undefined {
    const matches = this.getAllDevices()
      .filter((d) => d.category === category && d.ratedCurrentA >= minCurrentA)
      .sort((a, b) => a.ratedCurrentA - b.ratedCurrentA);
    return matches[0] || this.findDevicesByCategory(category)[0];
  }

  public getAllEnclosures(): CabinetEnclosureSpec[] {
    return Array.from(this.enclosures.values());
  }

  public findBestEnclosure(
    minRails: number,
    minWidthMm: number,
    totalHeatW: number
  ): CabinetEnclosureSpec {
    const sorted = this.getAllEnclosures().sort(
      (a, b) => a.widthMm * a.heightMm - b.widthMm * b.heightMm
    );
    return (
      sorted.find(
        (e) =>
          e.dinRailsCount >= minRails &&
          e.widthMm >= minWidthMm &&
          e.maxPassiveHeatW >= totalHeatW * 0.8
      ) || sorted[sorted.length - 1]
    );
  }

  public registerCustomDevice(spec: CommercialDeviceSpec): void {
    this.devices.set(spec.id, spec);
  }
}

export const defaultCatalog = new CatalogStore(true);
