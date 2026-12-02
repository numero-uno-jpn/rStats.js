// Degenerate data against R (1.34.0, X3; experiments/check134-X3-log.md): each R call of the experiments
// experiments/degenerate134-<area>.R (copied to oracle/_degenerate134-<area>.R and kept in test/fixtures/degenerate134.json
// by oracle/degenerate134.R) is recorded as { value, warnings } or { error, warnings }, the numbers as strings ("NA",
// "NaN", "Inf", "%.17g"). compareCall runs the rStats.js call of the same case and lists how it differs:
//   - R gives a value: the call must return the same fields (R's NA and NaN as NaN, R's +-Inf as +-Infinity, numbers
//     within the tolerance), with R's warnings;
//   - R gives an error: the call must throw (CONTRIBUTING, design rule 1);
//   - the call throws where R gives a value: allowed only for the cases listed with a reason (R's NA or NaN where the
//     result is not defined, design rule 1), else reported.
import { expect } from "vitest";
import { setWarningHandler } from "../../src/index.js";
import { experimentR } from "./experimentFixture.js";

/** One recorded R call. */
export interface RCall {
  value?: unknown;
  error?: string;
  warnings: string[];
}

/** A JS result: the fields to compare with R's (numbers, arrays of numbers, booleans, strings). */
export type Fields = Record<string, unknown>;

/** R's value of a recorded number string. */
export function rNumber(s: unknown): number {
  if (s === null || s === "NA" || s === "NaN") return NaN;
  if (s === "Inf") return Infinity;
  if (s === "-Inf") return -Infinity;
  if (typeof s === "number") return s;
  if (typeof s === "boolean") return s ? 1 : 0;
  return Number(s);
}

const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v.flat(Infinity) : [v]);

/** Options of {@link compareCall}. */
export interface CompareOptions {
  /** Relative tolerance (absolute below 1). Default 1e-6. */
  tol?: number;
  /** Tolerances of single fields. */
  fieldTol?: Record<string, number>;
  /** Fields of R's value not compared (with the reason in the test). */
  skip?: readonly string[];
  /** Compare the warnings (default true). */
  warnings?: boolean;
}

/** Differences of one case (empty when it agrees). */
export function compareCall(r: RCall, call: () => Fields, options: CompareOptions = {}): string[] {
  const tol = options.tol ?? 1e-6;
  let js: Fields | undefined;
  let thrown: unknown;
  try {
    js = call();
  } catch (e) {
    thrown = e;
  }
  if (r.error !== undefined) {
    if (thrown === undefined) return [`R errors (${r.error}); rStats.js returns`];
    return [];
  }
  if (thrown !== undefined) {
    const msg = thrown instanceof Error ? `${thrown.name}: ${thrown.message}` : String(thrown);
    return [`throws (${msg}); R gives a value${rHasNa(r.value) ? " with NA/NaN" : ""}`];
  }
  const bad: string[] = [];
  const value = (r.value ?? {}) as Record<string, unknown>;
  for (const [f, ev] of Object.entries(value)) {
    if (options.skip?.includes(f)) continue;
    if (!(f in js!)) { bad.push(`${f}: missing`); continue; }
    const e = asArray(ev);
    const a = asArray(js![f]);
    if (e.length !== a.length) { bad.push(`${f}: length ${a.length} vs R ${e.length}`); continue; }
    const t = options.fieldTol?.[f] ?? tol;
    e.forEach((ei, i) => {
      const ai = a[i];
      if (typeof ei === "boolean" || (typeof ei === "string" && !/^(NA|NaN|-?Inf|[-+0-9.eE]+)$/.test(ei))) {
        if (ai !== ei) bad.push(`${f}[${i}]: ${String(ai)} vs R ${String(ei)}`);
        return;
      }
      const en = rNumber(ei);
      const an = typeof ai === "boolean" ? (ai ? 1 : 0) : ai === null || ai === undefined ? NaN : Number(ai);
      if (Number.isNaN(en)) { if (!Number.isNaN(an)) bad.push(`${f}[${i}]: ${an} vs R ${String(ei)}`); return; }
      if (!Number.isFinite(en)) { if (an !== en) bad.push(`${f}[${i}]: ${an} vs R ${String(ei)}`); return; }
      if (!(Math.abs(an - en) <= t * Math.max(1, Math.abs(en)))) bad.push(`${f}[${i}]: ${an} vs R ${en}`);
    });
  }
  if (options.warnings !== false) {
    const jw = (js!.warnings as string[] | undefined) ?? [];
    const rw = r.warnings ?? [];
    if (JSON.stringify(jw) !== JSON.stringify(rw)) bad.push(`warnings: ${JSON.stringify(jw)} vs R ${JSON.stringify(rw)}`);
  }
  return bad;
}

function rHasNa(v: unknown): boolean {
  return asArray(typeof v === "object" && v !== null && !Array.isArray(v) ? Object.values(v) : v).some((s) => s === "NA" || s === "NaN");
}

/** A case of a degenerate-data table. */
export interface DegenerateCase {
  /** Path of the R call in the experiment's output ("lm.const_y.summary"). */
  path: string;
  /** The rStats.js call, with the fields to compare (and `warnings`). */
  call: () => Fields;
  options?: CompareOptions;
}

/** R's call at a dotted path of an experiment's output. */
export function rCall(experiment: string, path: string): RCall {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let v: any = experimentR(experiment);
  for (const p of path.split(".")) {
    if (v === undefined || v === null || !(p in v)) throw new Error(`${experiment}: no R call at ${path}`);
    v = v[p];
  }
  return v as RCall;
}

/**
 * Runs the cases against R and checks that the differences are exactly the known ones: `known` maps a case's path to
 * the reason it differs (each difference recorded, CONTRIBUTING design rules 1 and 2); a known case that agrees fails
 * too (the reason no longer holds).
 */
export function checkDegenerate(experiment: string, cases: readonly DegenerateCase[], known: Record<string, string> = {}): void {
  setWarningHandler(() => undefined);
  try {
    const unexpected: string[] = [];
    const stale: string[] = [];
    for (const c of cases) {
      const bad = compareCall(rCall(experiment, c.path), c.call, c.options);
      if (bad.length > 0 && !(c.path in known)) unexpected.push(`${c.path}: ${bad.join("; ")}`);
      if (bad.length === 0 && c.path in known) stale.push(c.path);
    }
    for (const k of Object.keys(known)) if (!cases.some((c) => c.path === k)) stale.push(`${k} (no such case)`);
    expect(unexpected, "differences from R not listed as known").toEqual([]);
    expect(stale, "known differences that no longer differ").toEqual([]);
  } finally {
    setWarningHandler(null);
  }
}
