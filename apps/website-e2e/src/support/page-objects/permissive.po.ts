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
    const mitLikeText = this.page.getByText(/\/\/ mit-like/i);
    await expect(mitLikeText).toBeVisible();
    const apacheText = this.page.getByText(/\/\/ apache/i);
    await expect(apacheText).toBeVisible();
    const bsdText = this.page.getByText(/\/\/ bsd/i);
    await expect(bsdText).toBeVisible();
    const creativeCommonsText = this.page.getByText(/\/\/ creative commons/i);
    await expect(creativeCommonsText).toBeVisible();
    const microsoftText = this.page.getByText(/\/\/ microsoft/i);
    await expect(microsoftText).toBeVisible();
    const otherText = this.page.getByText(/\/\/ other/i);
    await expect(otherText).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
