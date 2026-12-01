import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class TermsPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const termsAndConditionsTermsHeading = this.page.getByRole("heading", {
      name: /terms and conditions \(“terms”\)/i,
      level: 1
    });
    await expect(termsAndConditionsTermsHeading).toBeVisible();
  };

  containsTheContactUsHeading = async () => {
    const contactUsHeading = this.page.getByRole("heading", { name: /contact us/i, level: 2 });
    await expect(contactUsHeading).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
