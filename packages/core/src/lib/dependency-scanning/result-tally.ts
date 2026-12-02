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
    const allowedPackageValues = this.allowedPackages.values();
    const allowedLicenseValues = this.allowedLicenses.values();
    const noLicenseValues = this.noLicenses.values();
    const forbiddenLicenseValues = this.forbiddenLicenses.values();
    return {
      allowedPackages: new Set(allowedPackageValues),
      allowedLicenses: new Set(allowedLicenseValues),
      noLicenses: new Set(noLicenseValues),
      forbiddenLicenses: new Set(forbiddenLicenseValues)
    };
  }
}
