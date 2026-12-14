// Optional arguments that a function takes either by position (R's order) or in an options object: the object in
// place of the first optional argument, or after the positional ones. A value given both ways is a RangeError.
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

import { checkOptions } from "./checkOptions.js";

/** An options object: a plain object, not an array, a typed array or a function */
export function isOptionsObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

/**
 * The optional arguments from `args` (the arguments from the first optional one on), each named by `names` in
 * order. An options object at a position ends the positional arguments; one may also follow all of them. A key given
 * both by position and in the options is a RangeError. Positional `undefined` counts as not given. With `fnName`, a key
 * of the options that is not in `names` is a RangeError (checkOptions), for a function whose options are not checked
 * by the generated code (the function splinefun returns).
 */
export function optionalArgs<O extends object>(
  names: readonly (keyof O & string)[],
  args: readonly unknown[],
  fnName?: string,
): Partial<O> {
  const out: Record<string, unknown> = {};
  let options: Record<string, unknown> | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (i <= names.length && isOptionsObject(a)) {
      options = a;
      break;
    }
    // 1.44.4: a positional null is R's NA, an error as a null option (checkOptions): it became the default
    // (cohenES("r", null), glmResiduals(fit, null); experiments/review1444-log.md 3)
    if (i < names.length && a === null) throw new RangeError(`argument '${names[i]!}' is null (R's NA); leave it out for its default`);
    if (i < names.length && a !== undefined) out[names[i]!] = a;
  }
  if (options !== undefined) {
    if (fnName !== undefined) checkOptions(options, names, fnName);
    for (const name of names) {
      if (options[name] === undefined) continue;
      if (Object.hasOwn(out, name)) throw new RangeError(`'${name}' is given both as an argument and in the options`);
      out[name] = options[name];
    }
  }
  return out as Partial<O>;
}

/**
 * A positional number given as NaN, R's NA, is an error where the function has no use for it (1.44.6: NaN passed the
 * comparisons and became an engine error inside ma and powerFree1wayTest, or kpssStatistic's lag 0;
 * experiments/posnan1446-log.md). Options are checked by checkOptions; this is for the positional arguments.
 */
export function checkArgNotNaN(value: number | null | undefined, name: string): void {
  if (typeof value === "number" && Number.isNaN(value)) throw new RangeError(`argument '${name}' is NaN (R's NA)`);
}

/** The first options object among `args` (the optional arguments of optionalArgs), for the check of its keys */
export function optionsIn(args: readonly unknown[]): Record<string, unknown> | undefined {
  for (const a of args) if (isOptionsObject(a)) return a;
  return undefined;
}
