import { describe, expect, it } from "bun:test";
import { join } from "node:path";
import { compose } from "../../composition-root";
import { createMemoryDir } from "../../utils/in-memory-file-system";
import { FakeTreeLoader } from "./fake-tree-loader";

describe("NodeModulesEngine", () => {
  it("should scan the dependencies of a workspace member but not the member itself", async () => {
    const dir = createMemoryDir();
    dir.write({
      "package.json": { name: "project", version: "0.0.0", dependencies: { dep: "1.0.0" } }
    });

    const nodeModules = join(dir.path, "node_modules");
    const memberPath = join(nodeModules, "member");
    const depPath = join(nodeModules, "dep");
    const depPackageJsonPath = join(depPath, "package.json");
    dir.fileSystem.addFile(depPackageJsonPath, { name: "dep", version: "1.0.0", license: "MIT" });

    const member = {
      name: "member",
      version: "1.0.0",
      path: memberPath,
      isWorkspace: true,
      children: [{ name: "dep", version: "1.0.0", path: depPath }]
    };
    const treeLoader = new FakeTreeLoader([member]);
    const services = compose(undefined, { treeLoader, fileSystem: dir.fileSystem });

    const result = await services.engines.nodeModules.scan({
      workingDirectory: dir.path,
      allowedLicenses: ["MIT"],
      allowedPackages: [],
      includeDevDependencies: true,
      devDependenciesOnly: false
    });

    const found = [...result.allowedLicenses].map(pkg => pkg.name);
    expect(found).toEqual(["dep"]);
  });
});
