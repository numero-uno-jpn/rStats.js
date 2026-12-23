// Random and real-data inputs against R (1.35.0; experiments/check135-fuzz-log.md): each experiment
// experiments/fuzz135-<area>.R draws its inputs from R's generator (or takes R's data sets) and records, per case, the
// function (R's name), the input, the options (R's names; an option left out takes R's default) and R's result
// ({ value, warnings } or { error, warnings }, numbers as "%.17g" strings, "NA", "NaN", "Inf"). The experiments are
// copied to oracle/_fuzz135-<area>.R and kept in test/fixtures/fuzz135.json by oracle/fuzz135.R.
//
// checkFuzz runs the rStats.js call of every case through a table of calls (one per R function) and compares it with
// compareCall (test/helpers/degenerate.ts): the same fields within the tolerance, R's warnings, an error where R has
// one. The cases that differ must be exactly those matched by the known differences, each with its reason (an entry
// of the differences database, CONTRIBUTING design rules 1 and 2); a known difference that matches no differing case
// fails too (the reason no longer holds).
//
// 1.35.1 (briefs/check-1.35.1.ja.md section 4): FUZZ_SUMMARY=<path> writes the differing cases grouped by kind (the
// function, the fields that differ, the decade of the largest relative difference, whether R gave an error or
// warnings), each kind with its count, how many of its cases are known, and its case with the smallest input; that
// summary is what a person reads. FUZZ_CASES_FILE=<file> reads the cases from that file instead (the candidates of
// scripts/fuzz-shrink.mjs). Neither changes what passes or fails.
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { expect } from "vitest";
import { setWarningHandler } from "../../src/index.js";
import { compareCall, rNumber, type CompareOptions, type Fields, type RCall } from "./degenerate.js";
import { experimentR } from "./experimentFixture.js";
import { contractAudit, decodeMissingAsNull, recordDecoded } from "./contract.js";
import { metamorphicAudit } from "./metamorphic.js";

/** One recorded case. */
export interface FuzzCase {
  fn: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  input: Record<string, any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  opts: Record<string, any>;
  r: RCall;
  /** The input axes (fuzz1351, scripts/fuzz-coverage.mjs). */
  axes?: string[];
  /** The level of each factor of the covering array that made the case (fuzz1351, experiments/fuzz1351-lib.R). */
  factors?: Record<string, string>;
  /** The seed set before the case was made (fuzz1351). */
  seed?: number;
  /** The seed of the covering array the case is a row of (fuzz1351, scripts/fuzz-array.mjs). */
  set?: number;
}

/** The rStats.js call of a case and how to compare it. */
export interface FuzzCall {
  call: (input: FuzzCase["input"], opts: Record<string, unknown>) => Fields;
  options?: CompareOptions | ((c: FuzzCase) => CompareOptions);
  /**
   * Fields compared on another scale, the same map applied to R's numbers and to rStats.js's (for a known inaccuracy
   * of R that is bounded on that scale, with the reason in the test).
   */
  map?: Record<string, (v: number) => number>;
  /**
   * A relative tolerance for every number of R's value, also below 1 (compareCall's tolerance is absolute there): an R
   * value of 0 (or a subnormal) is matched within relTol * 2^-1022 (as test/helpers/fixture.ts). For functions whose
   * accuracy is relative at every size (the special functions, 1.35.1 P2); `options.fieldTol` sets it per field.
   */
  relTol?: number;
  /**
   * A normwise tolerance: every number of a field of R's value within normTol times the largest finite absolute value
   * of that field (with relTol unset; for matrices and vectors whose entries share one scale, the linear algebra of
   * 1.35.1 P2). A function of the case gives one per case (a tolerance scaled by the condition number of its input).
   */
  normTol?: number | ((c: FuzzCase) => number);
  /**
   * R's record of a case as it is compared, for results that are unique only up to a convention (the sign of an
   * eigenvector column: R's turned as rStats.js turns its own, 1.35.1 P2d multivariate). Returns a new record; the
   * case itself is left as it is. Without it, the record as recorded.
   */
  prepareR?: (c: FuzzCase) => RCall;
  /**
   * The options' vectors of strings passed as strings (column names: subset's select, merge's by); without it they are
   * read as numbers, as every other recorded vector (1.35.1 P3).
   */
  keepStrings?: boolean;
  /**
   * Indices of cases whose computed differences tie up to rounding (1.49.2: ties by default, R ranks them as computed):
   * called with digitsRank: Infinity, R's ranks. A case that agrees with R without it is reported.
   */
  rankedAsComputed?: readonly number[];
}

/**
 * The calls of a table, each computed once per case (by its input object) and then giving the same result, or throwing
 * the same error, again: for a test whose known differences call the table again for a case that differs (1.35.1 P3i;
 * those second computations took a third of fuzz135-emmixed's time). Only for deterministic calls (a call that draws
 * random numbers sets its seed itself), called with the case's own options.
 */
export function onceEach(calls: Record<string, FuzzCall>): Record<string, FuzzCall> {
  return Object.fromEntries(Object.entries(calls).map(([fn, f]) => {
    const done = new WeakMap<object, { value: Fields } | { thrown: unknown }>();
    const call: FuzzCall["call"] = (input, opts) => {
      let h = done.get(input);
      if (h === undefined) {
        try {
          h = { value: f.call(input, opts) };
        } catch (e) {
          h = { thrown: e };
        }
        done.set(input, h);
      }
      if ("thrown" in h) throw h.thrown;
      return h.value;
    };
    return [fn, { ...f, call }];
  }));
}

/** A known difference: the cases it covers and why they differ. */
export interface KnownFuzz {
  fn: string;
  when: (c: FuzzCase) => boolean;
  reason: string;
  /**
   * The difference shows on some platforms only (Node 22's Math functions differ from Node 24's in the last bits, which
   * moves a search on a flat criterion): not reported as stale where it does not show.
   */
  optional?: boolean;
}

/** Numbers of a recorded vector (R's NA and NaN as NaN). */
export const nums = (v: unknown): number[] => {
  const raw = v === null || v === undefined ? [] : [v].flat(Infinity);
  // (the contract audit's property null-vs-nan passes a missing value as null: test/helpers/contract.ts)
  const a = decodeMissingAsNull() ? raw.map((e) => (e === null || e === "NA" ? (null as unknown as number) : rNumber(e))) : raw.map(rNumber);
  // (the contract audit checks that the call does not change the arrays it was given: test/helpers/contract.ts)
  recordDecoded(a);
  return a;
};

/** A matrix recorded by rows with its number of rows. */
export function rows(v: unknown, nrow: number): number[][] {
  const a = nums(v);
  const ncol = a.length / nrow;
  return Array.from({ length: nrow }, (_, i) => a.slice(i * ncol, (i + 1) * ncol));
}

/** R's option names as rStats.js's ("conf.level" -> "confLevel", "p.adjust.method" -> "pAdjustMethod"). */
export function camelOptions(opts: Record<string, unknown>, keepStrings = false): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(opts)) {
    const name = k.split(".").map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1))).join("");
    out[name] = Array.isArray(v) && !keepStrings ? v.map((x) => (typeof x === "string" ? rNumber(x) : x)) : v;
  }
  return out;
}

function mapFields(v: Fields, map: Record<string, (v: number) => number>): Fields {
  const out: Fields = { ...v };
  for (const [k, g] of Object.entries(map)) {
    const x = out[k];
    if (typeof x === "number") out[k] = g(x);
    else if (Array.isArray(x)) out[k] = (x.flat(Infinity) as unknown[]).map((e) => g(Number(e ?? NaN)));
  }
  return out;
}

function mapR(r: RCall, map: Record<string, (v: number) => number>): RCall {
  if (r.value === undefined || r.value === null || typeof r.value !== "object") return r;
  const value = { ...(r.value as Record<string, unknown>) };
  for (const [k, g] of Object.entries(map)) if (k in value) value[k] = nums(value[k]).map(g);
  return { ...r, value };
}

/** Experiments read from their own output with no oracle copy: the sample of experiments/fuzz1351-lib.R. */
const NO_ORACLE = new Set(["fuzz1351-smoke"]);

/** The area of a fuzz1351 experiment: the word after "fuzz1351-" ("fuzz1351-tests-power" is in tests) */
export const fuzz1351Area = (experiment: string): string => experiment.slice("fuzz1351-".length).split("-")[0]!;

/** A JSON file, gzip-compressed when its name ends in .gz */
const readJsonFile = (path: URL): unknown => JSON.parse(path.pathname.endsWith(".gz") ? gunzipSync(readFileSync(path)).toString("utf8") : readFileSync(path, "utf8"));

/**
 * The experiments of an area's fixture in `dir` (a directory URL ending in "/"): <area>.json (or <area>.json.gz) with
 * the cases of the axis largeN of <area>-large.json.gz put back where the experiment wrote them (oracle/fuzz1351.R
 * keeps them apart, with their 0-based positions `at`, briefs/check-1.35.1.ja.md section 4)
 */
export function readFuzz1351Area(dir: URL, area: string): Record<string, { cases: FuzzCase[] }> {
  const base = new URL(`${area}.json`, dir);
  const experiments = (readJsonFile(existsSync(base) ? base : new URL(`${area}.json.gz`, dir)) as { experiments: Record<string, { cases: FuzzCase[] }> }).experiments;
  const largeFile = new URL(`${area}-large.json.gz`, dir);
  if (!existsSync(largeFile)) return experiments;
  const large = (readJsonFile(largeFile) as { experiments: Record<string, { at: number[]; cases: FuzzCase[] }> }).experiments;
  for (const [name, part] of Object.entries(large)) {
    const e = experiments[name];
    if (e === undefined) throw new Error(`${area}-large.json.gz has ${name}, which ${area}.json lacks (oracle/fuzz1351.R)`);
    const all: FuzzCase[] = new Array<FuzzCase>(e.cases.length + part.cases.length);
    part.at.forEach((p, j) => {
      all[p] = part.cases[j]!;
    });
    let k = 0;
    for (let i = 0; i < all.length; i++) if (all[i] === undefined) all[i] = e.cases[k++]!;
    if (k !== e.cases.length) throw new Error(`${area}-large.json.gz: the positions of ${name} do not fit its cases`);
    experiments[name] = { ...e, cases: all };
  }
  return experiments;
}

const areas = new Map<string, Record<string, unknown>>();
/**
 * The output of a fuzz1351 experiment from the file of its area, test/fixtures/fuzz1351/<area>.json (or .json.gz,
 * read with zlib) and its largeN cases from <area>-large.json.gz, written by oracle/fuzz1351.R
 */
function fuzz1351R(experiment: string): unknown {
  const area = fuzz1351Area(experiment);
  let fixture = areas.get(area);
  if (fixture === undefined) {
    fixture = readFuzz1351Area(new URL("../fixtures/fuzz1351/", import.meta.url), area);
    areas.set(area, fixture);
  }
  if (!(experiment in fixture)) throw new Error(`experiment ${experiment} is not in test/fixtures/fuzz1351/${area}.json (oracle/fuzz1351.R)`);
  return fixture[experiment];
}

/**
 * The cases of an experiment, from test/fixtures/fuzz135.json (fuzz1351: test/fixtures/fuzz1351/<area>.json); with
 * FUZZ_FROM_EXPERIMENTS=1 from the experiment's own output experiments/<name>.json (while an experiment is written,
 * before the oracle has put it in the fixture).
 */
export const fuzzCases = (experiment: string): FuzzCase[] =>
  (process.env.FUZZ_CASES_FILE
    ? (JSON.parse(readFileSync(process.env.FUZZ_CASES_FILE, "utf8")) as { cases: FuzzCase[] })
    : process.env.FUZZ_FROM_EXPERIMENTS || NO_ORACLE.has(experiment)
      ? (JSON.parse(readFileSync(new URL(`../../experiments/${experiment}.json`, import.meta.url), "utf8")) as { cases: FuzzCase[] })
      : experiment.startsWith("fuzz1351-")
        ? (fuzz1351R(experiment) as { cases: FuzzCase[] })
        : (experimentR(experiment) as { cases: FuzzCase[] })
  ).cases;

/** One kind of difference of the summary (FUZZ_SUMMARY): its cases, whether known, and its smallest case. */
export interface FuzzKind {
  fn: string;
  /** The fields that differ ("p", "conf", "warnings"; "(R error)" when R errs and rStats.js does not, "(throws)"). */
  fields: string[];
  /**
   * The decade of the largest relative difference of a finite number ("1e-5"); "NaN" when only NaN or an infinity
   * differs; "-" when no number differs (a missing field, a length, the warnings, an error).
   */
  size: string;
  /** What R gave besides the value: "error", "warnings" or "none". */
  r: string;
  count: number;
  /** The cases matched by a known difference, and its reason (the first). */
  known: number;
  reason?: string;
  /** The indices of the cases (at most 1000). */
  indices: number[];
  /** The seeds of the arrays its cases are rows of (fuzz1351), in the order they first show. */
  sets: number[];
  /** The case with the smallest input (as JSON), with its differences. */
  example: { index: number; input: FuzzCase["input"]; opts: FuzzCase["opts"]; axes?: string[] | undefined; factors?: Record<string, string> | undefined; seed?: number | undefined; diffs: string[] };
}

/** The kind of a difference (briefs/check-1.35.1.ja.md section 4): the function, the fields, the size, R's conditions */
function kindOf(c: FuzzCase, bad: readonly string[], relative = false): { key: string; fields: string[]; size: string; r: string } {
  const fields = new Set<string>();
  let size = -Infinity;
  let nonFinite = false;
  for (const b of bad) {
    if (b.startsWith("R errors (")) fields.add("(R error)");
    else if (b.startsWith("throws (")) fields.add("(throws)");
    else fields.add(b.slice(0, b.indexOf(":")).replace(/\[\d+\]$/, ""));
    const m = /^[^:]+\[\d+\]: (\S+) vs R (\S+)$/.exec(b);
    if (m !== null) {
      const a = Number(m[1]);
      const e = Number(m[2]);
      // relative at every size for a call with relTol (FuzzCall.relTol), else relative above 1 and absolute below
      const scale = relative ? Math.max(Math.abs(e), 2 ** -1022) : Math.max(1, Math.abs(e));
      if (Number.isFinite(a) && Number.isFinite(e)) size = Math.max(size, Math.floor(Math.log10(Math.max(Math.abs(a - e) / scale, 1e-300))));
      else nonFinite = true;
    }
  }
  const f = [...fields].sort();
  const sz = size > -Infinity ? `1e${size}` : nonFinite ? "NaN" : "-";
  const r = c.r.error !== undefined ? "error" : c.r.warnings.length > 0 ? "warnings" : "none";
  return { key: `${c.fn} ${f.join(",")} ${sz} ${r}`, fields: f, size: sz, r };
}

/**
 * The summary of the differences by kind (FUZZ_SUMMARY=<path>): a directory gets <path>/<experiment>.json, a path with
 * "{experiment}" has it replaced, any other path is the file (one experiment per run).
 */
function writeSummary(experiment: string, kinds: Map<string, FuzzKind>, total: number): void {
  const target = process.env.FUZZ_SUMMARY!;
  const path = target.includes("{experiment}")
    ? target.replace("{experiment}", experiment)
    : existsSync(target) && statSync(target).isDirectory()
      ? `${target}/${experiment}.json`
      : target;
  const list = [...kinds.values()].sort((a, b) => Number(a.known === a.count) - Number(b.known === b.count) || b.count - a.count);
  const lines = list.map((k) => `${k.count}${k.known === k.count ? " known" : k.known > 0 ? ` (${k.known} known)` : " NEW"}  ${k.fn}  ${k.fields.join(",")}  ${k.size}  R ${k.r}`);
  // per array seed (in increasing order) the kinds that first show there and are not all known: the last seed added
  // should bring none (briefs/check-1.35.1.ja.md section 5; a known cause at another size is not new, the owner's
  // decision of 2026-12-04); newBySetAll counts every kind
  const seeds = [...new Set(list.flatMap((k) => k.sets))].sort((a, b) => a - b);
  const firstAt = (k: FuzzKind, s: number): boolean => k.sets.length > 0 && Math.min(...k.sets) === s;
  const newBySet = Object.fromEntries(seeds.map((s) => [s, list.filter((k) => firstAt(k, s) && k.known < k.count).length]));
  const newBySetAll = Object.fromEntries(seeds.map((s) => [s, list.filter((k) => firstAt(k, s)).length]));
  writeFileSync(path, JSON.stringify({ experiment, cases: total, kinds: list.length, newBySet, newBySetAll, lines, list }, null, 1));
}

/**
 * compareCall with a relative tolerance at every size (FuzzCall.relTol), or a normwise one (FuzzCall.normTol, with
 * `normwise`: relative to the largest finite absolute value of the field): compareCall checks the fields, lengths, NaN,
 * infinities, strings, warnings and errors (its own tolerance switched off), then each pair of finite numbers must
 * agree within tol * max(|R|, 2^-1022), tol from options.fieldTol or relTol. The messages are compareCall's.
 */
function compareRelative(r: RCall, call: () => Fields, relTol: number, options: CompareOptions = {}, normwise = false): string[] {
  let js: Fields | undefined;
  let thrown: unknown;
  try {
    js = call();
  } catch (e) {
    thrown = e;
  }
  const bad = compareCall(r, () => {
    if (thrown !== undefined) throw thrown;
    return js!;
  }, { ...options, tol: Infinity, fieldTol: {} });
  if (bad.length > 0 || js === undefined || r.error !== undefined) return bad;
  for (const [f, ev] of Object.entries((r.value ?? {}) as Record<string, unknown>)) {
    if (options.skip?.includes(f)) continue;
    const t = options.fieldTol?.[f] ?? relTol;
    const e = [ev].flat(Infinity);
    const a = [js[f]].flat(Infinity);
    // normwise (FuzzCall.normTol): the scale of the field is its largest finite absolute value
    const scale = normwise ? Math.max(0, ...e.map((x) => Math.abs(rNumber(x as string))).filter(Number.isFinite)) : 0;
    e.forEach((ei, i) => {
      if (typeof ei === "boolean" || (typeof ei === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(ei))) return;
      const en = rNumber(ei);
      const an = Number(a[i]);
      if (!Number.isFinite(en)) return;
      // an infinity against a finite R value (compareCall's switched-off tolerance lets it through; NaN it reports)
      if (!Number.isFinite(an)) {
        if (!Number.isNaN(an)) bad.push(`${f}[${i}]: ${an} vs R ${en}`);
        return;
      }
      if (!(Math.abs(an - en) <= t * Math.max(normwise ? scale : Math.abs(en), 2 ** -1022))) bad.push(`${f}[${i}]: ${an} vs R ${en}`);
    });
  }
  return bad;
}

/**
 * A part of an experiment's comparison (1.35.1 P3j): the comparison of an experiment split over several test files to
 * keep each under the test timeout. The parts of an experiment take every case exactly once (checkFuzzParts), and each
 * known difference is checked for staleness in exactly one part, its owner (in the other parts it is optional).
 */
export interface FuzzPart {
  name: string;
  /** The functions (case names) of the part */
  fns: readonly string[];
  /** The cases of those functions that the part takes */
  select: (c: FuzzCase) => boolean;
}
const inFuzzPart = (p: FuzzPart, c: FuzzCase): boolean => p.fns.includes(c.fn) && p.select(c);

/** checkFuzz on one part of an experiment (its calls and known differences; `owner` names a known difference's part) */
export function checkFuzzPart(experiment: string, calls: Record<string, FuzzCall>, known: readonly KnownFuzz[], parts: readonly FuzzPart[], name: string, owner: (k: KnownFuzz) => string): Record<string, number> {
  const part = parts.find((p) => p.name === name);
  if (part === undefined) throw new Error(`${experiment}: no part ${name}`);
  const own = Object.fromEntries(part.fns.map((fn) => [fn, calls[fn]!]));
  const ks = known.filter((k) => part.fns.includes(k.fn)).map((k) => (owner(k) === name ? k : { ...k, optional: true }));
  return checkFuzz(experiment, own, ks, { name, select: (c) => inFuzzPart(part, c) });
}

/**
 * Checks the split of an experiment into parts: every case in exactly one part, every part with a case, the parts'
 * functions those of the calls, and every known difference owned by a part of its function.
 */
export function checkFuzzParts(experiment: string, calls: Record<string, FuzzCall>, known: readonly KnownFuzz[], parts: readonly FuzzPart[], owner: (k: KnownFuzz) => string): void {
  const counts = new Map<string, number>();
  fuzzCases(experiment).forEach((c, i) => {
    const names = parts.filter((p) => inFuzzPart(p, c)).map((p) => p.name);
    expect(names, label(c, i)).toHaveLength(1);
    counts.set(names[0]!, (counts.get(names[0]!) ?? 0) + 1);
  });
  for (const p of parts) expect(counts.get(p.name) ?? 0, p.name).toBeGreaterThan(0);
  expect(new Set(parts.flatMap((p) => p.fns))).toEqual(new Set(Object.keys(calls)));
  for (const k of known) expect(parts.find((p) => p.name === owner(k))?.fns ?? [], k.reason).toContain(k.fn);
}

/** A short label of a case for the failure messages. */
export const label = (c: FuzzCase, i: number): string => `${c.fn}#${i} ${JSON.stringify(c.opts)}`;

/**
 * Compares every case of the experiment with its rStats.js call; the differing cases must be exactly the known ones.
 * Returns the number of cases compared per function (for a check that every function of the table was reached).
 * With `part`, only the cases its `select` accepts are compared (an experiment whose comparison is split over several
 * test files to keep each under the test timeout, 1.35.1 P3j); the cases keep their indices in the experiment, and
 * the summary of FUZZ_SUMMARY is that of "<experiment>.<part name>".
 */
export function checkFuzz(experiment: string, calls: Record<string, FuzzCall>, known: readonly KnownFuzz[] = [], part?: { name: string; select: (c: FuzzCase) => boolean }): Record<string, number> {
  // the oracle runs the copy oracle/_<name>.R: it must be the experiment as written (not for the cases of
  // FUZZ_CASES_FILE, the candidates of scripts/fuzz-shrink.mjs, nor for a sample without a fixture: fuzz1351-smoke)
  const src = (path: string): string => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
  if (!process.env.FUZZ_CASES_FILE && !NO_ORACLE.has(experiment)) {
    expect(src(`oracle/_${experiment}.R`), `oracle/_${experiment}.R is not a copy of experiments/${experiment}.R`).toBe(src(`experiments/${experiment}.R`));
    if (experiment.startsWith("fuzz1351-")) {
      expect(src("oracle/_fuzz1351-lib.R"), "oracle/_fuzz1351-lib.R is not a copy of experiments/fuzz1351-lib.R").toBe(src("experiments/fuzz1351-lib.R"));
    }
  }
  setWarningHandler(() => undefined);
  // FUZZ_CONTRACT=<file>: the contract audit without R instead of the comparison (test/helpers/contract.ts)
  if (process.env.FUZZ_CONTRACT) {
    const all = fuzzCases(experiment);
    const audited = contractAudit(experiment, all, (fn) => {
      const f = calls[fn];
      return f === undefined ? undefined : {
        call: f.call,
        opts: (o) => camelOptions(o, f.keepStrings),
        // (some tables keep the raw options of the case in their `options` or `prepareR` function, called as checkFuzz does)
        before: (c) => {
          if (typeof f.options === "function") f.options(c as FuzzCase);
          f.prepareR?.(c as FuzzCase);
        },
      };
    }, process.env.FUZZ_CONTRACT, { perFunction: Number(process.env.FUZZ_CONTRACT_N ?? 10) }, part?.select as ((c: unknown) => boolean) | undefined);
    // (every function counted, so that the tests' checks that each was reached still hold)
    for (const c of all) if (part === undefined || part.select(c)) audited[c.fn] ??= 1;
    setWarningHandler(null);
    return audited;
  }
  // FUZZ_METAMORPHIC=<file>: the audit of invariance without R instead of the comparison (test/helpers/metamorphic.ts)
  if (process.env.FUZZ_METAMORPHIC) {
    const cases = fuzzCases(experiment).filter((c) => part === undefined || part.select(c));
    const audited = metamorphicAudit(experiment, cases, (fn) => {
      const f = calls[fn];
      return f === undefined ? undefined : { call: f.call, opts: (o) => camelOptions(o, f.keepStrings) };
    }, process.env.FUZZ_METAMORPHIC, { perFunction: Number(process.env.FUZZ_METAMORPHIC_N ?? 30), ...(process.env.FUZZ_METAMORPHIC_KIND ? { kind: process.env.FUZZ_METAMORPHIC_KIND as "scale" | "translation" } : {}) });
    // (every function counted, so that the tests' checks that each was reached still hold)
    for (const c of cases) audited[c.fn] ??= 1;
    return audited;
  }
  // FUZZ_SKIP_KNOWN=<regular expression>: the known differences whose reason matches it are left out (their cases then
  // show as unexpected; with FUZZ_DUMP, the triage of one item)
  const skipRe = process.env.FUZZ_SKIP_KNOWN ? new RegExp(process.env.FUZZ_SKIP_KNOWN) : undefined;
  const skipKnown = (k: KnownFuzz): boolean => skipRe?.test(k.reason) ?? false;
  const counts: Record<string, number> = {};
  try {
    const unexpected: string[] = [];
    const used = new Set<KnownFuzz>();
    const kinds = new Map<string, FuzzKind>();
    const cases = fuzzCases(experiment);
    cases.forEach((c, i) => {
      if (part !== undefined && !part.select(c)) return;
      const f = calls[c.fn];
      if (f === undefined) throw new Error(`${experiment}: no rStats.js call for ${c.fn}`);
      counts[c.fn] = (counts[c.fn] ?? 0) + 1;
      const options = typeof f.options === "function" ? f.options(c) : f.options;
      const r = f.prepareR === undefined ? c.r : f.prepareR(c);
      if (f.rankedAsComputed?.includes(i)) {
        if (f.map === undefined && compareCall(r, () => f.call(c.input, camelOptions(c.opts, f.keepStrings)), options).length === 0) unexpected.push(`${label(c, i)}: no longer needs rankedAsComputed`);
        c = { ...c, opts: { ...c.opts, "digits.rank": Infinity } };
      }
      const bad = f.relTol !== undefined
        ? compareRelative(r, () => f.call(c.input, camelOptions(c.opts, f.keepStrings)), f.relTol, options)
        : f.normTol !== undefined
        ? compareRelative(r, () => f.call(c.input, camelOptions(c.opts, f.keepStrings)), typeof f.normTol === "function" ? f.normTol(c) : f.normTol, options, true)
        : f.map === undefined
        ? compareCall(r, () => f.call(c.input, camelOptions(c.opts, f.keepStrings)), options)
        : compareCall(mapR(r, f.map), () => mapFields(f.call(c.input, camelOptions(c.opts, f.keepStrings)), f.map!), options);
      if (bad.length === 0) return;
      const k = known.find((x) => x.fn === c.fn && !skipKnown(x) && x.when(c));
      if (k === undefined) unexpected.push(`${label(c, i)}: ${bad.join("; ")}`);
      else used.add(k);
      if (process.env.FUZZ_SUMMARY) {
        const kind = kindOf(c, bad, f.relTol !== undefined);
        const size = JSON.stringify(c.input).length;
        const example = { index: i, input: c.input, opts: c.opts, axes: c.axes, factors: c.factors, seed: c.seed, diffs: bad.slice(0, 5) };
        const prev = kinds.get(kind.key);
        if (prev === undefined) {
          kinds.set(kind.key, { fn: c.fn, fields: kind.fields, size: kind.size, r: kind.r, count: 1, known: k === undefined ? 0 : 1, ...(k ? { reason: k.reason } : {}), indices: [i], sets: c.set === undefined ? [] : [c.set], example });
        } else {
          prev.count++;
          if (k !== undefined) {
            prev.known++;
            prev.reason ??= k.reason;
          }
          if (prev.indices.length < 1000) prev.indices.push(i);
          if (c.set !== undefined && !prev.sets.includes(c.set)) prev.sets.push(c.set);
          if (size < JSON.stringify(prev.example.input).length) prev.example = example;
        }
      }
    });
    if (process.env.FUZZ_SUMMARY) writeSummary(part === undefined ? experiment : `${experiment}.${part.name}`, kinds, part === undefined ? cases.length : cases.filter(part.select).length);
    const stale = known.filter((k) => !used.has(k) && k.optional !== true && !skipKnown(k)).map((k) => `${k.fn}: ${k.reason}`);
    // FUZZ_DUMP=<dir>: the differing cases of each experiment written out for the triage (<dir>/<experiment>.json)
    if (process.env.FUZZ_DUMP) writeFileSync(`${process.env.FUZZ_DUMP}/${experiment}.json`, JSON.stringify({ unexpected, stale }, null, 1));
    expect(unexpected, "differences from R not listed as known").toEqual([]);
    expect(stale, "known differences that no longer differ").toEqual([]);
  } finally {
    setWarningHandler(null);
  }
  return counts;
}
