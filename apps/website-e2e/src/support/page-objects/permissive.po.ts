import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class PermissivePageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const licenseCopPermissiveHeading = this.page.getByRole("heading", {
      name: /@license-cop\/permissive/i,
      level: 1
    });
    await expect(licenseCopPermissiveHeading).toBeVisible();
  };

  containsTheNpmUsageHeading = async () => {
    const usageNpmHeading = this.page.getByRole("heading", { name: /usage \(npm\)/i, level: 2 });
    await expect(usageNpmHeading).toBeVisible();
  };

  containsTheUrlUsageHeading = async () => {
    const usageUrlHeading = this.page.getByRole("heading", { name: /usage \(url\)/i, level: 2 });
    await expect(usageUrlHeading).toBeVisible();
  };

  containsTheLicenseConstraintsHeading = async () => {
    const licenseConstraintsHeading = this.page.getByRole("heading", {
      name: /license constraints/i,
      level: 2
    });
    await expect(licenseConstraintsHeading).toBeVisible();
  };

  containsTheLicenseListHeading = async () => {
    const licenseListHeading = this.page.getByRole("heading", { name: /license list/i, level: 2 });
    await expect(licenseListHeading).toBeVisible();
  };

  containsThePermissiveConfigContent = async () => {
    const locator = this.page.getByText(/\/\/ mit-like/i);
    await expect(locator).toBeVisible();
    const locator2 = this.page.getByText(/\/\/ apache/i);
    await expect(locator2).toBeVisible();
    const locator3 = this.page.getByText(/\/\/ bsd/i);
    await expect(locator3).toBeVisible();
    const locator4 = this.page.getByText(/\/\/ creative commons/i);
    await expect(locator4).toBeVisible();
    const locator5 = this.page.getByText(/\/\/ microsoft/i);
    await expect(locator5).toBeVisible();
    const locator6 = this.page.getByText(/\/\/ other/i);
    await expect(locator6).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
