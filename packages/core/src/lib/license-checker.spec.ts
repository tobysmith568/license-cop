import { beforeEach, describe, expect, it } from "bun:test";
import { join, relative } from "node:path";
import { compose, type Services } from "./composition-root";
import type {
  DependencyScanningEngine,
  DependencyScanningOptions
} from "./dependency-scanning/dependency-scanning-engine";
import { EngineRegistry } from "./dependency-scanning/engine-registry";
import { LicenseChecker } from "./license-checker";
import { NotInstalledError } from "./not-installed-error";
import { OptionsNormalizer } from "./options-normalizer";
import type { CheckLicensesResult } from "./result";
import { createMemoryDir, type MemoryDir } from "./utils/in-memory-file-system";

const emptyResult = (label: string) =>
  ({ label, allowedPackages: new Set() }) as unknown as CheckLicensesResult;

class FakeEngine implements DependencyScanningEngine {
  readonly calls: DependencyScanningOptions[] = [];

  constructor(private readonly result: CheckLicensesResult) {}

  async scan(options: DependencyScanningOptions): Promise<CheckLicensesResult> {
    this.calls.push(options);

    return await Promise.resolve(this.result);
  }
}

describe("LicenseChecker", () => {
  let dir: MemoryDir;
  let services: Services;
  let nodeModules: FakeEngine;
  let pnpmStore: FakeEngine;
  let bunIsolated: FakeEngine;
  let yarnPnp: FakeEngine;
  let currentDirectory: string;

  beforeEach(() => {
    dir = createMemoryDir();
    services = compose(undefined, { fileSystem: dir.fileSystem });
    const npmEmptyResult = emptyResult("npm");
    nodeModules = new FakeEngine(npmEmptyResult);
    const pnpmEmptyResult = emptyResult("pnpm");
    pnpmStore = new FakeEngine(pnpmEmptyResult);
    const bunEmptyResult = emptyResult("bun");
    bunIsolated = new FakeEngine(bunEmptyResult);
    const pnpEmptyResult = emptyResult("pnp");
    yarnPnp = new FakeEngine(pnpEmptyResult);
    currentDirectory = process.cwd();
  });

  // Everything real except the disk and the engines, which are the part that needs real installs to
  // be useful
  const checker = () => {
    const { packageManagerDetector, installationVerifier } = services;
    const engines = new EngineRegistry({ nodeModules, pnpmStore, bunIsolated, yarnPnp });
    const optionsNormalizer = new OptionsNormalizer(() => currentDirectory);

    return new LicenseChecker(
      optionsNormalizer,
      packageManagerDetector,
      installationVerifier,
      engines
    );
  };

  const packageJson = (extra: object = {}) => ({ name: "test", version: "1.0.0", ...extra });

  const baseOptions = () => ({
    allowedLicenses: ["MIT"],
    allowedPackages: ["react"],
    workingDirectory: dir.path
  });

  describe("choosing an engine", () => {
    it("should use pnpm for a pnpm project", async () => {
      dir.write({ "package.json": packageJson({ packageManager: "pnpm@10.0.0" }) });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const pnpmEmptyResult = emptyResult("pnpm");
      expect(result).toEqual(pnpmEmptyResult);
      expect(nodeModules.calls).toHaveLength(0);
    });

    it("should use npm for an npm project", async () => {
      dir.write({ "package.json": packageJson() });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const npmEmptyResult = emptyResult("npm");
      expect(result).toEqual(npmEmptyResult);
      expect(pnpmStore.calls).toHaveLength(0);
    });

    it("should use the npm engine for yarn, which shares npm's node_modules layout", async () => {
      dir.write({ "package.json": packageJson(), "yarn.lock": "" });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const npmEmptyResult = emptyResult("npm");
      expect(result).toEqual(npmEmptyResult);
    });
  });

  describe("Plug'n'Play", () => {
    it("should use the Plug'n'Play engine for a yarn project that uses it", async () => {
      dir.write({ "package.json": packageJson(), "yarn.lock": "", ".pnp.cjs": "" });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const pnpEmptyResult = emptyResult("pnp");
      expect(result).toEqual(pnpEmptyResult);
      expect(nodeModules.calls).toHaveLength(0);
    });

    it("should use it when yarn is only named in the packageManager field", async () => {
      dir.write({
        "package.json": packageJson({ packageManager: "yarn@4.0.0" }),
        ".pnp.cjs": ""
      });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const pnpEmptyResult = emptyResult("pnp");
      expect(result).toEqual(pnpEmptyResult);
    });

    it("should scan a Plug'n'Play project that has dependencies, which has no node_modules", async () => {
      dir.write({
        "package.json": packageJson({ dependencies: { react: "19.0.0" } }),
        "yarn.lock": "",
        ".pnp.cjs": ""
      });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const pnpEmptyResult = emptyResult("pnp");
      expect(result).toEqual(pnpEmptyResult);
    });

    it("should not look for Plug'n'Play files in projects of other package managers", async () => {
      dir.write({ "package.json": packageJson(), ".pnp.cjs": "" });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const npmEmptyResult = emptyResult("npm");
      expect(result).toEqual(npmEmptyResult);
      expect(yarnPnp.calls).toHaveLength(0);
    });
  });

  describe("installation", () => {
    it("should refuse a project that has dependencies but isn't installed, without scanning it", async () => {
      dir.write({ "package.json": packageJson({ dependencies: { react: "19.0.0" } }) });

      const baseOptionsResult = baseOptions();
      const act = checker().check(baseOptionsResult);

      await expect(act).rejects.toThrow(NotInstalledError);
      expect(nodeModules.calls).toHaveLength(0);
    });

    it("should scan a project that has dependencies and is installed", async () => {
      dir.write({
        "package.json": packageJson({ dependencies: { react: "19.0.0" } }),
        "node_modules/.keep": ""
      });

      const baseOptionsResult = baseOptions();
      const result = await checker().check(baseOptionsResult);

      const npmEmptyResult = emptyResult("npm");
      expect(result).toEqual(npmEmptyResult);
    });
  });

  describe("options", () => {
    beforeEach(() => {
      dir.write({ "package.json": packageJson() });
    });

    it("should pass the options on to the engine", async () => {
      await checker().check({
        ...baseOptions(),
        includeDevDependencies: true,
        devDependenciesOnly: true
      });

      expect(nodeModules.calls).toEqual([
        {
          allowedLicenses: ["MIT"],
          allowedPackages: ["react"],
          workingDirectory: dir.path,
          includeDevDependencies: true,
          devDependenciesOnly: true
        }
      ]);
    });

    it("should default the dev dependency options to false", async () => {
      const baseOptionsResult = baseOptions();
      await checker().check(baseOptionsResult);

      const [options] = nodeModules.calls as [DependencyScanningOptions];
      expect(options.includeDevDependencies).toBe(false);
      expect(options.devDependenciesOnly).toBe(false);
    });

    it("should resolve a relative working directory against the current directory", async () => {
      const cwdResult = process.cwd();
      const relativeDirectory = relative(cwdResult, dir.path);

      await checker().check({ ...baseOptions(), workingDirectory: relativeDirectory });

      const [options] = nodeModules.calls as [DependencyScanningOptions];
      const cwdResult2 = process.cwd();
      const joinedPath = join(cwdResult2, relativeDirectory);
      expect(options.workingDirectory).toBe(joinedPath);
    });

    it("should default the working directory to the current directory", async () => {
      currentDirectory = dir.path;

      await checker().check({ allowedLicenses: [], allowedPackages: [] });

      const [options] = nodeModules.calls as [DependencyScanningOptions];
      expect(options.workingDirectory).toBe(dir.path);
    });
  });

  it("should throw when the working directory has no package.json", async () => {
    const baseOptionsResult = baseOptions();
    const act = checker().check(baseOptionsResult);

    await expect(act).rejects.toThrow("Cannot find the file");
  });
});
