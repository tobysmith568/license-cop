import { createTempDir, type TempDir } from "@license-cop/test-utils";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "bun:test";
import { mkdir, symlink } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { toInclusion } from "../inclusion";
import { LockfilePnpmHierarchyReader } from "./pnpm-hierarchy-reader";

// A real (hand-built) pnpm install, since the point of this class is how it drives pnpm's own
// library. The project has two prod packages (`prod` -> `prod-child`), a dev one and an optional
// one.
describe("LockfilePnpmHierarchyReader", () => {
  const reader = new LockfilePnpmHierarchyReader();

  let dir: TempDir;

  beforeAll(async () => {
    dir = await createTempDir();
    await createPnpmProject(dir);
  });

  afterAll(async () => {
    await dir.remove();
  });

  const read = async (includeDevDependencies: boolean, devDependenciesOnly: boolean) => {
    const inclusion = toInclusion({ includeDevDependencies, devDependenciesOnly });
    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    const hierarchy = hierarchies[dir.path];
    const names = (nodes: { name: string }[] | undefined) => (nodes ?? []).map(n => n.name);

    return {
      dependencies: names(hierarchy?.dependencies),
      devDependencies: names(hierarchy?.devDependencies),
      optionalDependencies: names(hierarchy?.optionalDependencies)
    };
  };

  it("should read production and optional dependencies by default", async () => {
    const result = await read(false, false);

    expect(result).toEqual({
      dependencies: ["prod"],
      devDependencies: [],
      optionalDependencies: ["optional"]
    });
  });

  it("should also read dev dependencies when they're included", async () => {
    const result = await read(true, false);

    expect(result).toEqual({
      dependencies: ["prod"],
      devDependencies: ["dev"],
      optionalDependencies: ["optional"]
    });
  });

  it("should only read dev dependencies when only they are wanted", async () => {
    const result = await read(false, true);

    expect(result).toEqual({
      dependencies: [],
      devDependencies: ["dev"],
      optionalDependencies: []
    });
  });

  it("should read the whole depth of the tree, with where each package is installed", async () => {
    const inclusion = toInclusion({ includeDevDependencies: false, devDependenciesOnly: false });

    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    const prod = hierarchies[dir.path]?.dependencies?.[0];
    const mapResult = prod?.dependencies?.map(child => child.name);
    expect(mapResult).toEqual(["prod-child"]);
    const prod100Path = join(".pnpm", "prod@1.0.0");
    expect(prod?.path).toContain(prod100Path);
  });
});

// A lockfile alone is enough to walk, so these only write the part of an install that matters to
// each case: the current lockfile, and what pnpm recorded as skipped
describe("LockfilePnpmHierarchyReader, walking the lockfile", () => {
  const reader = new LockfilePnpmHierarchyReader();
  const inclusion = toInclusion({ includeDevDependencies: false, devDependenciesOnly: false });

  let dir: TempDir;

  beforeEach(async () => {
    dir = await createTempDir();
  });

  afterEach(async () => {
    await dir.remove();
  });

  const install = async (lockfile: string, skipped: string[] = []) => {
    await dir.write({
      "node_modules/.modules.yaml": `layoutVersion: 5
nodeLinker: isolated
skipped: [${skipped.join(", ")}]
virtualStoreDir: .pnpm
virtualStoreDirMaxLength: 120
`,
      "node_modules/.pnpm/lock.yaml": lockfile
    });
  };

  const lockfileOf = (importer: string, snapshots: string) => `lockfileVersion: '9.0'

importers:

  .:
${importer}

packages:
${snapshots
  .split("\n")
  .filter(line => /^ {2}\S/.test(line))
  .map(line => `${line.replace(/:.*$/, "")}:\n    resolution: {integrity: sha512-AAAA}\n`)
  .join("\n")}
snapshots:
${snapshots}
`;

  it("should name a package that is shared, or part of a cycle, only after it has been expanded", async () => {
    const lockfileOfResult = lockfileOf(
      `    dependencies:
      a:
        specifier: 1.0.0
        version: 1.0.0
      c:
        specifier: 1.0.0
        version: 1.0.0`,
      `
  a@1.0.0:
    dependencies:
      b: 1.0.0

  b@1.0.0:
    dependencies:
      a: 1.0.0

  c@1.0.0:
    dependencies:
      b: 1.0.0
`
    );
    await install(lockfileOfResult);

    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    const [a, c] = hierarchies[dir.path]?.dependencies ?? [];
    const mapResult = a?.dependencies?.map(node => node.name);
    expect(mapResult).toEqual(["b"]);
    const mapResult2 = a?.dependencies?.[0]?.dependencies?.map(node => node.name);
    expect(mapResult2).toEqual(["a"]);
    expect(a?.dependencies?.[0]?.dependencies?.[0]?.dependencies).toBeUndefined();
    const mapResult3 = c?.dependencies?.map(node => node.name);
    expect(mapResult3).toEqual(["b"]);
    expect(c?.dependencies?.[0]?.dependencies).toBeUndefined();
  });

  it("should leave out an optional dependency that pnpm skipped installing", async () => {
    const lockfileOfResult = lockfileOf(
      `    dependencies:
      a:
        specifier: 1.0.0
        version: 1.0.0`,
      `
  a@1.0.0:
    optionalDependencies:
      other-platform: 1.0.0

  other-platform@1.0.0:
    optional: true
`
    );
    await install(lockfileOfResult, ["other-platform@1.0.0"]);

    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    const a = hierarchies[dir.path]?.dependencies?.[0];
    expect(a?.dependencies).toEqual([]);
  });

  it("should keep a link to another directory, where it points", async () => {
    const lockfileOfResult = lockfileOf(
      `    dependencies:
      member:
        specifier: workspace:*
        version: link:../member`,
      ""
    );
    await install(lockfileOfResult);

    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    const member = hierarchies[dir.path]?.dependencies?.[0];
    const memberPath = join(dir.path, "..", "member");
    expect(member?.path).toBe(memberPath);
    expect(member?.version).toBe("link:../member");
  });

  it("should find nothing for a project with no current lockfile", async () => {
    const hierarchies = await reader.read([dir.path], dir.path, inclusion);

    expect(hierarchies).toEqual({ [dir.path]: {} });
  });
});

const createPnpmProject = async (dir: TempDir) => {
  const lockfile = `lockfileVersion: '9.0'

settings:
  autoInstallPeers: true
  excludeLinksFromLockfile: false

importers:

  .:
    dependencies:
      prod:
        specifier: 1.0.0
        version: 1.0.0
    devDependencies:
      dev:
        specifier: 1.0.0
        version: 1.0.0
    optionalDependencies:
      optional:
        specifier: 1.0.0
        version: 1.0.0

packages:

  dev@1.0.0:
    resolution: {integrity: sha512-AAAA}

  optional@1.0.0:
    resolution: {integrity: sha512-AAAA}

  prod-child@1.0.0:
    resolution: {integrity: sha512-AAAA}

  prod@1.0.0:
    resolution: {integrity: sha512-AAAA}

snapshots:

  dev@1.0.0: {}

  optional@1.0.0:
    optional: true

  prod-child@1.0.0: {}

  prod@1.0.0:
    dependencies:
      prod-child: 1.0.0
`;

  const modulesYaml = `hoistPattern:
  - '*'
hoistedDependencies: {}
included:
  dependencies: true
  devDependencies: true
  optionalDependencies: true
injectedDeps: {}
layoutVersion: 5
nodeLinker: isolated
packageManager: pnpm@10.28.1
pendingBuilds: []
prunedAt: Mon, 01 Jan 2026 00:00:00 GMT
publicHoistPattern: []
registries:
  default: https://registry.npmjs.org/
skipped: []
storeDir: /tmp/store
virtualStoreDir: .pnpm
virtualStoreDirMaxLength: 120
`;

  await dir.write({
    "package.json": {
      name: "fixture",
      version: "0.0.0",
      dependencies: { prod: "1.0.0" },
      devDependencies: { dev: "1.0.0" },
      optionalDependencies: { optional: "1.0.0" }
    },
    "pnpm-lock.yaml": lockfile,
    "node_modules/.modules.yaml": modulesYaml,
    "node_modules/.pnpm/lock.yaml": lockfile
  });

  const modulesDir = join(dir.path, "node_modules");
  const virtualStore = (name: string) => join(modulesDir, ".pnpm", `${name}@1.0.0`, "node_modules");
  const link = async (linkPath: string, target: string) => {
    const linkDirectory = dirname(linkPath);
    await mkdir(linkDirectory, { recursive: true });
    const linkDirectory2 = dirname(linkPath);
    const relativePath = relative(linkDirectory2, target);
    await symlink(relativePath, linkPath);
  };

  for (const name of ["prod", "prod-child", "dev", "optional"]) {
    await dir.write({
      [join("node_modules/.pnpm", `${name}@1.0.0`, "node_modules", name, "package.json")]: {
        name,
        version: "1.0.0",
        license: "MIT"
      }
    });
  }

  const prodVirtualStore = virtualStore("prod");
  const prodChildPath = join(prodVirtualStore, "prod-child");
  const prodChildVirtualStore = virtualStore("prod-child");
  const prodChildPath2 = join(prodChildVirtualStore, "prod-child");
  await link(prodChildPath, prodChildPath2);
  const prodPath = join(modulesDir, "prod");
  const prodVirtualStore2 = virtualStore("prod");
  const prodPath2 = join(prodVirtualStore2, "prod");
  await link(prodPath, prodPath2);
  const devPath = join(modulesDir, "dev");
  const devVirtualStore = virtualStore("dev");
  const devPath2 = join(devVirtualStore, "dev");
  await link(devPath, devPath2);
  const optionalPath = join(modulesDir, "optional");
  const optionalVirtualStore = virtualStore("optional");
  const optionalPath2 = join(optionalVirtualStore, "optional");
  await link(optionalPath, optionalPath2);
};
