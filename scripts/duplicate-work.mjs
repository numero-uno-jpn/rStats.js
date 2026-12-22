#!/usr/bin/env node
/**
 * Work done twice: inside one call of a public function, the internal functions that are called again with the same
 * arguments (by content), and the share of the call's time that these repeats take. No other check sees this, because
 * the results are right (tTest took the mean of each sample twice until 1.49.1).
 *
 *   node scripts/duplicate-work.mjs --calls <calls.json>[,<calls-extra.json>] --out <file.json> [--functions a,b]
 *        [--reps 5] [--jobs 4] [--budget 5000]
 *
 * The calls are those of rstats-ui's round-trip fixtures (scripts/rstats-cs/export-base-calls.mjs). The sources are
 * bundled with esbuild, every top-level function declaration wrapped, and the bundle is
 * run in child processes. A repeat inside a repeat is not counted again. The time of the hashing is taken out.
 *
 * Not seen: work repeated in two different functions or in inline code, and closures (they may read captured state).
 * Not always waste: functions that draw random numbers, fill their argument, or are cheap; read the code before a change.
 */
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, relative, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { AREAS } from "./areas.mjs";

const SELF = fileURLToPath(import.meta.url);
const ROOT = resolve(dirname(SELF), "..");
const argv = process.argv.slice(2);
const flag = (name, dflt) => { const i = argv.indexOf(`--${name}`); return i < 0 ? dflt : argv[i + 1]; };

if (flag("worker")) await worker();
else await main();

/**
 * Wraps every top-level function declaration of a source: esbuild turns it into JavaScript first, whose layout is
 * regular (the head on one line, the closing brace alone in the first column). Generators and async functions are left
 */
async function instrument(text, name) {
  const { transform } = await import("esbuild");
  const lines = (await transform(text, { loader: "ts", format: "esm", target: "esnext" })).code.split("\n");
  for (let i = 0, open = false; i < lines.length; i++) {
    const m = /^(?:export )?function (\w+)\(.*\{$/.exec(lines[i]);
    if (m && !open) {
      lines[i] += `const __dw=globalThis.__dwOn?globalThis.__dwEnter(${JSON.stringify(`${name}:${m[1]}`)},arguments):undefined;try{`;
      open = true;
    } else if (open && lines[i] === "}") {
      lines[i] = "}finally{if(__dw!==undefined)globalThis.__dwExit(__dw)}}";
      open = false;
    }
  }
  return lines.join("\n");
}

async function main() {
  const { build } = await import("esbuild");
  const dir = mkdtempSync(join(tmpdir(), "duplicate-work-"));
  const bundle = join(dir, "bundle.mjs");
  await build({
    stdin: { contents: ["index", ...AREAS.map((a) => `entries/${a}`)].map((f) => `export * from "./src/${f}.ts";`).join("\n"), resolveDir: ROOT, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: bundle, logLevel: "error",
    plugins: [{ name: "instrument", setup(b) {
      b.onLoad({ filter: /\/src\/.*\.ts$/ }, async ({ path }) => {
        const name = relative(join(ROOT, "src"), path);
        const text = readFileSync(path, "utf8");
        // the elementary double-double steps and scalings: called millions of times, on numbers
        return { ...(name === "special/dd.ts" ? { contents: text, loader: "ts" } : { contents: await instrument(text, name), loader: "js" }) };
      });
    } }],
  });
  const only = flag("functions")?.split(",");
  const calls = flag("calls").split(",").flatMap((f) => JSON.parse(readFileSync(resolve(f), "utf8")).functions)
    .filter((f) => f.calls?.length && (!only || only.includes(f.name)))
    .flatMap((f) => f.calls.map((c, i) => ({ fn: f.name, i, args: c.args })));
  const jobs = Number(flag("jobs", "4"));
  const results = [];
  await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((done) => {
    const part = calls.filter((_, i) => i % jobs === j);
    const file = join(dir, `part${j}.json`);
    writeFileSync(file, JSON.stringify(part));
    let next = 0;
    const start = () => {
      if (next >= part.length) return done();
      const p = spawn(process.execPath, [SELF, "--worker", file, "--bundle", bundle, "--from", String(next), "--reps", flag("reps", "5")], { stdio: ["ignore", "pipe", "inherit"] });
      let buf = "", timer;
      const arm = () => { clearTimeout(timer); timer = setTimeout(() => p.kill("SIGKILL"), Number(flag("budget", "5000"))); };
      arm();
      p.stdout.on("data", (d) => {
        buf += d;
        for (let k; (k = buf.indexOf("\n")) >= 0; buf = buf.slice(k + 1)) {
          if (!buf.startsWith("@@")) continue;
          results.push(JSON.parse(buf.slice(2, k))); next++; arm();
        }
      });
      // a call that ran out of its budget is reported and passed over
      p.on("exit", () => { clearTimeout(timer); if (next < part.length) { results.push({ fn: part[next].fn, i: part[next].i, error: "budget" }); next++; } start(); });
    };
    start();
  })));
  results.sort((a, b) => (b.share ?? -1) - (a.share ?? -1));
  writeFileSync(resolve(flag("out")), JSON.stringify(results, null, 1) + "\n");
  const ok = results.filter((r) => !r.error);
  console.log(`${calls.length} calls, ${ok.length} measured, ${results.length - ok.length} not (${[...new Set(results.filter((r) => r.error).map((r) => r.error.slice(0, 40)))].slice(0, 5).join("; ")})`);
  const by = new Map();
  for (const r of ok) for (const d of r.repeats) {
    const e = by.get(d.id) ?? { calls: 0, max: 0, sum: 0, fns: new Map() };
    e.calls++; e.sum += d.share; e.max = Math.max(e.max, d.share); e.fns.set(r.fn, Math.max(e.fns.get(r.fn) ?? 0, d.share)); by.set(d.id, e);
  }
  console.log("internal function, public functions concerned, summed share, largest share, examples");
  for (const [id, e] of [...by].sort((a, b) => b[1].sum - a[1].sum).slice(0, Number(flag("top", "60")))) {
    console.log(`${id}\t${e.fns.size}\t${e.sum.toFixed(2)}\t${(100 * e.max).toFixed(0)}%\t${[...e.fns].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, s]) => `${f} ${(100 * s).toFixed(0)}%`).join(", ")}`);
  }
}

async function worker() {
  const part = JSON.parse(readFileSync(flag("worker"), "utf8"));
  const reps = Number(flag("reps"));
  const lib = await import(pathToFileURL(flag("bundle")).href);
  // ---- hashing of arguments by content ----
  const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
  let h1 = 0, h2 = 0, budget = 0, data = false;
  const mix = (v) => { h1 = Math.imul(h1 ^ v, 0x01000193); h2 = Math.imul(h2 ^ (v + 0x9e3779b9), 0x85ebca6b); h2 ^= h2 >>> 13; };
  const ids = new WeakMap(); let nextId = 1;
  const identity = (o) => { let i = ids.get(o); if (!i) ids.set(o, (i = nextId++)); mix(i); };
  const hash = (v, depth) => {
    if (typeof v === "number") { f64[0] = v; mix(u32[0]); mix(u32[1]); return; }
    if (typeof v === "string") { mix(v.length + 7); for (let i = 0; i < v.length; i++) mix(v.charCodeAt(i)); return; }
    if (v === null || typeof v !== "object") { if (typeof v === "function") { mix(11); identity(v); } else mix(v === undefined ? 1 : v === null ? 2 : v === true ? 3 : v === false ? 4 : 5); return; }
    if (depth > 6 || budget <= 0) { identity(v); return; }
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { mix(v.length + 13); if (v.length > 2) data = true; budget -= v.length; for (let i = 0; i < v.length; i++) hash(v[i], depth + 1); return; }
    if (v instanceof Map || v instanceof Set) { mix(17); for (const e of v) hash(e, depth + 1); return; }
    mix(19); for (const k of Object.keys(v)) { budget--; hash(k, depth); hash(v[k], depth + 1); }
  };
  // ---- the calls ----
  let seen, waste, over, inRepeat;
  globalThis.__dwEnter = (id, args) => {
    const t0 = performance.now();
    if (inRepeat > 0) return undefined;
    h1 = 0x811c9dc5 | 0; h2 = 0; budget = 20000; data = false;
    for (let i = 0; i < args.length; i++) hash(args[i], 0);
    // functions of numbers only are left to profiling
    if (!data) { over += performance.now() - t0; return undefined; }
    const key = `${id}|${h1}|${h2}|${args.length}`;
    const again = seen.has(key);
    seen.add(key);
    if (again) inRepeat++;
    const t = performance.now();
    over += t - t0;
    return again ? { id, t } : undefined;
  };
  globalThis.__dwExit = (r) => {
    const dt = performance.now() - r.t;
    inRepeat--;
    const e = waste.get(r.id) ?? { n: 0, t: 0 }; e.n++; e.t += dt; waste.set(r.id, e);
  };
  const decode = (v) => {
    if (Array.isArray(v)) return v.map(decode);
    if (v === null || typeof v !== "object") return v;
    if ("$num" in v) return v.$num === "-0" ? -0 : Number(v.$num);
    if ("$undefined" in v) return undefined;
    if ("$typed" in v) return globalThis[v.$typed].from(v.values.map(decode));
    if ("$call" in v) return lib[v.$call](...v.args.map(decode));
    return Object.fromEntries(Object.entries(v).map(([k, w]) => [k, decode(w)]));
  };
  for (let c = Number(flag("from")); c < part.length; c++) {
    const { fn, i } = part[c];
    let out;
    try {
      globalThis.__dwOn = false;
      const runs = [];
      for (let r = 0; r < reps; r++) {
        const args = part[c].args.map(decode); // the fits a call starts from are made here, not counted
        seen = new Set(); waste = new Map(); over = 0; inRepeat = 0;
        globalThis.__dwOn = true;
        const t0 = performance.now();
        try { lib[fn](...args); } finally { globalThis.__dwOn = false; }
        const total = Math.max(performance.now() - t0 - over, 1e-6);
        let w = 0; for (const e of waste.values()) w += e.t;
        runs.push({ total, w, waste });
      }
      runs.sort((a, b) => a.w / a.total - b.w / b.total);
      const m = runs[runs.length >> 1];
      out = { fn, i, ms: +m.total.toFixed(3), share: +(m.w / m.total).toFixed(3),
        repeats: [...m.waste].map(([id, e]) => ({ id, n: e.n, share: +(e.t / m.total).toFixed(3) })).sort((a, b) => b.share - a.share) };
    } catch (e) { out = { fn, i, error: String(e?.message ?? e) }; }
    process.stdout.write(`@@${JSON.stringify(out)}\n`);
  }
}
