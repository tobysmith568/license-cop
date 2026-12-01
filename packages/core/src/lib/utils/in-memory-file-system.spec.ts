import { beforeEach, describe, expect, it } from "bun:test";
import { join } from "node:path";
import { createMemoryDir, type MemoryDir } from "./in-memory-file-system";

// Mirrors the cases file-system.spec.ts runs against the disk, so that the double and the real thing
// are held to the same rules.
describe("InMemoryFileSystem", () => {
  let dir: MemoryDir;

  beforeEach(() => {
    dir = createMemoryDir();
  });

  describe("directoryExists", () => {
    it("should be true for an existing directory", async () => {
      dir.mkdir("directory");

      const directoryPath = join(dir.path, "directory");
      const result = await dir.fileSystem.directoryExists(directoryPath);

      expect(result).toBe(true);
    });

    it("should be true for a directory that only exists because something is in it", async () => {
      dir.write({ "directory/file.txt": "hello" });

      const directoryPath = join(dir.path, "directory");
      const result = await dir.fileSystem.directoryExists(directoryPath);

      expect(result).toBe(true);
    });

    it("should be false for a missing directory", async () => {
      const missingPath = join(dir.path, "missing");
      const result = await dir.fileSystem.directoryExists(missingPath);

      expect(result).toBe(false);
    });

    it("should be false for a file", async () => {
      dir.write({ "file.txt": "hello" });

      const fileTxtPath = join(dir.path, "file.txt");
      const result = await dir.fileSystem.directoryExists(fileTxtPath);

      expect(result).toBe(false);
    });
  });

  describe("fileExists", () => {
    it("should be true for an existing file", async () => {
      dir.write({ "file.txt": "hello" });

      const fileTxtPath = join(dir.path, "file.txt");
      const result = await dir.fileSystem.fileExists(fileTxtPath);

      expect(result).toBe(true);
    });

    it("should be false for a missing file", async () => {
      const missingTxtPath = join(dir.path, "missing.txt");
      const result = await dir.fileSystem.fileExists(missingTxtPath);

      expect(result).toBe(false);
    });

    it("should be false for a directory", async () => {
      dir.mkdir("directory");

      const directoryPath = join(dir.path, "directory");
      const result = await dir.fileSystem.fileExists(directoryPath);

      expect(result).toBe(false);
    });
  });

  describe("readText", () => {
    it("should read a file as text", async () => {
      dir.write({ "file.txt": "hello" });

      const fileTxtPath = join(dir.path, "file.txt");
      const result = await dir.fileSystem.readText(fileTxtPath);

      expect(result).toBe("hello");
    });

    it("should serialize an object as JSON", async () => {
      dir.write({ "file.json": { a: 1 } });

      const fileJsonPath = join(dir.path, "file.json");
      const result = await dir.fileSystem.readText(fileJsonPath);

      expect(result).toBe('{"a":1}');
    });

    it("should reject for a missing file", async () => {
      const missingTxtPath = join(dir.path, "missing.txt");
      const act = dir.fileSystem.readText(missingTxtPath);

      await expect(act).rejects.toThrow("ENOENT");
    });

    it("should reject for a directory", async () => {
      dir.mkdir("directory");

      const directoryPath = join(dir.path, "directory");
      const act = dir.fileSystem.readText(directoryPath);

      await expect(act).rejects.toThrow("ENOENT");
    });
  });

  describe("symlinks", () => {
    it("should be followed by directoryExists and fileExists", async () => {
      dir.write({ "target/file.txt": "hello" });
      dir.symlink("link", "target");

      const linkPath = join(dir.path, "link");
      const isDirectory = await dir.fileSystem.directoryExists(linkPath);
      const fileTxtPath = join(dir.path, "link", "file.txt");
      const isFile = await dir.fileSystem.fileExists(fileTxtPath);

      expect(isDirectory).toBe(true);
      expect(isFile).toBe(true);
    });

    it("should be followed by readText", async () => {
      dir.write({ "target/file.txt": "hello" });
      dir.symlink("link", "target");

      const fileTxtPath = join(dir.path, "link", "file.txt");
      const result = await dir.fileSystem.readText(fileTxtPath);

      expect(result).toBe("hello");
    });

    it("should be neither a file nor a directory when dangling", async () => {
      dir.symlink("link", "missing");

      const linkPath = join(dir.path, "link");
      const isDirectory = await dir.fileSystem.directoryExists(linkPath);
      const linkPath2 = join(dir.path, "link");
      const isFile = await dir.fileSystem.fileExists(linkPath2);

      expect(isDirectory).toBe(false);
      expect(isFile).toBe(false);
    });

    it("should resolve to its target in realpath", async () => {
      dir.mkdir("target");
      dir.symlink("link", "target");

      const linkPath = join(dir.path, "link");
      const result = await dir.fileSystem.realpath(linkPath);

      const targetPath = join(dir.path, "target");
      expect(result).toBe(targetPath);
    });

    it("should resolve a link in the middle of a path in realpath", async () => {
      dir.write({ "target/inner/file.txt": "hello" });
      dir.symlink("link", "target");

      const fileTxtPath = join(dir.path, "link", "inner", "file.txt");
      const result = await dir.fileSystem.realpath(fileTxtPath);

      const fileTxtPath2 = join(dir.path, "target", "inner", "file.txt");
      expect(result).toBe(fileTxtPath2);
    });

    it("should resolve a chain of links", async () => {
      dir.mkdir("target");
      dir.symlink("first", "target");
      dir.symlink("second", "first");

      const secondPath = join(dir.path, "second");
      const result = await dir.fileSystem.realpath(secondPath);

      const targetPath = join(dir.path, "target");
      expect(result).toBe(targetPath);
    });

    it("should reject in realpath for a loop of links", async () => {
      dir.symlink("a", "b");
      dir.symlink("b", "a");

      const aPath = join(dir.path, "a");
      const act = dir.fileSystem.realpath(aPath);

      await expect(act).rejects.toThrow("ENOENT");
    });

    it("should reject in realpath for a dangling link", async () => {
      dir.symlink("link", "missing");

      const linkPath = join(dir.path, "link");
      const act = dir.fileSystem.realpath(linkPath);

      await expect(act).rejects.toThrow("ENOENT");
    });
  });
});
