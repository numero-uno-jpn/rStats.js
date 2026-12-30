// The contract audit without R (1.44.x, the debugging stage: experiments/debug144-log.md). For a sample of the cases of
// a fuzz experiment, through the same calls as the comparison with R, it checks properties that hold for every
// function whatever R says, aimed at the bugs the comparison with R does not see (1.43.0's independent review found
// five after every test passed: rows dropped as missing with a weight of 0, the response column of newdata, the
// correspondence of rows, an option ignored on one form of the input):
// - mutates-input: the call changes a numeric array it was given (the arrays decoded by `nums` during the call are
//   compared with copies taken when they were made)
// - nondeterministic: the same call twice gives different answers (the calls of random functions set their seed)
// - na-row: a row appended to the data with every numeric column NA (other columns repeat the first row) changes a
//   finite number of the answer to another finite number (dropping the row, propagating NaN, an error with a message
//   or a longer per-row array whose extra element is the new row are all fine)
// - zero-weight: a copy of the second row appended with weight 0 changes the answer (beyond longer per-row arrays)
// - length-mismatch-silent: a data frame column, or weights / subset / offset, one element short, and no error
// - crash: any of these calls fails with an engine error (reading a property of undefined, not a function, an invalid
//   array length, the stack) instead of an error of the library's
// - slow: a perturbed call takes more than 20 times the plain call and more than 3 s
// - null-vs-nan: the NA row with null for its missing numbers (as JavaScript users write them) gives another answer
//   than with NaN (1.44.x: survival's vector forms read null as 0, experiments/debug144-log.md S1-S3)
// - option-null (1.44.3): a JavaScript option set to null (R's NA) gives the very answer of the option left out, where
//   the option matters for the case (leaving it out changes the answer): null silently became the default (the
//   pattern of the reviews' T4, U2, V6, W5, X5, Y4 and GLM's findings). It is set on the options after the R names are
//   mapped (the cases write R's NULL as null). CONTRACT_ONLY=option-null runs this property alone.
//   1.44.4: only for an option that some function lets be null (src/internal/nullableOptions.ts). Any other null is
//   an error in checkOptions, so the same answer as left out means that the test's call rebuilt the options and lost
//   the null (72 of the 77 pairs of 1.44.3, each seen at the library as undefined, 0, false or not at all:
//   experiments/review1444-log.md 3). The pairs of a nullable option settled one by one are in NULL_DECIDED.
// - data-usage (1.46.0): the field dataUsage of every result a call made (each result that got counts, and each public
//   function's result as it reports its warnings): nInput = nUsed + the counts of dropped (weights of 0 included, U17),
//   each drop's rows increasing, distinct and as many as its count, the rows at the top distinct and below nInput (not
//   for samples given apart, whose rows are each sample's own, nor inside the parts of groups, which keep the input's
//   rows), and the rows of naAction.omitted those of dropped but for weights of 0. Checked on every call (base, na-row,
//   zero-weight, ...). data-usage-missing: a function of experiments/levels146/06-datausage/targets.json whose result
//   has no dataUsage after the base call. data-usage-none: a base call of a case whose R function reaches such a
//   function (the fuzz coverage, briefs/check-1.35.1/coverage.json, and the contracts' fuzz references) in which no
//   result got counts.
// - large (1.52.1): only with CONTRACT_ONLY=large, see the function of that name
// A finding is one JSON line in the file named by FUZZ_CONTRACT; the case being run is written to <file>.progress
// before each call (a call that never returns leaves its case there). Nothing is asserted. Summaries:
// node scripts/contract-summary.mjs <file>.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { NULLABLE_OPTIONS } from "../../src/internal/nullableOptions.js";
import { setUsageHook, type DataUsage } from "../../src/internal/dataUsage.js";

type Input = Record<string, unknown>;
type Call = (input: Input, opts: Record<string, unknown>) => unknown;
interface Case { fn: string; input: Input; opts: Record<string, unknown> }

/** The arrays decoded by `nums` while a hook is set, with copies (test/helpers/fuzz.ts calls it) */
let decoded: Array<[number[], number[]]> | undefined;
/** While true, `nums` gives null for a missing value instead of NaN (the property null-vs-nan) */
let missingAsNull = false;
export const decodeMissingAsNull = (): boolean => missingAsNull;
export function recordDecoded(a: number[]): void {
  decoded?.push([a, a.slice()]);
}

const ENGINE = /Cannot read propert|Cannot set propert|is not a function|is not iterable|Invalid array length|Maximum call stack|Cannot convert undefined|Cannot convert null|of undefined|of null|Reduce of empty array|is not a constructor/;
// (dataUsage: the counts change with the rows of a perturbed call by design; checked on their own, data-usage)
const SKIP_FIELDS = /^(warnings|call|naAction|na\.action|messages?|dataUsage)$/i;

type Outcome = { ok: true; value: unknown; ms: number } | { ok: false; error: { name: string; message: string; at: string }; ms: number };

function run(call: Call, input: Input, opts: Record<string, unknown>): Outcome {
  const t = performance.now();
  try {
    const value = call(input, opts);
    return { ok: true, value, ms: performance.now() - t };
  } catch (e) {
    const err = e as Error;
    // where it was thrown: the first frame in src/ or test/ (a crash in a table's decoding is not the library's)
    const frame = String(err?.stack ?? "").split("\n").map((l) => l.match(/\/((?:src|test)\/[^:)]+:\d+)/)?.[1]).find((f) => f !== undefined);
    return { ok: false, error: { name: err?.name ?? "?", message: String(err?.message ?? e).slice(0, 200), at: frame ?? "?" }, ms: performance.now() - t };
  }
}

const isEngine = (o: Outcome): boolean => !o.ok && (ENGINE.test(o.error.message) || o.error.name === "ReferenceError");

/**
 * Differences of `other` from `base`: "diff" (a finite number changed, a string or a length), "nan" (a finite number
 * became NaN). With `extra`, an array one longer than base's is compared on base's length.
 */
function differences(base: unknown, other: unknown, extra: boolean, path = "", out: string[] = [], nan: { n: number } = { n: 0 }): string[] {
  if (out.length >= 5) return out;
  if (typeof base === "number" && typeof other === "number") {
    if (Object.is(base, other) || (Number.isNaN(base) && Number.isNaN(other))) return out;
    if (Number.isNaN(other) || other === null) {
      nan.n++;
      return out;
    }
    if (Number.isFinite(base) && Number.isFinite(other) && Math.abs(base - other) <= 1e-9 * Math.max(1, Math.abs(base), Math.abs(other))) return out;
    out.push(`${path}: ${base} -> ${other}`);
    return out;
  }
  if ((typeof base === "number" && Number.isNaN(base) && other === null) || (base === null && typeof other === "number" && Number.isNaN(other))) return out;
  if (typeof base === "number" && Number.isFinite(base) && other === null) {
    nan.n++;
    return out;
  }
  const arr = (v: unknown): unknown[] | undefined => (Array.isArray(v) ? v : ArrayBuffer.isView(v) && !(v instanceof DataView) ? Array.from(v as Float64Array) : undefined);
  const a = arr(base);
  const b = arr(other);
  if (a && b) {
    if (a.length !== b.length && !(extra && b.length === a.length + 1)) {
      out.push(`${path}: length ${a.length} -> ${b.length}`);
      return out;
    }
    for (let i = 0; i < a.length && out.length < 5; i++) differences(a[i], b[i], extra, `${path}[${i}]`, out, nan);
    return out;
  }
  if (base && other && typeof base === "object" && typeof other === "object") {
    const keys = new Set([...Object.keys(base), ...Object.keys(other)]);
    for (const k of keys) {
      if (SKIP_FIELDS.test(k)) continue;
      differences((base as Input)[k], (other as Input)[k], extra, path ? `${path}.${k}` : k, out, nan);
    }
    return out;
  }
  if (base !== other && !(base === undefined && other === undefined)) {
    if (typeof base === "function" && typeof other === "function") return out;
    out.push(`${path}: ${JSON.stringify(base)?.slice(0, 40)} -> ${JSON.stringify(other)?.slice(0, 40)}`);
  }
  return out;
}

/** Whether an encoded value is a number (the fixtures write numbers as strings: "1.5", "NA", "Inf") */
const numeric = (v: unknown): boolean => typeof v === "number" || (typeof v === "string" && v !== "" && (/^(NA|NaN|-?Inf)$/.test(v) || Number.isFinite(Number(v))));
const isColumn = (v: unknown): v is unknown[] => Array.isArray(v) && v.every((e) => e === null || typeof e === "string" || typeof e === "number" || typeof e === "boolean");
const ROW_OPTS = /^(weights|w|subset|offset|cluster|id|strata|group|block)$/i;
const WEIGHT_KEYS = /^(weights|w|wt|wts)$/i;

/** The row-parallel arrays of a case: [holder, key, where] with their common length n (the most common length >= 3) */
function rowArrays(c: Case): { n: number; slots: Array<{ holder: Record<string, unknown>; key: string; where: "input" | "data" | "opts" }> } | undefined {
  const cands: Array<{ holder: Record<string, unknown>; key: string; where: "input" | "data" | "opts" }> = [];
  for (const [k, v] of Object.entries(c.input)) if (isColumn(v)) cands.push({ holder: c.input, key: k, where: "input" });
  const data = c.input.data;
  if (data && typeof data === "object" && !Array.isArray(data)) for (const [k, v] of Object.entries(data as Input)) if (isColumn(v)) cands.push({ holder: data as Input, key: k, where: "data" });
  for (const [k, v] of Object.entries(c.opts)) if (ROW_OPTS.test(k) && isColumn(v)) cands.push({ holder: c.opts, key: k, where: "opts" });
  const count = new Map<number, number>();
  for (const s of cands) {
    const len = (s.holder[s.key] as unknown[]).length;
    if (len >= 3) count.set(len, (count.get(len) ?? 0) + (s.where === "data" ? 10 : 1));
  }
  const n = [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0];
  if (n === undefined) return undefined;
  return { n, slots: cands.filter((s) => (s.holder[s.key] as unknown[]).length === n) };
}

/** A deep copy of a case with `edit` applied to each row-parallel array (located again in the copy) */
function perturb(c: Case, edit: (arr: unknown[], slot: { key: string; where: string }) => unknown[] | undefined): Case | undefined {
  // (the other fields of the case, such as R's value that some tables' option functions read, are kept as they are)
  const copy: Case = { ...c, input: structuredClone(c.input), opts: structuredClone(c.opts) };
  const rows = rowArrays(copy);
  if (rows === undefined) return undefined;
  let changed = false;
  for (const s of rows.slots) {
    const next = edit(s.holder[s.key] as unknown[], s);
    if (next !== undefined) {
      s.holder[s.key] = next;
      changed = true;
    }
  }
  return changed ? copy : undefined;
}

export interface ContractOptions { perFunction: number }

/**
 * The functions that report dataUsage (targets.json) and, by R's function of a case, those its cases reach: the R
 * names of each function in the fuzz coverage (briefs/check-1.35.1/coverage.json, fixtures fuzz135 and fuzz1351) and in
 * its contract's fuzz references (spec/rstats-cs)
 */
let usageTargets: { names: Set<string>; byFn: Map<string, string[]> } | undefined;
function dataUsageTargets(): { names: Set<string>; byFn: Map<string, string[]> } {
  if (usageTargets !== undefined) return usageTargets;
  const list = JSON.parse(readFileSync("experiments/levels146/06-datausage/targets.json", "utf8")) as { name: string }[];
  const names = new Set(list.map((t) => t.name));
  const byFn = new Map<string, string[]>();
  const add = (rFn: string, name: string): void => void byFn.set(rFn, [...new Set([...(byFn.get(rFn) ?? []), name])]);
  const coverage = (JSON.parse(readFileSync("briefs/check-1.35.1/coverage.json", "utf8")) as { functions: Record<string, { r?: string[] }> }).functions;
  for (const name of names) for (const r of coverage[name]?.r ?? []) add(r, name);
  const catalog = (JSON.parse(readFileSync("spec/rstats-cs/catalog.json", "utf8")) as { catalog: { name: string; spec: string }[] }).catalog;
  for (const e of catalog) {
    if (!names.has(e.name)) continue;
    const spec = JSON.parse(readFileSync(`spec/rstats-cs/${e.spec}`, "utf8")) as { verification?: { fuzz?: { rFunction: string }[] } };
    for (const f of spec.verification?.fuzz ?? []) add(f.rFunction, e.name);
  }
  return (usageTargets = { names, byFn });
}

/** What is wrong with counts of dataUsage (at most 5 lines): see data-usage at the top */
function usageProblems(u0: unknown, top = true, path = "dataUsage", out: string[] = []): string[] {
  if (out.length >= 5) return out;
  if (u0 === null || typeof u0 !== "object") {
    out.push(`${path}: not an object`);
    return out;
  }
  const u = u0 as DataUsage;
  if (!Number.isInteger(u.nInput) || !Number.isInteger(u.nUsed) || u.nUsed < 0 || u.nUsed > u.nInput) out.push(`${path}: nInput ${u.nInput}, nUsed ${u.nUsed}`);
  if (!Array.isArray(u.dropped)) {
    out.push(`${path}.dropped: not an array`);
    return out;
  }
  const left = u.dropped.reduce((a, d) => a + d.count, 0);
  if (u.nUsed + left !== u.nInput) out.push(`${path}: nInput ${u.nInput} is not nUsed ${u.nUsed} + dropped ${left}`);
  u.dropped.forEach((d, i) => {
    const r = d.rows;
    if (!Array.isArray(r) || r.length !== d.count) out.push(`${path}.dropped[${i}] (${d.reason}): ${Array.isArray(r) ? r.length : "no"} rows, count ${d.count}`);
    else if (r.some((v, j) => !Number.isInteger(v) || v < 0 || (j > 0 && v <= r[j - 1]!))) out.push(`${path}.dropped[${i}] (${d.reason}): rows not increasing`);
    if (d.variables !== undefined && d.variables[0] !== d.variable) out.push(`${path}.dropped[${i}]: variable ${d.variable} is not variables[0]`);
  });
  const parts = Object.values(u.parts ?? {});
  const apart = parts.length > 0 && u.nInput === parts.reduce((a, p) => a + p.nInput, 0) && parts.every((p) => p.unit === u.unit);
  if (top && !apart) {
    const all = u.dropped.flatMap((d) => (Array.isArray(d.rows) ? d.rows : []));
    if (new Set(all).size !== all.length) out.push(`${path}: a unit left out twice`);
    const over = all.find((v) => v >= u.nInput);
    if (over !== undefined) out.push(`${path}: row ${over} not below nInput ${u.nInput}`);
  }
  for (const [k, p] of Object.entries(u.parts ?? {})) usageProblems(p, p.unit !== u.unit, `${path}.parts.${k}`, out);
  return out;
}

/** The problems of the counts of one result: usageProblems, and naAction's omitted rows against dropped */
function resultUsageProblems(result: object): string[] {
  const r = result as { dataUsage?: unknown; naAction?: { omitted?: unknown } };
  if (!Object.hasOwn(r, "dataUsage")) return [];
  const out = usageProblems(r.dataUsage);
  const u = r.dataUsage as DataUsage;
  const omitted = r.naAction?.omitted;
  if (out.length === 0 && Array.isArray(omitted) && u.unit === "row") {
    const rows = [...new Set(u.dropped.filter((d) => d.reason !== "zeroWeight").flatMap((d) => d.rows))].sort((a, b) => a - b);
    const om = [...(omitted as number[])].sort((a, b) => a - b);
    if (rows.join(",") !== om.join(",")) out.push(`naAction.omitted (${om.length} rows) is not dropped but weights of 0 (${rows.length} rows)`);
  }
  return out;
}

/**
 * Runs the contract audit on the cases of an experiment (those `select` accepts; a sample of `perFunction` per function,
 * evenly spread) and appends the findings to `out`. Returns the number of cases audited per function.
 */
/** The options that some function lets be null (any other null is an error in checkOptions) */
const NULLABLE_ANYWHERE = new Set(Object.values(NULLABLE_OPTIONS).flat());
const DROPPED = "not nullable here (an error in checkOptions); the test's call rebuilds the options and drops the null";
/** Pairs (R's function and the option) of a nullable option whose null is the default by design, with the reason */
const NULL_DECIDED: Record<string, string> = {
  "wilcox.test exact": "R's exact = NULL is its default (the choice by the sample size and ties)",
  "pairwise.wilcox.test exact": "R's exact = NULL is its default (wilcox.test's)",
  "power.roc.test power": "power is the quantity solved for, null as left out",
  "mad center": "null is R's NA and gives NaN; the cases where both answers are NaN (an NA in x)",
  "mad constant": "null is R's NA and gives NaN; the cases where both answers are NaN (an NA in x)",
  "epi.sssupb sidedTest": "null is an error in the function's checks (1.44.3 X5); the test's call drops it",
  "epi.sssupc sidedTest": "null is an error in the function's checks (1.44.3 X5); the test's call drops it",
  // (an option nullable in another function, not in this one: null is an error at the library; seen there as undefined)
  "add1 k": DROPPED,
  "add1 scale": DROPPED,
  "cusum center": DROPPED,
  "cv.glmnet alpha": DROPPED,
  "cv.glmnet maxit": DROPPED,
  "drop1 k": DROPPED,
  "drop1 scale": DROPPED,
  "ewma center": DROPPED,
  "extractAIC k": DROPPED,
  "extractAIC scale": DROPPED,
  "glmnet alpha": DROPPED,
  "qcc center": DROPPED,
  "step k": DROPPED,
  "stepAIC k": DROPPED,
  "svyglm maxit": DROPPED,
};

/** The property option-null: each scalar JavaScript option, left out and set to null */
function optionNull(c: Case, baseValue: unknown, call: (o: Record<string, unknown>, tag: string) => Outcome, mapped: Record<string, unknown>, report: (p: string, d: unknown) => void): void {
  for (const [k, v] of Object.entries(mapped)) {
    if (!(typeof v === "number" || typeof v === "string" || typeof v === "boolean")) continue;
    if (!NULLABLE_ANYWHERE.has(k) || NULL_DECIDED[`${c.fn} ${k}`] !== undefined) continue;
    const without = { ...mapped };
    delete without[k];
    const left = call(without, `option ${k} left out`);
    // (the option must matter here: leaving it out changes the answer)
    if (!left.ok || differences(baseValue, left.value, false).length === 0) continue;
    const nul = call({ ...mapped, [k]: null }, `option ${k} null`);
    if (isEngine(nul)) report("crash", { call: `option ${k} null`, error: nul.ok ? undefined : nul.error });
    else if (nul.ok && differences(left.value, nul.value, false).length === 0) report("option-null", { key: k, given: v });
  }
}

/**
 * The property option-nan (1.44.5): each finite numeric JavaScript option set to NaN (R's NA, as JavaScript users write
 * a missing number) gives the very answer of the option left out, where the option matters for the case: NaN silently
 * became the default (1.44.4: naiveBayesPredict's eps and threshold). CONTRACT_ONLY=option-nan runs it alone.
 */
/** Pairs (R's function and the option) whose NaN keeps a meaning or gives NaN either way, settled one by one (1.44.5) */
const NAN_DECIDED: Record<string, string> = {
  "mad center": "NaN gives NaN (R's NA propagates); the cases where both answers are NaN (an NA in x)",
  "mad constant": "NaN gives NaN (R's NA propagates); the cases where both answers are NaN (an NA in x)",
  "MeanAD center": "NaN gives NaN (R's NA propagates); the cases where both answers are NaN",
  "read_dta n_max": "haven's n_max = NA reads every row, as left out",
  "read_por n_max": "haven's n_max = NA reads every row, as left out",
  "read_sas n_max": "haven's n_max = NA reads every row, as left out",
  "read_sav n_max": "haven's n_max = NA reads every row, as left out",
  "read_xpt n_max": "haven's n_max = NA reads every row, as left out",
  "rma.mv rho": "a NaN fixed component is estimated (metafor's NA), as left out",
  "rma.mv sigma2": "a NaN fixed component is estimated (metafor's NA), as left out",
  "rma.mv tau2": "a NaN fixed component is estimated (metafor's NA), as left out",
  "tmerge tdcstart": "the default is NaN (R's NA before the first time)",
  "power.roc.test FPR21": "the test's call gives a missing limit its default (FPR21 ?? 1); powerRocTest checks its list itself",
  "power.roc.test FPR22": "the test's call gives a missing limit its default (FPR22 ?? 0); powerRocTest checks its list itself",
};

function optionNaN(c: Case, baseValue: unknown, call: (o: Record<string, unknown>, tag: string) => Outcome, mapped: Record<string, unknown>, report: (p: string, d: unknown) => void): void {
  for (const [k, v] of Object.entries(mapped)) {
    if (!(typeof v === "number" && Number.isFinite(v)) || NAN_DECIDED[`${c.fn} ${k}`] !== undefined) continue;
    const without = { ...mapped };
    delete without[k];
    const left = call(without, `option ${k} left out`);
    if (!left.ok || differences(baseValue, left.value, false).length === 0) continue;
    const nan = call({ ...mapped, [k]: NaN }, `option ${k} NaN`);
    if (isEngine(nan)) report("crash", { call: `option ${k} NaN`, error: nan.ok ? undefined : nan.error });
    else if (nan.ok && differences(left.value, nan.value, false).length === 0) report("option-nan", { key: k, given: v });
  }
}

/** The rows of the property large, and the number of arguments at which a call must overflow for it to mean anything */
const LARGE_ROWS = Number(process.env.CONTRACT_ROWS ?? 30_000);
let overflows: boolean | undefined;

/**
 * The property large (1.52.1, issue #55 of claude-code-work): the case with its rows repeated up to LARGE_ROWS, once as
 * they are and once with every value of a measured column different, fails on the call stack: a column spread into
 * arguments, or a recursion as deep as the data. Run in a process with a small stack (CONTRACT_ONLY=large in
 * scripts/contract-run.mjs), so that functions of quadratic time are reached too: fewer rows are timed
 * first, and a case that would take more than 12 s is reported as large-skipped. CONTRACT_ONLY=large runs it alone.
 */
function large(c: Case, call: (k: Case, tag: string) => Outcome, report: (p: string, d: unknown) => void): void {
  if (overflows === undefined) {
    try { Math.max(...new Array<number>(LARGE_ROWS).fill(1)); overflows = false; } catch { overflows = true; }
    if (!overflows) throw new Error(`the stack holds ${LARGE_ROWS} arguments: the property large would find nothing`);
  }
  for (const distinct of [false, true]) {
    const grown = (rows: number): Case | undefined => perturb(c, (arr) => {
      const measured = distinct && arr.every((v) => v === null || numeric(v)) && arr.some((v) => Number.isFinite(Number(v)) && !Number.isInteger(Number(v)));
      return Array.from({ length: rows }, (_, i) => {
        const v = arr[i % arr.length], x = Number(v), k = Math.floor(i / arr.length);
        if (!measured || k === 0 || v === null || v === "" || !Number.isFinite(x)) return v;
        const moved = x + (x === 0 ? 1 : x) * k * 1e-7;
        return typeof v === "number" ? moved : String(moved);
      });
    });
    const tag = distinct ? "distinct" : "repeated", least = grown(LARGE_ROWS / 40), small = grown(LARGE_ROWS / 10), full = grown(LARGE_ROWS);
    if (least === undefined || small === undefined || full === undefined) return report("large-none", {});
    // (the time grows as a power of the rows, taken from a fortieth and a tenth of them)
    const t0 = Math.max(1, call(least, `large ${tag} ${LARGE_ROWS / 40}`).ms);
    if (t0 > 1000) { report("large-skipped", { tag, ms: Math.round(t0) }); continue; }
    const t1 = call(small, `large ${tag} ${LARGE_ROWS / 10}`).ms, expected = t1 * Math.max(10, (t1 / t0) ** (Math.log(10) / Math.log(4)));
    if (expected > 12_000) { report("large-skipped", { tag, ms: Math.round(t1), expected: Math.round(expected) }); continue; }
    const o = call(full, `large ${tag} ${LARGE_ROWS}`);
    if (isEngine(o)) report("large", { tag, error: o.ok ? undefined : o.error });
    else if (!o.ok) report("large-error", { tag, error: o.error });
    else report("large-ok", { tag, ms: Math.round(o.ms) });
  }
}

export function contractAudit(
  experiment: string,
  cases: Case[],
  callOf: (fn: string) => { call: Call; opts: (o: Record<string, unknown>) => Record<string, unknown>; before?: (c: Case) => void } | undefined,
  out: string,
  options: ContractOptions,
  select?: (c: Case) => boolean,
): Record<string, number> {
  // the results that got counts or were reported during a call (data-usage): result -> the public function, if known
  let made = new Map<object, string | undefined>();
  const previousHook = setUsageHook((result, source) => {
    if (source !== undefined || !made.has(result)) made.set(result, source ?? made.get(result));
  });
  try {
    return audit(experiment, cases, callOf, out, options, select, () => {
      const m = made;
      made = new Map();
      return m;
    });
  } finally {
    setUsageHook(previousHook);
  }
}

function audit(
  experiment: string,
  cases: Case[],
  callOf: (fn: string) => { call: Call; opts: (o: Record<string, unknown>) => Record<string, unknown>; before?: (c: Case) => void } | undefined,
  out: string,
  options: ContractOptions,
  select: ((c: Case) => boolean) | undefined,
  takeMade: () => Map<object, string | undefined>,
): Record<string, number> {
  // (the cases of a part are audited; their indices stay those of the experiment, as in the comparison with R)
  const byFn = new Map<string, Case[]>();
  for (const c of cases) if (select === undefined || select(c)) byFn.set(c.fn, [...(byFn.get(c.fn) ?? []), c]);
  const audited: Record<string, number> = {};
  for (const [fn, all] of byFn) {
    const f = callOf(fn);
    if (f === undefined) continue;
    const step = Math.max(1, all.length / options.perFunction);
    const picked = [...new Set(Array.from({ length: Math.min(all.length, options.perFunction) }, (_, j) => all[Math.floor(j * step)]!))];
    for (const c of picked) {
      const index = cases.indexOf(c);
      const where = `${experiment} ${fn}#${index}`;
      const report = (property: string, detail: unknown): void => {
        appendFileSync(out, `${JSON.stringify({ experiment, fn, index, property, opts: c.opts, detail })}\n`);
      };
      // data-usage: the problems of the counts of the results each call made, once per case (with the first call)
      const usageFound = new Map<string, string>();
      const checkUsage = (tag: string): Map<object, string | undefined> => {
        const m = takeMade();
        for (const [result, source] of m) {
          for (const p of resultUsageProblems(result)) if (!usageFound.has(`${source ?? "?"}: ${p}`)) usageFound.set(`${source ?? "?"}: ${p}`, tag);
        }
        return m;
      };
      const go = (k: Case, tag: string): Outcome => {
        writeFileSync(`${out}.progress`, `${where} ${tag}\n`);
        f.before?.(k);
        takeMade();
        const o = run(f.call, k.input, f.opts(k.opts));
        checkUsage(tag);
        return o;
      };
      // the plain call, with the arrays it decoded, and the results it made (data-usage-missing, data-usage-none)
      decoded = [];
      writeFileSync(`${out}.progress`, `${where} base\n`);
      f.before?.(c);
      takeMade();
      const base = run(f.call, c.input, f.opts(c.opts));
      const baseMade = checkUsage("base");
      if (base.ok) {
        const { names, byFn } = dataUsageTargets();
        const missing = [...new Set([...baseMade].filter(([r, s]) => s !== undefined && names.has(s) && !Object.hasOwn(r, "dataUsage")).map(([, s]) => s!))];
        if (missing.length > 0) report("data-usage-missing", { functions: missing });
        const expected = byFn.get(fn) ?? [];
        if (expected.length > 0 && ![...baseMade.keys()].some((r) => Object.hasOwn(r, "dataUsage"))) report("data-usage-none", { functions: expected });
      }
      const reportUsage = (): void => {
        if (usageFound.size > 0) report("data-usage", [...usageFound].slice(0, 5).map(([p, tag]) => `${p} (${tag})`));
      };
      if (process.env.CONTRACT_ONLY === "option-nan") {
        decoded = undefined;
        audited[fn] = (audited[fn] ?? 0) + 1;
        if (base.ok) optionNaN(c, base.value, (o, tag) => { writeFileSync(`${out}.progress`, `${where} ${tag}\n`); f.before?.(c); return run(f.call, c.input, o); }, f.opts(c.opts), report);
        reportUsage();
        continue;
      }
      if (process.env.CONTRACT_ONLY === "large") {
        decoded = undefined;
        audited[fn] = (audited[fn] ?? 0) + 1;
        if (base.ok) large(c, (k, tag) => go(k, tag), report);
        continue;
      }
      if (process.env.CONTRACT_ONLY === "option-null") {
        decoded = undefined;
        audited[fn] = (audited[fn] ?? 0) + 1;
        if (base.ok) optionNull(c, base.value, (o, tag) => { writeFileSync(`${out}.progress`, `${where} ${tag}\n`); f.before?.(c); return run(f.call, c.input, o); }, f.opts(c.opts), report);
        reportUsage();
        continue;
      }
      const seen = decoded;
      decoded = undefined;
      for (const [a, copy] of seen) {
        const d = differences(copy, a, false);
        if (d.length) {
          report("mutates-input", d.slice(0, 3));
          break;
        }
      }
      if (isEngine(base)) report("crash", { call: "base", error: base.ok ? undefined : base.error });
      const again = go(c, "again");
      if (base.ok !== again.ok) report("nondeterministic", { first: base.ok ? "value" : base.error, second: again.ok ? "value" : again.error });
      else if (base.ok && again.ok) {
        const d = differences(base.value, again.value, false);
        if (d.length) report("nondeterministic", d);
      }
      audited[fn] = (audited[fn] ?? 0) + 1;
      if (!base.ok) {
        reportUsage();
        continue;
      }
      optionNull(c, base.value, (o, tag) => { writeFileSync(`${out}.progress`, `${where} ${tag}\n`); f.before?.(c); return run(f.call, c.input, o); }, f.opts(c.opts), report);
      const slow = (o: Outcome, tag: string): void => {
        if (o.ms > 3000 && o.ms > 20 * base.ms) report("slow", { call: tag, ms: Math.round(o.ms), baseMs: Math.round(base.ms) });
      };
      // an NA row: every numeric column NA, the others repeat the first row, weights 1
      const naCase = perturb(c, (arr, s) => {
        if (s.where === "opts" && WEIGHT_KEYS.test(s.key)) return [...arr, typeof arr[0] === "number" ? 1 : "1"];
        if (s.where === "opts") return [...arr, arr[0]];
        return [...arr, arr.every((v) => v === null || numeric(v)) ? null : arr[0]];
      });
      if (naCase) {
        const o = go(naCase, "na-row");
        slow(o, "na-row");
        if (isEngine(o)) report("crash", { call: "na-row", error: o.ok ? undefined : o.error });
        else if (o.ok) {
          const d = differences(base.value, o.value, true);
          if (d.length) report("na-row", d);
        }
        // the same NA row with null for the missing numbers: JavaScript users write null, and Number(null) is 0
        missingAsNull = true;
        let n: Outcome;
        try {
          n = go(naCase, "na-row null");
        } finally {
          missingAsNull = false;
        }
        if (isEngine(n)) report("crash", { call: "na-row null", error: n.ok ? undefined : n.error });
        else if (o.ok !== n.ok) report("null-vs-nan", { nan: o.ok ? "value" : o.error, null: n.ok ? "value" : n.error });
        else if (o.ok && n.ok) {
          const d = differences(o.value, n.value, false);
          if (d.length) report("null-vs-nan", d);
        }
      }
      // a copy of the second row with weight 0
      const rows = rowArrays(c);
      // weights: an array option, or the data column an option names (opts.weights = "w"; input.weighted with a column w)
      const named = typeof c.opts.weights === "string" ? c.opts.weights : c.input.weighted === true || c.input.weighted === "TRUE" ? "w" : undefined;
      const isWeight = (s: { key: string; where: string }): boolean => (s.where === "opts" && WEIGHT_KEYS.test(s.key)) || (s.where === "data" && s.key === named);
      const hasWeights = rows?.slots.some(isWeight);
      if (rows && hasWeights) {
        const wCase = perturb(c, (arr, s) => [...arr, isWeight(s) ? (typeof arr[0] === "number" ? 0 : "0") : arr[1]]);
        if (wCase) {
          const o = go(wCase, "zero-weight");
          slow(o, "zero-weight");
          if (isEngine(o)) report("crash", { call: "zero-weight", error: o.ok ? undefined : o.error });
          else if (o.ok) {
            const d = differences(base.value, o.value, true);
            if (d.length) report("zero-weight", d);
          }
        }
      }
      // a data frame column, or weights / subset / offset, one short
      if (rows) {
        for (const target of rows.slots.filter((s) => s.where === "data" || s.where === "opts").slice(0, 1)) {
          const mCase = perturb(c, (arr, s) => (s.key === target.key && s.where === target.where ? arr.slice(0, -1) : undefined));
          if (mCase) {
            const o = go(mCase, `short ${target.where}.${target.key}`);
            slow(o, "short");
            if (isEngine(o)) report("crash", { call: `short ${target.where}.${target.key}`, error: o.ok ? undefined : o.error });
            else if (o.ok) report("length-mismatch-silent", { short: `${target.where}.${target.key}` });
          }
        }
        // every row-parallel array empty
        const eCase = perturb(c, () => []);
        if (eCase) {
          const o = go(eCase, "empty");
          slow(o, "empty");
          if (isEngine(o)) report("crash", { call: "empty", error: o.ok ? undefined : o.error });
        }
      }
      reportUsage();
    }
  }
  return audited;
}
