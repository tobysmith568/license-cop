import type {
  AllowedPackage,
  CheckLicensesResult,
  ForbiddenLicenseResult,
  LicensedPackage,
  NoLicenseResult
} from "../result";

/**
 * Collects what a classification finds. Each bucket is keyed by the dependency's id, so a package
 * reached by several routes is only reported once.
 */
export class ResultTally {
  private readonly allowedPackages = new Map<string, AllowedPackage>();
  private readonly allowedLicenses = new Map<string, LicensedPackage>();
  private readonly noLicenses = new Map<string, NoLicenseResult>();
  private readonly forbiddenLicenses = new Map<string, ForbiddenLicenseResult>();

  addAllowedPackage(id: string, found: AllowedPackage): void {
    this.allowedPackages.set(id, found);
  }

  addAllowedLicense(id: string, found: LicensedPackage): void {
    this.allowedLicenses.set(id, found);
  }

  addNoLicense(id: string, found: NoLicenseResult): void {
    this.noLicenses.set(id, found);
  }

  addForbiddenLicense(id: string, found: ForbiddenLicenseResult): void {
    this.forbiddenLicenses.set(id, found);
  }

  toResult(): CheckLicensesResult {
    const valuesResult = this.allowedPackages.values();
    const valuesResult2 = this.allowedLicenses.values();
    const valuesResult3 = this.noLicenses.values();
    const valuesResult4 = this.forbiddenLicenses.values();
    return {
      allowedPackages: new Set(valuesResult),
      allowedLicenses: new Set(valuesResult2),
      noLicenses: new Set(valuesResult3),
      forbiddenLicenses: new Set(valuesResult4)
    };
  }
}
