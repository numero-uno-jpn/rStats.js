#!/usr/bin/env node
/**
 * Export JSON-serialisable base calls of every public function, for the round-trip test of @numero-uno-jpn/rstats-ui
 * (its test/fixtures/calls.json): the calls the TSDoc @example blocks make (the base calls of verify-claims.mjs), and,
 * with --fuzz, for a function whose examples give none, the first calls of its fuzz1351 test.
 *
 *   node scripts/rstats-cs/export-base-calls.mjs --out <file> [--functions a,b] [--fuzz] [--max 3] [--timeout 15000]
 *        [--tmp <dir>]
 *
 * The arguments are encoded by lib/calls-worker.mjs (a fitted model as the call that produced it: { $call, args }); a
 * call is written only when the decoded arguments reproduce the recorded result. Functions without a written call are
 * listed with the reasons. Runs the library from src (bundled with esbuild), so the file belongs to the commit it was
 * made from (recorded in the header with the version).
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SPEC = join(ROOT, "spec/rstats-cs");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const has = (name) => argv.includes(`--${name}`);
const out = flag("out");
if (!out) { console.error("usage: export-base-calls.mjs --out <file> [--functions a,b] [--fuzz] [--max 3]"); process.exit(2); }
const TIMEOUT = Number(flag("timeout", "15000"));
const MAX = Number(flag("max", "3"));
// verify-claims.mjs reads --tmp when it is imported (its bundle and fuzz recordings go there)
if (!has("tmp")) process.argv.push("--tmp", join(tmpdir(), "rstats-cs-base-calls"));
const { bundle, recordFuzz } = await import("./verify-claims.mjs");

class Runner {
  constructor(bundlePath) { this.bundlePath = bundlePath; this.seq = 0; }
  async start() {
    this.worker = new Worker(join(ROOT, "scripts/rstats-cs/lib/calls-worker.mjs"), { workerData: { bundle: this.bundlePath },
      resourceLimits: { maxOldGenerationSizeMb: 2048 } });
    this.pending = new Map();
    this.worker.on("message", (m) => { if (m.ready) this.ready?.(); else this.pending.get(m.id)?.(m); });
    this.worker.on("error", (e) => { for (const r of this.pending.values()) r({ internal: String(e?.message ?? e) }); this.pending.clear(); this.dead = true; });
    this.dead = false;
    await new Promise((r) => { this.ready = r; });
  }
  async request(msg, timeout = TIMEOUT) {
    if (this.dead) await this.start();
    const id = ++this.seq;
    const answer = await new Promise((resolveP) => {
      const timer = setTimeout(async () => { this.pending.delete(id); await this.worker.terminate(); this.dead = true; resolveP({ timeout: true }); }, timeout);
      this.pending.set(id, (m) => { clearTimeout(timer); this.pending.delete(id); resolveP(m); });
      this.worker.postMessage({ ...msg, id });
    });
    if (this.dead) await this.start();
    return answer;
  }
  stop() { return this.worker.terminate(); }
}

const catalog = JSON.parse(readFileSync(join(SPEC, "catalog.json"), "utf8")).catalog;
const only = flag("functions")?.split(",").map((s) => s.trim()).filter(Boolean);
const entries = only ? catalog.filter((entry) => only.includes(entry.name)) : catalog;
const bundlePath = await bundle();
const runner = new Runner(bundlePath);
await runner.start();
const functions = [];
const skipped = [];
const started = Date.now();
for (const entry of entries) {
  const spec = JSON.parse(readFileSync(join(SPEC, entry.spec), "utf8"));
  const name = spec.function.name;
  const examples = spec.documentation?.tsdoc?.examples ?? [];
  let answer = await runner.request({ type: "record", fn: name, examples, recordings: [], max: MAX }, TIMEOUT * 4);
  let reasons = answer.timeout ? ["time limit"] : answer.internal ? ["internal: " + answer.internal] : (answer.skipped ?? []).map((s) => s.reason);
  if (!answer.calls?.length && answer.recorded === 0) reasons = examples.length ? ["the examples make no call"] : ["no example"];
  if (!answer.calls?.length && has("fuzz") && (spec.verification?.fuzz ?? []).length) {
    const recorded = await recordFuzz(spec, MAX);
    if (recorded.lines.length) {
      answer = await runner.request({ type: "record", fn: name, examples: [], recordings: recorded.lines, max: MAX }, TIMEOUT * 4);
      if (!answer.calls?.length) reasons = [...reasons, ...(answer.timeout ? ["fuzz1351: time limit"] : (answer.skipped ?? []).map((s) => "fuzz1351: " + s.reason))];
    } else {
      reasons = [...reasons, "fuzz1351: no recorded call"];
    }
  }
  if (answer.calls?.length) {
    functions.push({ name, contractId: spec.function.id, subpaths: spec.implementations?.typescript?.subpaths ?? [], calls: answer.calls });
  } else {
    skipped.push({ name, contractId: spec.function.id, reasons: [...new Set(reasons)] });
  }
  if ((functions.length + skipped.length) % 100 === 0) console.log(`${functions.length + skipped.length}/${entries.length} (${Math.round((Date.now() - started) / 1000)} s)`);
}
await runner.stop();

const pkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
let commit = null;
try { commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch {}
const result = {
  formatVersion: "1.0.0",
  generatedBy: "rStats.js scripts/rstats-cs/export-base-calls.mjs",
  rstats: { name: pkg.name, version: pkg.version, commit },
  encoding: "numbers, strings, booleans, null as JSON; { $num } for -0, NaN and the infinities; { $undefined: true }; { $typed, values } for typed arrays; { $call, args } for an object returned by a library function",
  summary: { functions: entries.length, withCalls: functions.length, calls: functions.reduce((n, f) => n + f.calls.length, 0), skipped: skipped.length },
  functions,
  skipped,
};
mkdirSync(dirname(resolve(out)), { recursive: true });
writeFileSync(resolve(out), JSON.stringify(result) + "\n");
console.log(JSON.stringify(result.summary), `(${Math.round((Date.now() - started) / 1000)} s) -> ${out}`);
const reasonCounts = new Map();
for (const s of skipped) for (const r of s.reasons) { const key = r.replace(/: .*/, ""); reasonCounts.set(key, (reasonCounts.get(key) ?? 0) + 1); }
console.log([...reasonCounts].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${n} ${r}`).join("\n"));
