import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { access, readFile, realpath } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { createTempDir, tempRootEnvVariable, type TempDir } from "./temp-dir";

describe("createTempDir", () => {
  const created: TempDir[] = [];

  const create = async (options?: Parameters<typeof createTempDir>[0]) => {
    const dir = await createTempDir(options);
    created.push(dir);
    return dir;
  };

  // CI sets these for the whole run, which would otherwise change what these tests observe
  const variables = [tempRootEnvVariable, "KEEP_TEMP"];
  const original = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const variable of variables) {
      original.set(variable, process.env[variable]);
      delete process.env[variable];
    }
  });

  afterEach(async () => {
    for (const dir of created.splice(0)) {
      await dir.remove();
    }

    for (const [variable, value] of original) {
      if (value === undefined) {
        delete process.env[variable];
      } else {
        process.env[variable] = value;
      }
    }
  });

  it("should create a directory with the given prefix", async () => {
    const dir = await create({ prefix: "my-prefix-" });

    await access(dir.path);
    const baseName = basename(dir.path);
    expect(baseName).toStartWith("my-prefix-");
  });

  it("should use the OS temp dir by default", async () => {
    const dir = await create();

    const parentDirectory = dirname(dir.path);
    const tempDirectory = tmpdir();
    const realPath = await realpath(tempDirectory);
    expect(parentDirectory).toBe(realPath);
  });

  it("should create every temp dir inside the directory named by the environment variable", async () => {
    const root = await create();
    const nested = join(root.path, "not", "created", "yet");
    process.env[tempRootEnvVariable] = nested;

    try {
      const first = await create();
      const second = await create();

      const realNested = await realpath(nested);
      const firstParent = dirname(first.path);
      const secondParent = dirname(second.path);
      expect(firstParent).toBe(realNested);
      expect(secondParent).toBe(realNested);
    } finally {
      delete process.env[tempRootEnvVariable];
    }
  });

  it("should write strings as they are and objects as JSON, creating parent directories", async () => {
    const dir = await create();

    await dir.write({ "a.txt": "plain", "nested/b.json": { value: 1 } });

    const aTxtPath = join(dir.path, "a.txt");
    const plainContents = await readFile(aTxtPath, "utf8");
    expect(plainContents).toBe("plain");
    const nestedBJsonPath = join(dir.path, "nested/b.json");
    const jsonContents = await readFile(nestedBJsonPath, "utf8");
    const parsedFile = JSON.parse(jsonContents);
    expect(parsedFile).toEqual({
      value: 1
    });
  });

  it("should delete the directory when removed", async () => {
    const dir = await create();

    await dir.remove();

    const accessCheck = access(dir.path);
    await expect(accessCheck).rejects.toThrow();
  });

  it("should leave the directory behind when KEEP_TEMP is set", async () => {
    const dir = await create();
    const write = spyOnStdout();
    process.env["KEEP_TEMP"] = "1";

    try {
      await dir.remove();
    } finally {
      delete process.env["KEEP_TEMP"];
      write.restore();
    }

    await access(dir.path);
    const output = write.output();
    expect(output).toContain(dir.path);

    await dir.remove();
  });
});

const spyOnStdout = () => {
  const original = process.stdout.write.bind(process.stdout);
  let output = "";

  process.stdout.write = ((chunk: string) => {
    output += chunk;
    return true;
  }) as typeof process.stdout.write;

  return {
    output: () => output,
    restore: () => {
      process.stdout.write = original;
    }
  };
};
