#!/usr/bin/env node

import { defaultIo } from "./io";
import { run } from "./main";

// `run` reports every failure itself and resolves to the exit code, so there is nothing to catch
const sliceResult = process.argv.slice(2);
void run(sliceResult, defaultIo).then(exitCode => {
  process.exitCode = exitCode;
});
