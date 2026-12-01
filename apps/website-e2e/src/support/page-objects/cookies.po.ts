import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class CookiesPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const cookiesPolicyHeading = this.page.getByRole("heading", {
      name: /cookies policy/i,
      level: 1
    });
    await expect(cookiesPolicyHeading).toBeVisible();
  };

  containsTheContactUsHeading = async () => {
    const contactUsHeading = this.page.getByRole("heading", { name: /contact us/i, level: 2 });
    await expect(contactUsHeading).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
