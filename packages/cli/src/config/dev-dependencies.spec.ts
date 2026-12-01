import { describe, expect, it } from "bun:test";
import { resolveDevDependencyOptions } from "./dev-dependencies";

describe("resolveDevDependencyOptions", () => {
  const off = { includeDevDependencies: false, devDependenciesOnly: false };
  const include = { includeDevDependencies: true, devDependenciesOnly: false };
  const only = { includeDevDependencies: false, devDependenciesOnly: true };
  const both = { includeDevDependencies: true, devDependenciesOnly: true };

  describe("without the flag", () => {
    it.each([[off], [include], [only], [both]])("should use the config as it is: %p", config => {
      const resolveDevDependencyOptionsResult = resolveDevDependencyOptions(undefined, config);
      expect(resolveDevDependencyOptionsResult).toEqual(config);
    });
  });

  describe("with the flag", () => {
    it.each([[off], [include], [only], [both]])(
      "should include dev dependencies whatever the config says: %p",
      config => {
        const resolveDevDependencyOptionsResult = resolveDevDependencyOptions("include", config);
        expect(resolveDevDependencyOptionsResult).toEqual(include);
      }
    );

    it.each([[off], [include], [only], [both]])(
      "should only use dev dependencies whatever the config says: %p",
      config => {
        const resolveDevDependencyOptionsResult = resolveDevDependencyOptions("only", config);
        expect(resolveDevDependencyOptionsResult).toEqual(only);
      }
    );
  });
});
