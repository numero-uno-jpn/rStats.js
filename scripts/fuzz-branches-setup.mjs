// A setup file of scripts/fuzz-branches.config.mjs (scripts/fuzz-branches.mjs): in each test worker, V8's precise
// coverage with block counts from the start of a test file to its end, written with the transformed source of every
// module of src/ (its inline source map gives the lines of src/) to $FUZZ_BRANCHES_DIR. No coverage package needed.
import { writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { afterAll, beforeAll } from "vitest";

const session = new Session();
beforeAll(async () => {
  session.connect();
  await session.post("Profiler.enable");
  await session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: true });
});
afterAll(async () => {
  const { result } = await session.post("Profiler.takePreciseCoverage");
  await session.post("Profiler.stopPreciseCoverage");
  const src = result.filter((r) => /\/src\/.*\.ts$/.test(r.url));
  await session.post("Debugger.enable");
  const out = [];
  for (const r of src) {
    const { scriptSource } = await session.post("Debugger.getScriptSource", { scriptId: r.scriptId });
    out.push({ url: r.url, functions: r.functions, source: scriptSource });
  }
  await session.post("Debugger.disable");
  session.disconnect();
  writeFileSync(`${process.env.FUZZ_BRANCHES_DIR}/${process.pid}-${Date.now()}.json`, JSON.stringify(out));
});
