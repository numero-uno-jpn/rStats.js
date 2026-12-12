// A setup file of scripts/fuzz-branches.config.mjs (scripts/fuzz-branches.mjs): in each test worker, V8's precise
// coverage with block counts from before the test file imports src/ to its end. The worker turns the coverage of every
// module of src/ into a small summary (scripts/coverage-lines.mjs: the original lines mapped and covered, the functions
// called) and writes it to $FUZZ_BRANCHES_DIR, so that a run of the whole suite writes megabytes, not the sources.
// No coverage package needed.
import { writeFileSync } from "node:fs";
import { Session } from "node:inspector/promises";
import { afterAll } from "vitest";
import { coverScript } from "./coverage-lines.mjs";

// (started here, at the top level, so that the top-level code of the modules the test file imports is counted)
const session = new Session();
session.connect();
await session.post("Profiler.enable");
await session.post("Profiler.startPreciseCoverage", { callCount: true, detailed: true });

afterAll(async () => {
  const { result } = await session.post("Profiler.takePreciseCoverage");
  await session.post("Profiler.stopPreciseCoverage");
  const src = result.filter((r) => /\/src\/.*\.ts$/.test(r.url));
  await session.post("Debugger.enable");
  const out = [];
  for (const r of src) {
    const { scriptSource } = await session.post("Debugger.getScriptSource", { scriptId: r.scriptId });
    out.push({ url: r.url, ...coverScript(scriptSource, r.functions) });
  }
  await session.post("Debugger.disable");
  session.disconnect();
  writeFileSync(`${process.env.FUZZ_BRANCHES_DIR}/${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`, JSON.stringify(out));
});
