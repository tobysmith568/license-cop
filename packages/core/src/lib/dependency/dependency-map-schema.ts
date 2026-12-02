import { z } from "zod";

const stringSchema = z.string();

/** A package.json or bun.lock's map of dependency names to the versions they were asked for. */
export const dependencyMapSchema = z.record(stringSchema, stringSchema);
