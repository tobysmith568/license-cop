import { type Page, expect } from "@playwright/test";
import { FooterComponent } from "./components/footer";
import { HeaderComponent } from "./components/header";

export class DocsPageObject {
  constructor(private readonly page: Page) {}

  header = () => new HeaderComponent(this.page);

  containsTheMainHeading = async () => {
    const documentationHeading = this.page.getByRole("heading", {
      name: /documentation/i,
      level: 1
    });
    await expect(documentationHeading).toBeVisible();
  };

  containsTheSetupHeading = async () => {
    const setupHeading = this.page.getByRole("heading", { name: /setup/i, level: 2 });
    await expect(setupHeading).toBeVisible();
  };

  containsTheConfigFileHeading = async () => {
    const configFileHeading = this.page.getByRole("heading", { name: /config file/i, level: 2 });
    await expect(configFileHeading).toBeVisible();
  };

  containsTheGitHubCiCdHeading = async () => {
    const ciCdExampleGithubActionsHeading = this.page.getByRole("heading", {
      name: /ci\/cd example \(github actions\)/i,
      level: 2
    });
    await expect(ciCdExampleGithubActionsHeading).toBeVisible();
  };

  footer = () => new FooterComponent(this.page);
}
