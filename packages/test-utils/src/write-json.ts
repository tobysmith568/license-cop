import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

/** Writes `contents` as JSON to `path`, creating any missing parent directories. */
export const writeJson = async (path: string, contents: unknown): Promise<void> => {
  const pathDirectory = dirname(path);
  await mkdir(pathDirectory, { recursive: true });
  const stringifyResult = JSON.stringify(contents, null, 2);
  await writeFile(path, stringifyResult);
};
