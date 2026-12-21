#!/usr/bin/env node
/**
 * rStats-CS A4: check the claims an LLM wrote (llm-fill.mjs) by running the library.
 *
 *   node scripts/rstats-cs/verify-claims.mjs --dir <out-dir of llm-fill> (--functions a,b | --sample <file>)
 *        [--timeout 15000] [--no-fuzz] [--tmp <dir>] [--no-write]
 *
 * The library is bundled with esbuild (every public export in one scope, as test/helpers/exampleValues.ts) into the
 * tmp directory; each function gets a worker (lib/verify-worker.mjs) and every request a time limit (the worker is
 * terminated and restarted on a timeout).
 *
 * Base calls: the calls of the function made by its TSDoc @example blocks (run with the function replaced by a
 * recorder); when the examples give none and the function has fuzz1351 cases, the arguments of its first calls in its
 * fuzz1351 test (vitest with the defining module mocked by a recorder that writes the v8-serialized arguments). A base
 * call must run without error; fitClass is the name of the library function that returned the first object argument.
 *
 * Claims and outcomes (verified: provenance becomes verified; refuted: the value is removed, reported, and the field
 * pending again when nothing of it is left; unverifiable: kept with provenance llm):
 * - constraint (per control): candidates at each bound (just inside, just outside), a non-integer for isInteger, a value
 *   outside an allowed set, set on a base call where the option applies (element 0 of an array; an array the base call
 *   does not give: unverifiable). Every candidate the constraint calls invalid must throw and every valid one must not
 *   (refutedBy: "invalid value accepted" or "valid value threw"). No base call, or no invalid candidate run:
 *   unverifiable. An allowed set that restates the type is not written by llm-fill.
 * - applies (per option field with a conditional): an expression whose identifiers have values in a base call (fitClass,
 *   option values or their defaults; overload never) and is false there: the option set to its test value must throw or
 *   leave the result unchanged (refuted when the result changes). "always", or no base call where it is false:
 *   unverifiable ("effect" counts the always-claims whose option changed a base result).
 * - error (per error condition): the trigger call must throw an error of the library whose message matches the claimed
 *   fragment (messageMatches). No throw: refuted. Another error, an engine error ("Cannot read properties"), a setup
 *   call that throws or a timeout: unverifiable. The message is recorded (observedMessage).
 * - label / choice (mechanical, no run): both languages, lengths (en <= 48, ja <= 24 characters for labels), Japanese
 *   script in ja, no placeholder text, no obvious type contradiction. A passing label is counted verified-mechanical
 *   and keeps provenance llm (verified means checked by running); a failing one is removed.
 * Output: <dir>/verify-summary.json and <dir>/verify-summary.md; the contracts in <dir> are updated (unless --no-write).
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import { spawn } from "node:child_process";
import { homedir } from "node:os";
import { build } from "esbuild";
import { parseExpression, evaluate, identifiersOf, ALWAYS } from "./lib/expressions.mjs";
import { controlsOf, choicesOf } from "./llm-fill.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SPEC = join(ROOT, "spec/rstats-cs");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };
const has = (name) => argv.includes(`--${name}`);
const TIMEOUT = Number(flag("timeout", "15000"));
const TMP = resolve(flag("tmp", join(homedir(), ".claude/jobs/e76da9c2/tmp/a3/verify")));

// ---------------------------------------------------------------------------------------------------------------
// The bundle and the workers.

export async function bundle() {
  mkdirSync(TMP, { recursive: true });
  const entries = readdirSync(join(ROOT, "src/entries")).filter((f) => f.endsWith(".ts")).map((f) => f.replace(/\.ts$/, ""));
  const entry = join(TMP, "scope-entry.ts");
  writeFileSync(entry, [
    `import * as R from ${JSON.stringify(join(ROOT, "src/index.ts"))};`,
    ...entries.map((e, i) => `import * as E${i} from ${JSON.stringify(join(ROOT, `src/entries/${e}.ts`))};`),
    `export const scope = { ...R, ${entries.map((_, i) => `...E${i}`).join(", ")} };`,
  ].join("\n"));
  const out = join(TMP, "rstats-scope.mjs");
  await build({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "error" });
  return out;
}

class Runner {
  constructor(bundlePath, init) { this.bundlePath = bundlePath; this.init = init; this.seq = 0; }
  async start() {
    // a heap limit, so that a call that allocates without bound ends the worker (an error, then a fresh worker) rather
    // than the process
    this.worker = new Worker(join(ROOT, "scripts/rstats-cs/lib/verify-worker.mjs"), { workerData: { bundle: this.bundlePath },
      resourceLimits: { maxOldGenerationSizeMb: 2048 } });
    this.dead = false;
    this.pending = new Map();
    this.worker.on("message", (m) => { if (m.ready) this.readyResolve?.(); else this.pending.get(m.id)?.(m); });
    this.worker.on("error", (e) => { this.dead = true; for (const r of this.pending.values()) r({ internal: String(e?.message ?? e) }); this.pending.clear(); });
    await new Promise((r) => { this.readyResolve = r; });
    this.initAnswer = await this.raw({ ...this.init, type: "init" }, TIMEOUT * 4);
    return this.initAnswer;
  }
  raw(msg, timeout = TIMEOUT) {
    const id = ++this.seq;
    return new Promise((resolveP) => {
      const timer = setTimeout(async () => {
        this.pending.delete(id);
        await this.worker.terminate();
        resolveP({ timeout: true });
      }, timeout);
      this.pending.set(id, (m) => { clearTimeout(timer); this.pending.delete(id); resolveP(m); });
      this.worker.postMessage({ ...msg, id });
    });
  }
  async request(msg) {
    const r = await this.raw(msg);
    if (r.timeout || this.dead) await this.start(); // a fresh worker with the same base calls
    return r;
  }
  stop() { return this.worker.terminate(); }
}

// ---------------------------------------------------------------------------------------------------------------
// fuzz1351 recordings.

export async function recordFuzz(spec, n = 3) {
  const impl = spec.implementations.typescript;
  const experiments = [...new Set((spec.verification?.fuzz ?? []).map((f) => f.experiment))];
  const tests = readdirSync(join(ROOT, "test"));
  for (const ex of experiments) {
    const file = tests.find((t) => t === `${ex}.test.ts`) ?? tests.find((t) => t.startsWith(ex) && t.endsWith(".test.ts"));
    if (!file) continue;
    const dir = join(TMP, "rec");
    mkdirSync(dir, { recursive: true });
    const out = join(dir, `${spec.function.name}.b64`);
    rmSync(out, { force: true });
    const setup = join(dir, `setup-${spec.function.name}.ts`);
    writeFileSync(setup, `import { vi } from "vitest";
import { appendFileSync } from "node:fs";
import { serialize } from "node:v8";
vi.mock(${JSON.stringify(join(ROOT, impl.source))}, async (importOriginal) => {
  const m: Record<string, unknown> = await importOriginal();
  const f = m[${JSON.stringify(impl.symbol)}] as (...a: unknown[]) => unknown;
  let k = 0;
  return { ...m, [${JSON.stringify(impl.symbol)}]: function (this: unknown, ...args: unknown[]) {
    if (k < ${n}) { try { appendFileSync(${JSON.stringify(out)}, serialize(args).toString("base64") + "\\n"); k++; } catch {} }
    return f.apply(this, args);
  } };
});
`);
    const config = join(dir, "vitest.rec.config.mjs");
    writeFileSync(config, `export default { root: ${JSON.stringify(ROOT)}, test: { include: ["test/${file}"], setupFiles: [${JSON.stringify(setup)}], testTimeout: 120000 } };\n`);
    const child = spawn("npx", ["vitest", "run", "--config", config], { cwd: ROOT, stdio: "ignore", env: { ...process.env } });
    const t0 = Date.now();
    await new Promise((res) => {
      const poll = setInterval(() => {
        const lines = existsSync(out) ? readFileSync(out, "utf8").split("\n").filter(Boolean).length : 0;
        if (lines >= n || Date.now() - t0 > 120_000 || child.exitCode !== null) { clearInterval(poll); child.kill("SIGKILL"); res(); }
      }, 500);
    });
    const lines = existsSync(out) ? readFileSync(out, "utf8").split("\n").filter(Boolean) : [];
    if (lines.length) return { lines, file };
  }
  return { lines: [], file: undefined };
}

// ---------------------------------------------------------------------------------------------------------------
// Claims.

const PLACEHOLDER = /\b(TODO|TBD|FIXME|placeholder|lorem)\b|\?\?|<[^>]*>|\.\.\.|…|^label$|^ラベル$/i;
function checkLabel(ctl, node) {
  const en = ctl.label ?? "", jaLabel = ctl.localized?.ja?.label ?? "";
  const problems = [];
  if (!en.trim() || !jaLabel.trim()) problems.push("missing language");
  if (en.length > 48) problems.push(`en too long (${en.length})`);
  if ([...jaLabel].length > 24) problems.push(`ja too long (${[...jaLabel].length})`);
  if (jaLabel && !/[぀-ヿ㐀-鿿]/.test(jaLabel)) problems.push("ja has no Japanese script");
  if (PLACEHOLDER.test(en) || PLACEHOLDER.test(jaLabel)) problems.push("placeholder text");
  const t = (node.tsType ?? "").replace(/\s*\|\s*undefined/g, "");
  if (t === "boolean" && /^(number|count|size|level|value|amount) of\b/i.test(en)) problems.push("number label on a boolean");
  if (t === "number" && /^(use|whether|enable|disable|show|include)\b/i.test(en)) problems.push("switch label on a number");
  return problems;
}
function checkChoice(ch) {
  const problems = [];
  if (!ch.help?.trim() || !ch.localized?.ja?.help?.trim()) problems.push("missing language");
  if (ch.localized?.ja?.help && !/[぀-ヿ㐀-鿿]/.test(ch.localized.ja.help)) problems.push("ja has no Japanese script");
  if (PLACEHOLDER.test(ch.help ?? "") || PLACEHOLDER.test(ch.localized?.ja?.help ?? "")) problems.push("placeholder text");
  if ((ch.help ?? "").length > 140) problems.push("en too long");
  return problems;
}

/** Where a control's value goes in a base call: { position, keys } (null when no position fits the base). */
function placement(spec, path, base) {
  const [first, ...keys] = path.split(".");
  const positions = [...new Set(spec.contract.overloads.flatMap((o) => (o.arguments ?? []).filter((a) => a.id === first).map((a) => a.position)))];
  for (const p of positions) {
    const shape = base.shape[p - 1];
    if (keys.length > 0) {
      if (shape === undefined || shape === "undefined" || shape === "object") return { position: p, keys };
    } else if (shape !== undefined && shape !== "undefined") return { position: p, keys };
  }
  return null;
}

const isNum = (x) => typeof x === "number" && Number.isFinite(x);
/** The candidates of a constraint: values near each bound, a non-integer, outside/inside an allowed set. */
function candidates(items) {
  const out = new Set();
  const integer = items.some((i) => /isInteger/.test(i.expression));
  for (const it of items) {
    for (const m of it.expression.matchAll(/value\s*(>=|<=|>|<|==)\s*(-?[\d.eE+-]+|"[^"]*")/g)) {
      const raw = m[2];
      if (raw.startsWith('"')) { out.add(JSON.parse(raw)); continue; }
      const c = Number(raw);
      if (!isNum(c)) continue;
      const d = integer ? 1 : Math.max(1e-6, Math.abs(c) * 1e-6);
      out.add(c); out.add(c - d); out.add(c + d);
    }
    if (it.kind === "enum") out.add(/"/.test(it.expression) ? "__not_an_allowed_value__" : -987654.5);
  }
  if (integer) {
    const nums = [...out].filter(isNum);
    const ok = nums.find((x) => Number.isInteger(x) && items.every((i) => safeEval(i.expression, x) !== false)) ?? 2;
    out.add(ok); out.add(ok + 0.5);
  }
  return [...out].filter((x) => x !== -0);
}
function safeEval(expression, value) {
  try { return evaluate(parseExpression(expression), { value }); } catch { return undefined; }
}

export async function verifyFunction(spec, answers, bundlePath, opts = {}) {
  const name = spec.function.name;
  const controls = controlsOf(spec);
  const claims = [];
  const examples = spec.documentation?.tsdoc?.examples ?? [];
  let runner = new Runner(bundlePath, { fn: name, examples, recordings: [] });
  let init = await runner.start();
  let baseSource = init.bases?.length ? "example" : "none";
  if (!init.bases?.length && opts.fuzz !== false && (spec.verification?.fuzz ?? []).length) {
    const rec = await recordFuzz(spec);
    if (rec.lines.length) {
      await runner.stop();
      runner = new Runner(bundlePath, { fn: name, examples: [], recordings: rec.lines });
      init = await runner.start();
      baseSource = init.bases?.length ? `fuzz1351 (${rec.file})` : `fuzz1351 recorded but not replayable (${rec.file})`;
    }
  }
  const bases = init.bases ?? [];

  // labels and choices
  for (const ctl of spec.interface?.controls ?? []) {
    const c = controls.find((x) => x.path === ctl.argument);
    if (ctl.provenance?.label === "llm") {
      const problems = checkLabel(ctl, c?.node ?? {});
      claims.push({ kind: "label", path: ctl.argument, outcome: problems.length ? "refuted" : "verified", note: problems.join("; "), en: ctl.label, ja: ctl.localized?.ja?.label });
      if (problems.length && opts.write) { delete ctl.label; if (ctl.localized?.ja) delete ctl.localized.ja.label; ctl.provenance.label = undefined; }
    }
    for (const ch of ctl.choices ?? []) {
      if (ch.provenance?.help !== "llm") continue;
      const problems = checkChoice(ch);
      claims.push({ kind: "choice", path: `${ctl.argument}=${ch.value}`, outcome: problems.length ? "refuted" : "verified", note: problems.join("; ") });
    }
    if (opts.write) {
      if (ctl.provenance) ctl.provenance = Object.fromEntries(Object.entries(ctl.provenance).filter(([, v]) => v !== undefined));
      ctl.choices = ctl.choices?.filter((ch) => checkChoice(ch).length === 0);
      if (ctl.choices?.length === 0) { delete ctl.choices; delete ctl.provenance?.choices; }
    }
  }

  // constraints
  for (const c of controls) {
    const items = [...new Map(c.nodes.flatMap((n) => (n.provenance?.constraints === "llm" ? n.constraints ?? [] : [])).map((i) => [i.expression, i])).values()];
    if (!c.nodes.some((n) => n.provenance?.constraints === "llm")) continue;
    if (items.length === 0) { claims.push({ kind: "constraint-none", path: c.path, outcome: "unverifiable", note: "no constraint stated" }); continue; }
    const desc = items.map((i) => `(${i.expression})`).join(" and ");
    // a base call where the option applies (its applicability condition is not false there)
    let bi = -1;
    for (let k = 0; k < bases.length && bi < 0; k++) {
      if (placement(spec, c.path, bases[k]) && (await applicable(spec, controls, c, bases[k], k, runner)) !== false) bi = k;
    }
    if (bi < 0) { claims.push({ kind: "constraint", path: c.path, expression: desc, outcome: "unverifiable", note: bases.length ? "no base call where the option applies" : "no base call" }); continue; }
    const place = placement(spec, c.path, bases[bi]);
    const element = /\[\]|Array</.test(c.node.tsType ?? "") || bases[bi].shape[place.position - 1] === "array";
    // a scalar candidate goes where the type takes a plain number (or string), or into element 0 of an array the base gives
    const members = (c.node.tsType ?? "").split("|").map((m) => m.trim());
    const takes = (v) => element || (typeof v === "number" ? members.includes("number") : members.includes("string") || members.some((m) => /^"/.test(m)));
    const probes = [];
    for (const v of candidates(items).filter(takes)) {
      const valid = items.every((i) => safeEval(i.expression, v) === true);
      const r = await runner.request({ type: "probe", base: bi, edit: { ...place, value: v, element } });
      if (r.timeout || r.internal) { probes.push({ v, valid, skipped: r.timeout ? "timeout" : r.internal }); continue; }
      probes.push({ v, valid, threw: r.threw, message: r.message, engine: r.engine });
    }
    const run = probes.filter((p) => p.skipped === undefined);
    const bad = run.filter((p) => p.valid === p.threw);
    let outcome = run.length === 0 ? "unverifiable" : bad.length ? "refuted" : "verified";
    if (outcome === "verified" && !run.some((p) => !p.valid)) outcome = "unverifiable"; // nothing invalid was tried
    claims.push({ kind: "constraint", path: c.path, expression: desc, base: bases[bi].source, outcome,
      refutedBy: outcome === "refuted" ? (bad.some((p) => !p.valid) ? "invalid value accepted" : "valid value threw") : undefined,
      note: bad.map((p) => `${JSON.stringify(p.v)} ${p.valid ? "valid but threw" : "invalid but accepted"}${p.message ? `: ${p.message.slice(0, 120)}` : ""}`).join(" | ") });
    if (opts.write) {
      for (const n of c.nodes) {
        if (n.provenance?.constraints !== "llm") continue;
        if (outcome === "verified") {
          n.constraints.forEach((i) => { i.provenance = { expression: "verified", kind: "verified", message: "verified" }; });
          n.provenance.constraints = "verified";
        } else if (outcome === "refuted") {
          delete n.constraints; delete n.provenance.constraints;
          n.pending = [...new Set([...(n.pending ?? []), "constraints"])].sort();
        }
      }
    }
  }

  // applicability
  for (const c of controls) {
    if (c.kind !== "option") continue;
    const n = c.nodes.find((x) => x.provenance?.conditional === "llm");
    if (!n) continue;
    const cond = n.conditional;
    const testValue = answers?.testValues?.[c.path] ?? defaultAlternative(c.node);
    if (cond === ALWAYS) {
      let effect = false;
      const bi = bases.findIndex((b) => placement(spec, c.path, b));
      if (bi >= 0 && testValue !== undefined) {
        const r = await runner.request({ type: "probe", base: bi, edit: { ...placement(spec, c.path, bases[bi]), value: testValue, element: false } });
        effect = r.threw === false && r.numHash !== r.baseNumHash;
      }
      claims.push({ kind: "applies", path: c.path, expression: cond, outcome: "unverifiable", note: effect ? "always; the option changed a base result" : "always", effect });
      continue;
    }
    const ids = identifiersOf(cond);
    let decided;
    const notes = [];
    for (let bi = 0; bi < bases.length && !decided; bi++) {
      const place = placement(spec, c.path, bases[bi]);
      if (!place || ids.includes("overload")) continue;
      let value;
      try { value = await conditionValue(cond, spec, controls, place, bases[bi], bi, runner); } catch (e) { notes.push(`base ${bi}: ${e.message}`); continue; }
      if (value !== false) continue;
      if (testValue === undefined) { notes.push("no test value"); continue; }
      const r = await runner.request({ type: "probe", base: bi, edit: { ...place, value: testValue, element: false } });
      if (r.timeout || r.internal) { notes.push(r.timeout ? "timeout" : "internal"); continue; }
      if (!bases[bi].deterministic) { notes.push("base not deterministic"); continue; }
      decided = r.threw || r.numHash === r.baseNumHash
        ? { outcome: "verified", note: `false on base ${bi} (${bases[bi].fitClass ?? bases[bi].source}); ${r.threw ? `threw: ${r.message.slice(0, 100)}` : "result unchanged"}` }
        : { outcome: "refuted", note: `false on base ${bi} (${bases[bi].fitClass ?? bases[bi].source}) but ${JSON.stringify(testValue)} changed the result` };
    }
    decided ??= { outcome: "unverifiable", note: notes.join("; ") || (bases.length ? "no base call where the condition is false" : "no base call") };
    claims.push({ kind: "applies", path: c.path, expression: cond, ...decided });
    if (opts.write) {
      for (const x of c.nodes) {
        if (x.provenance?.conditional !== "llm") continue;
        if (decided.outcome === "verified") x.provenance.conditional = "verified";
        if (decided.outcome === "refuted") { delete x.conditional; delete x.provenance.conditional; x.pending = [...new Set([...(x.pending ?? []), "conditional"])].sort(); }
      }
    }
  }

  // error conditions
  if (spec.errors?.provenance?.conditions === "llm") {
    const kept = [];
    for (const e of spec.errors.conditions) {
      if (e.provenance?.trigger !== "llm") { kept.push(e); continue; }
      const r = await runner.request({ type: "call", args: e.trigger.arguments });
      let outcome, note;
      if (r.timeout) { outcome = "unverifiable"; note = "timeout"; }
      else if (r.setupFailed) { outcome = "unverifiable"; note = `setup: ${r.setupFailed.slice(0, 120)}`; }
      else if (r.internal) { outcome = "unverifiable"; note = `internal: ${r.internal.slice(0, 120)}`; }
      else if (!r.threw) { outcome = "refuted"; note = "the trigger call did not throw"; }
      else if (r.engine) { outcome = "unverifiable"; note = `engine error: ${r.message.slice(0, 120)}`; }
      else if (messageMatches(e.message, r.message)) { outcome = "verified"; note = `${r.name}: ${r.message.slice(0, 140)}`; }
      else { outcome = "unverifiable"; note = `threw another error: ${r.message.slice(0, 120)} (claimed: ${e.message.slice(0, 80)})`; }
      claims.push({ kind: "error", path: e.when.slice(0, 100), outcome, note, threwOther: /^threw another/.test(note) });
      if (outcome === "verified") {
        e.observedMessage = r.message;
        e.provenance = { kind: "llm", message: "llm", trigger: "verified", when: "llm" };
      }
      if (outcome !== "refuted" || !opts.write) kept.push(e);
    }
    if (opts.write) {
      const removed = spec.errors.conditions.length - kept.length;
      spec.errors.conditions = kept;
      if (kept.some((e) => e.provenance?.trigger === "verified")) spec.errors.provenance.conditions = "verified";
      // pending again only when refuted claims were removed and none is left (an empty list from the LLM is its claim
      // that no error is documented, kept as llm); the empty placeholder is a machine value (provenance scaffold)
      if (kept.length === 0 && removed > 0) {
        spec.errors.provenance.conditions = "scaffold";
        spec.errors.pending = [...new Set([...(spec.errors.pending ?? []), "conditions"])].sort();
      }
    }
  }
  if (spec.semantics?.provenance?.details === "llm") claims.push({ kind: "details", path: "semantics.details", outcome: "unverifiable", note: `${spec.semantics.details.length} sentence(s), prose` });
  await runner.stop();
  return { name, baseSource, bases: bases.length, fitClasses: [...new Set(bases.map((b) => b.fitClass).filter(Boolean))], claims };
}

/**
 * Whether a thrown message is the claimed one: the claimed fragment is contained (case and quotes ignored), or at least
 * 60% of its words of three letters or more occur in the message. A trigger that throws another error proves nothing
 * about the condition (it counts unverifiable).
 */
function messageMatches(claimed, actual) {
  const n = (s) => s.toLowerCase().replace(/[`'"‘’“”]/g, "").replace(/\s+/g, " ").trim();
  const c = n(claimed), a = n(actual);
  if (c && a.includes(c.slice(0, 40))) return true;
  const words = c.split(/[^a-z0-9.]+/).filter((w) => w.length >= 3);
  return words.length > 0 && words.filter((w) => a.includes(w)).length / words.length >= 0.6;
}

/** The value of an applicability condition on a base call (throws when an identifier has no value there). */
async function conditionValue(cond, spec, controls, place, base, bi, runner) {
  if (cond === ALWAYS) return true;
  const env = {};
  if (base.fitClass) env.fitClass = base.fitClass;
  const given = place.keys.length ? (await runner.request({ type: "values", base: bi, position: place.position })).values ?? {} : {};
  for (const ctl of controls) {
    const id = ctl.path.split(".").at(-1);
    if (Object.hasOwn(given, id)) env[id] = given[id];
    else if (ctl.node.default !== undefined && !Object.hasOwn(env, id)) env[id] = ctl.node.default;
  }
  return evaluate(parseExpression(cond), env);
}
/** Whether a control applies on a base: true / false, or undefined when its condition cannot be evaluated there. */
async function applicable(spec, controls, c, base, bi, runner) {
  const cond = c.nodes.find((n) => typeof n.conditional === "string" && ["llm", "verified"].includes(n.provenance?.conditional))?.conditional;
  if (cond === undefined || identifiersOf(cond).includes("overload")) return undefined;
  try { return await conditionValue(cond, spec, controls, placement(spec, c.path, base), base, bi, runner); } catch { return undefined; }
}

/** A non-default value of an option for the applicability probe when the LLM gave none. */
function defaultAlternative(node) {
  const ch = choicesOf(node);
  if (ch) return ch.find((v) => v !== node.default);
  if (/^boolean/.test(node.tsType ?? "")) return node.default === true ? false : true;
  return undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Run.

export const KINDS = ["label", "choice", "constraint", "applies", "error", "details", "constraint-none"];
export function tally(results) {
  const t = Object.fromEntries(KINDS.map((k) => [k, { verified: 0, refuted: 0, unverifiable: 0 }]));
  for (const r of results) for (const c of r.claims) t[c.kind][c.outcome] += 1;
  return t;
}

async function main() {
  const dir = resolve(flag("dir") ?? SPEC);
  let names = flag("functions")?.split(",").map((s) => s.trim()).filter(Boolean);
  if (flag("sample")) names = JSON.parse(readFileSync(flag("sample"), "utf8")).functions.map((f) => (typeof f === "string" ? f : f.name));
  const catalog = JSON.parse(readFileSync(join(SPEC, "catalog.json"), "utf8")).catalog;
  const bundlePath = await bundle();
  const started = Date.now();
  const results = [];
  for (const n of names) {
    const entry = catalog.find((e) => e.name === n);
    const path = join(dir === SPEC ? SPEC : dir, entry.spec);
    if (!existsSync(path)) { results.push({ name: n, missing: true, claims: [] }); continue; }
    const spec = JSON.parse(readFileSync(path, "utf8"));
    // llm-fill.mjs writes the answers next to its out-dir, or to generated/llm-fill when it wrote into the specs; the
    // file is named after the spec path (anova/Anova on a case-insensitive file system), by name in the pilot's dirs
    const answersDir = join(dir === SPEC ? join(SPEC, "generated/llm-fill") : dir, "answers");
    const answerPath = [join(answersDir, `${entry.spec.replace(/^functions\//, "").replace(/\.json$/, "").replaceAll("/", "__")}.json`),
      join(answersDir, `${n}.json`)].find((f) => existsSync(f));
    const answers = answerPath ? JSON.parse(readFileSync(answerPath, "utf8")) : {};
    const t0 = Date.now();
    const r = await verifyFunction(spec, answers, bundlePath, { fuzz: !has("no-fuzz"), write: !has("no-write") });
    r.ms = Date.now() - t0;
    results.push(r);
    if (!has("no-write")) writeFileSync(path, `${JSON.stringify(spec, null, 2)}\n`);
    const t = tally([r]);
    console.log(`${n}: bases ${r.bases} (${r.baseSource}); ${Object.entries(t).filter(([, v]) => v.verified + v.refuted + v.unverifiable).map(([k, v]) => `${k} ${v.verified}/${v.refuted}/${v.unverifiable}`).join(", ")} (${r.ms} ms)`);
  }
  const totals = tally(results);
  const summary = { dir, functions: results.length, wallMs: Date.now() - started, totals, results };
  const outDir = dir === SPEC ? join(SPEC, "generated") : dir;
  // --summary-name: verify-all.mjs runs chunks of functions in separate processes, each with a summary of its own
  const summaryName = flag("summary-name") ?? "verify-summary";
  writeFileSync(join(outDir, `${summaryName}.json`), `${JSON.stringify(summary, null, 1)}\n`);
  const md = ["| claim kind | verified | refuted | unverifiable |", "|---|---:|---:|---:|",
    ...KINDS.map((k) => `| ${k} | ${totals[k].verified} | ${totals[k].refuted} | ${totals[k].unverifiable} |`), "",
    "Refuted:", "", ...results.flatMap((r) => r.claims.filter((c) => c.outcome === "refuted").map((c) => `- ${r.name} ${c.kind} ${c.path}${c.expression ? ` (${c.expression})` : ""}: ${c.note}`))];
  writeFileSync(join(outDir, `${summaryName}.md`), `${md.join("\n")}\n`);
  console.log(md.slice(0, KINDS.length + 2).join("\n"));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(() => process.exit(0)).catch((e) => { console.error(e?.stack ?? e); process.exit(1); });
}
