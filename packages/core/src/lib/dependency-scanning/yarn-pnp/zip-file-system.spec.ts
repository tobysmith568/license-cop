import { createTempDir, type TempDir } from "@license-cop/test-utils";
import { npath, type PortablePath } from "@yarnpkg/fslib";
import { ZipFS } from "@yarnpkg/libzip";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ZipFileSystem } from "./zip-file-system";

// The real thing, since reading real zips (Yarn's own library, WASM and all) is the only point of
// this class: the archives here are written with the same library Yarn writes its cache with.
describe("ZipFileSystem", () => {
  let dir: TempDir;
  let fileSystem: ZipFileSystem;
  let zipPath: string;

  beforeEach(async () => {
    dir = await createTempDir();
    fileSystem = new ZipFileSystem();
    zipPath = join(dir.path, "package-npm-1.0.0.zip");

    writeZip(zipPath, { "node_modules/package/package.json": '{"name":"package"}' });
  });

  afterEach(async () => {
    await dir.remove();
  });

  const inZip = (path: string) => join(zipPath, path);

  describe("inside a zip archive", () => {
    it("should read a file", async () => {
      const packageJsonInZip = inZip("node_modules/package/package.json");
      const text = await fileSystem.readText(packageJsonInZip);

      expect(text).toBe('{"name":"package"}');
    });

    it("should say a file in the archive is a file, and not a directory", async () => {
      const path = inZip("node_modules/package/package.json");

      const fileExists = await fileSystem.fileExists(path);
      expect(fileExists).toBe(true);
      const directoryExists = await fileSystem.directoryExists(path);
      expect(directoryExists).toBe(false);
    });

    it("should say a folder in the archive is a directory, and not a file", async () => {
      const path = inZip("node_modules/package");

      const directoryExists = await fileSystem.directoryExists(path);
      expect(directoryExists).toBe(true);
      const fileExists = await fileSystem.fileExists(path);
      expect(fileExists).toBe(false);
    });

    it("should say a missing file in the archive isn't there", async () => {
      const path = inZip("node_modules/package/missing.json");

      const fileExists = await fileSystem.fileExists(path);
      expect(fileExists).toBe(false);
      const directoryExists = await fileSystem.directoryExists(path);
      expect(directoryExists).toBe(false);
    });

    it("should reject reading a missing file in the archive", async () => {
      const missingJsonInZip = inZip("node_modules/package/missing.json");
      const act = fileSystem.readText(missingJsonInZip);

      await expect(act).rejects.toThrow();
    });
  });

  describe("outside a zip archive", () => {
    it("should read a file on the disk", async () => {
      const plainTxtPath = join(dir.path, "plain.txt");
      await writeFile(plainTxtPath, "hello");
      const text = await fileSystem.readText(plainTxtPath);

      expect(text).toBe("hello");
    });

    it("should tell a file on the disk from a directory", async () => {
      const folderPath = join(dir.path, "folder");
      await mkdir(folderPath);
      const plainTxtPath = join(dir.path, "plain.txt");
      await writeFile(plainTxtPath, "hello");
      const plainTxtIsFile = await fileSystem.fileExists(plainTxtPath);
      expect(plainTxtIsFile).toBe(true);
      const folderIsDirectory = await fileSystem.directoryExists(folderPath);
      expect(folderIsDirectory).toBe(true);
      const folderIsFile = await fileSystem.fileExists(folderPath);
      expect(folderIsFile).toBe(false);
      const plainTxtIsDirectory = await fileSystem.directoryExists(plainTxtPath);
      expect(plainTxtIsDirectory).toBe(false);
    });

    it("should say something that isn't on the disk isn't there", async () => {
      const missingPath = join(dir.path, "missing");
      const fileExists = await fileSystem.fileExists(missingPath);
      expect(fileExists).toBe(false);
      const directoryExists = await fileSystem.directoryExists(missingPath);
      expect(directoryExists).toBe(false);
    });

    it("should resolve a real path on the disk", async () => {
      const plainTxtPath = join(dir.path, "plain.txt");
      await writeFile(plainTxtPath, "hello");
      const resolved = await fileSystem.realpath(plainTxtPath);
      const expectedPath = await realTempPath(plainTxtPath);
      expect(resolved).toBe(expectedPath);
    });
  });

  // Yarn gives a package with peer dependencies a path under `__virtual__`, where the number after
  // the hash is how many directories up from the folder holding `__virtual__` the real one is
  describe("through a virtual path", () => {
    it("should read the real file", async () => {
      const realPath = join(dir.path, ".yarn", "real");
      await mkdir(realPath, { recursive: true });
      const realPackageJsonPath = join(dir.path, ".yarn", "real", "package.json");
      await writeFile(realPackageJsonPath, '{"name":"real"}');

      const virtualPath = join(
        dir.path,
        ".yarn",
        "__virtual__",
        "real-virtual-abc123",
        "0",
        "real"
      );
      const virtualPackageJsonPath = join(virtualPath, "package.json");
      const text = await fileSystem.readText(virtualPackageJsonPath);

      expect(text).toBe('{"name":"real"}');
    });
  });
});

const writeZip = (path: string, files: Record<string, string>) => {
  const portablePath = npath.toPortablePath(path);
  const zip = new ZipFS(portablePath, { create: true });

  for (const [filePath, contents] of Object.entries(files)) {
    const portableFilePath = `/${filePath}` as PortablePath;
    const lastSlashIndex = portableFilePath.lastIndexOf("/");
    const directory = portableFilePath.slice(0, lastSlashIndex) as PortablePath;

    zip.mkdirpSync(directory);
    zip.writeFileSync(portableFilePath, contents);
  }

  zip.saveAndClose();
};

const realTempPath = async (path: string) => {
  const { realpath } = await import("node:fs/promises");

  return await realpath(path);
};
