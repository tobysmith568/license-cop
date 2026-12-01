import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class PrivacyPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const privacyPolicyHeading = this.page.getByRole("heading", {
      name: /privacy policy/i,
      level: 1
    });
    await expect(privacyPolicyHeading).toBeVisible();
  };

  containsTheContactUsHeading = async () => {
    const contactUsHeading = this.page.getByRole("heading", { name: /contact us/i, level: 2 });
    await expect(contactUsHeading).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
