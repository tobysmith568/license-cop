import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class IndexPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);
  hero = () => new IndexHeroComponent(this.page);

  containsTheWhyCheckLicensesHeading = async () => {
    const whyCheckYourLicensesHeading = this.page.getByRole("heading", {
      name: /why check your licenses\?/i,
      level: 2
    });
    await expect(whyCheckYourLicensesHeading).toBeVisible();
  };

  containsTheWhyLicenseCopHeading = async () => {
    const whyLicenseCopHeading = this.page.getByRole("heading", {
      name: /why license-cop\?/i,
      level: 2
    });
    await expect(whyLicenseCopHeading).toBeVisible();
  };

  containsTheHowToGetStartedHeading = async () => {
    const howToGetStartedHeading = this.page.getByRole("heading", {
      name: /how to get started/i,
      level: 2
    });
    await expect(howToGetStartedHeading).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}

class IndexHeroComponent {
  constructor(private readonly page: Page) {}

  containsTheTitle = async () => {
    const first = this.page
      .getByRole("heading", { name: "License-Cop", level: 1, exact: true })
      .first();
    await expect(first).toBeVisible();
  };

  containsTheInstallCommand = async () => {
    const installCommandText = this.page.getByText(/npm install license-cop --save-dev/i);
    await expect(installCommandText).toBeVisible();
  };
}
