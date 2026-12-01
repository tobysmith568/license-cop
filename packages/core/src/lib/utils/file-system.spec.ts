import { createTempDir, type TempDir } from "@license-cop/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdir, symlink } from "node:fs/promises";
import { join } from "node:path";
import { NodeFileSystem } from "./file-system";

const fileSystem = new NodeFileSystem();

describe("directoryExists", () => {
  let dir: TempDir;

  beforeEach(async () => {
    dir = await createTempDir();
  });

  afterEach(async () => {
    await dir.remove();
  });

  it("should be true for an existing directory", async () => {
    const directoryPath = join(dir.path, "directory");
    await mkdir(directoryPath);

    const directoryPath2 = join(dir.path, "directory");
    const result = await fileSystem.directoryExists(directoryPath2);

    expect(result).toBe(true);
  });

  it("should be false for a missing directory", async () => {
    const missingPath = join(dir.path, "missing");
    const result = await fileSystem.directoryExists(missingPath);

    expect(result).toBe(false);
  });

  it("should be false for a file", async () => {
    await dir.write({ "file.txt": "hello" });

    const fileTxtPath = join(dir.path, "file.txt");
    const result = await fileSystem.directoryExists(fileTxtPath);

    expect(result).toBe(false);
  });
});

describe("fileExists", () => {
  let dir: TempDir;

  beforeEach(async () => {
    dir = await createTempDir();
  });

  afterEach(async () => {
    await dir.remove();
  });

  it("should be true for an existing file", async () => {
    await dir.write({ "file.txt": "hello" });

    const fileTxtPath = join(dir.path, "file.txt");
    const result = await fileSystem.fileExists(fileTxtPath);

    expect(result).toBe(true);
  });

  it("should be false for a missing file", async () => {
    const missingTxtPath = join(dir.path, "missing.txt");
    const result = await fileSystem.fileExists(missingTxtPath);

    expect(result).toBe(false);
  });

  it("should be false for a directory", async () => {
    const directoryPath = join(dir.path, "directory");
    await mkdir(directoryPath);

    const directoryPath2 = join(dir.path, "directory");
    const result = await fileSystem.fileExists(directoryPath2);

    expect(result).toBe(false);
  });
});

describe("readText", () => {
  let dir: TempDir;

  beforeEach(async () => {
    dir = await createTempDir();
  });

  afterEach(async () => {
    await dir.remove();
  });

  it("should read a file as text", async () => {
    await dir.write({ "file.txt": "hello" });

    const fileTxtPath = join(dir.path, "file.txt");
    const result = await fileSystem.readText(fileTxtPath);

    expect(result).toBe("hello");
  });
});

describe("realpath", () => {
  let dir: TempDir;

  beforeEach(async () => {
    dir = await createTempDir();
  });

  afterEach(async () => {
    await dir.remove();
  });

  it("should resolve a symlink to its target", async () => {
    const targetPath = join(dir.path, "target");
    await mkdir(targetPath);
    const targetPath2 = join(dir.path, "target");
    const linkPath = join(dir.path, "link");
    await symlink(targetPath2, linkPath);

    const linkPath2 = join(dir.path, "link");
    const result = await fileSystem.realpath(linkPath2);

    const targetPath3 = join(dir.path, "target");
    const realpathResult = await fileSystem.realpath(targetPath3);
    expect(result).toBe(realpathResult);
  });
});
