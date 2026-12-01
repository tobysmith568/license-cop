import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class ThirdPartyPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const thirdPartyContentHeading = this.page.getByRole("heading", {
      name: /third-party content/i,
      level: 1
    });
    await expect(thirdPartyContentHeading).toBeVisible();
  };

  containsTheSourcesHeading = async () => {
    const sourcesHeading = this.page.getByRole("heading", { name: /sources/i, level: 2 });
    await expect(sourcesHeading).toBeVisible();
  };

  containsTheLicensesHeading = async () => {
    const licensesHeading = this.page.getByRole("heading", { name: /licenses/i, level: 2 });
    await expect(licensesHeading).toBeVisible();
  };

  containsTheGenerateLicenseFileContent = async () => {
    const matches = this.page.getByText(
      /the following npm packages may be included in this project:/i
    );
    const countResult = await matches.count();
    expect(countResult).toBeGreaterThan(0);
  };

  footer = () => new FooterComponent(this.page);
}
