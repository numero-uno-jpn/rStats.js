// Tukey's (running median) smoothers: R's smooth (stats).
//
// Written for rStats.js from R's help page and Tukey (1977), checked against R's output (experiments/smooth130-log.md,
// section 2):
// - "3": running medians of 3; the ends copied, or Tukey's end-point rule y1 = med3(x1, y2, 3 y2 - 2 y3) (and at the
//   other end), x the stage's input.
// - "3R": "3" repeated (ends copied) until nothing changes, then the end rule once.
// - "S": splitting. Each 2-flat x[i] = x[i+1] whose neighbours both lie on one side (a peak or a valley) gets
//   y[i] = med3(x[i], x[i-1], 3 x[i-1] - 2 x[i-2]) and y[i+1] = med3(x[i+1], x[i+2], 3 x[i+2] - 2 x[i+3]), x the stage's
//   input; a flat without both outer neighbours is skipped unless `doEnds`, when the missing one is the inner one.
//   Nothing happens for n <= 4. Flats of 3 or more are not split (as R, whose help page says otherwise).
// - "3RS3R", "3RSS": the stages in turn; "3RSR": 3R, then S and 3R repeated until nothing changes. With the end rule
//   "Tukey" every 3R stage applies it.
// - `twiceit`: S(x) + S(x - S(x)).
// R's bookkeeping is not imitated (Choice 4 of oracle/smooth130-behaviour.md): R's flag of a changed S stage is wrong
// in some cases and then skips the stages after it; R's compound kinds with the end rule "copy" run S with do.ends
// switched (on by default, off when given). Here the later stages always run, "copy" copies and `doEnds` is as given.

/** The kinds of Tukey's smoothers. @category Smoothing */
export type TukeySmoothKind = "3RS3R" | "3RSS" | "3RSR" | "3R" | "3" | "S";

/**
 * Options for {@link tukeySmooth}.
 *
 * @category Smoothing
 */
export interface TukeySmoothOptions {
  /** The smoother: `"3RS3R"` (default), `"3RSS"`, `"3RSR"`, `"3R"`, `"3"` or `"S"`. */
  kind?: TukeySmoothKind;
  /** Smooth twice ("twicing"): the smooth plus the smooth of the residuals. Default `false`. */
  twiceit?: boolean;
  /** The ends of the "3" stages: `"Tukey"` (default, Tukey's end-point rule) or `"copy"`. */
  endrule?: "Tukey" | "copy";
  /** Split also the 2-flats next to the ends (the missing outer neighbour taken as the inner one). Default `false`. */
  doEnds?: boolean;
}

/**
 * Result of {@link tukeySmooth}.
 *
 * @category Smoothing
 */
export interface TukeySmoothResult {
  /** The smoothed values. */
  y: number[];
  /** The number of passes of the "3" stages (R's `iter`). */
  iter: number;
  /** Whether a splitting stage changed a value (kind "S" only; R's `changed`, which R gets wrong in some cases). */
  changed?: boolean;
}

const med3 = (a: number, b: number, c: number): number => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
const sameValues = (a: readonly number[], b: readonly number[]): boolean => a.every((v, i) => v === b[i]);

/** One pass of running medians of 3, the ends copied */
function pass3(x: readonly number[]): number[] {
  const n = x.length;
  return x.map((v, i) => (i === 0 || i === n - 1 ? v : med3(x[i - 1]!, v, x[i + 1]!)));
}

/** Tukey's end-point rule on y, with the data x of the stage */
function tukeyEnds(y: number[], x: readonly number[]): void {
  const n = y.length;
  if (n < 3) return;
  y[0] = med3(x[0]!, y[1]!, 3 * y[1]! - 2 * y[2]!);
  y[n - 1] = med3(x[n - 1]!, y[n - 2]!, 3 * y[n - 2]! - 2 * y[n - 3]!);
}

function smooth3(x: readonly number[], tukey: boolean): { y: number[]; iter: number } {
  if (x.length < 3) return { y: x.slice(), iter: 0 };
  const y = pass3(x);
  // (as R, not for n = 3, where the rule would read the other end: experiments/smooth130-tukey.json, n3)
  if (tukey && x.length > 3) tukeyEnds(y, x);
  // R's iter: 1 when the pass changed something
  return { y, iter: sameValues(y, x) ? 0 : 1 };
}

function smooth3R(x: readonly number[], tukey: boolean): { y: number[]; iter: number } {
  if (x.length < 3) return { y: x.slice(), iter: 0 };
  let y = x.slice();
  let iter = 0;
  for (;;) {
    const z = pass3(y);
    if (sameValues(z, y)) break;
    y = z;
    iter++;
  }
  if (tukey) {
    const before = y.slice();
    tukeyEnds(y, x);
    if (iter === 0 && !sameValues(before, y)) iter = 1;
  }
  return { y, iter };
}

function splitS(x: readonly number[], doEnds: boolean): { y: number[]; changed: boolean } {
  const n = x.length;
  const y = x.slice();
  if (n <= 4) return { y, changed: false };
  for (let i = 1; i + 2 < n; i++) {
    if (x[i] !== x[i + 1] || x[i - 1] === x[i] || x[i + 2] === x[i + 1]) continue;
    if (!((x[i - 1]! - x[i]!) * (x[i + 2]! - x[i + 1]!) > 0)) continue;
    const hasLeft = i - 2 >= 0, hasRight = i + 3 < n;
    if (!(hasLeft && hasRight) && !doEnds) continue;
    const l2 = hasLeft ? x[i - 2]! : x[i - 1]!;
    const r2 = hasRight ? x[i + 3]! : x[i + 2]!;
    y[i] = med3(x[i]!, x[i - 1]!, 3 * x[i - 1]! - 2 * l2);
    y[i + 1] = med3(x[i + 1]!, x[i + 2]!, 3 * x[i + 2]! - 2 * r2);
  }
  return { y, changed: !sameValues(x, y) };
}

function smoothOnce(x: readonly number[], kind: TukeySmoothKind, tukey: boolean, doEnds: boolean): TukeySmoothResult {
  switch (kind) {
    case "3":
      return smooth3(x, tukey);
    case "3R":
      return smooth3R(x, tukey);
    case "S": {
      const s = splitS(x, doEnds);
      return { y: s.y, iter: s.changed ? 1 : 0, changed: s.changed };
    }
    case "3RS3R": {
      const a = smooth3R(x, tukey);
      const s1 = splitS(a.y, doEnds);
      const b = smooth3R(s1.y, tukey);
      return { y: b.y, iter: a.iter + Number(s1.changed) + b.iter };
    }
    case "3RSS": {
      const a = smooth3R(x, tukey);
      const s1 = splitS(a.y, doEnds);
      const s2 = splitS(s1.y, doEnds);
      return { y: s2.y, iter: a.iter + Number(s1.changed) + Number(s2.changed) };
    }
    case "3RSR": {
      const a = smooth3R(x, tukey);
      let y = a.y, iter = a.iter;
      // S and 3R until nothing changes (a cycle can only shorten flats and runs, so it ends; capped for safety)
      for (let k = 0; k < 10 * x.length + 10; k++) {
        // R's iter counts the cycles, the last (unchanged) one too
        const z = smooth3R(splitS(y, doEnds).y, tukey);
        iter++;
        if (sameValues(z.y, y)) break;
        y = z.y;
      }
      return { y, iter };
    }
  }
}

/**
 * Tukey's running-median smoothers (3RS3R, 3RSS, 3RSR, 3R, 3, S), with twicing. Equivalent to R's `smooth()`. R's
 * bookkeeping errors are not imitated: the stages after a splitting step always run, the end rule `"copy"` copies in
 * every kind, and `doEnds` is as given.
 *
 * @example
 * ```ts
 * tukeySmooth([4, 1, 3, 6, 6, 4, 1, 6, 2, 4, 2]).y; // [3, 3, 3, 3, 4, 4, 4, 4, 2, 2, 2]
 * ```
 *
 * @throws RangeError for missing values or an unknown kind.
 * @category Smoothing
 */
export function tukeySmooth(x: readonly number[], options: TukeySmoothOptions = {}): TukeySmoothResult {
  const kind = options.kind ?? "3RS3R";
  if (!["3RS3R", "3RSS", "3RSR", "3R", "3", "S"].includes(kind)) throw new RangeError(`'kind' should be one of "3RS3R", "3RSS", "3RSR", "3R", "3", "S"`);
  const endrule = options.endrule ?? "Tukey";
  if (endrule !== "Tukey" && endrule !== "copy") throw new RangeError("'endrule' must be \"Tukey\" or \"copy\"");
  if (x.some((v) => Number.isNaN(v))) throw new RangeError("attempt to smooth NA values");
  const tukey = endrule === "Tukey", doEnds = options.doEnds === true;
  const first = smoothOnce(x, kind, tukey, doEnds);
  if (options.twiceit !== true) return first;
  const second = smoothOnce(x.map((v, i) => v - first.y[i]!), kind, tukey, doEnds);
  const out: TukeySmoothResult = { y: first.y.map((v, i) => v + second.y[i]!), iter: first.iter + second.iter };
  if (first.changed !== undefined) out.changed = first.changed || second.changed === true;
  return out;
}
