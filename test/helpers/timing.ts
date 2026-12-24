// Time limits that do not depend on how fast or how loaded the machine running the tests is.
//
// A test that measures time checks one of three things: that a computation finishes (it does not hang or run to an
// iteration cap), that it takes its fast path (a rejection or a limit returned at once, before the long computation),
// or that it is not quadratic. Wall-clock time on a shared or slow machine is noisy, so the limits here are guards and
// not speed targets:
// - Each limit lies far above the time the computation needs (about 10 times or more what it takes on the development
//   machine, an Apple M-series Mac mini) and below the time of the failure it guards against; the comment at each use
//   gives both.
// - The limits are scaled by the speed of the machine: a fixed reference computation is timed once per test file (the
//   best of five runs), and a machine slower than the development machine gets proportionally longer limits.
//   `RSTATS_TIME_FACTOR` multiplies them further (for a runner that is slower still).
// - A run over its limit is timed again (limits below 10 s; two more tries), and the check fails only when every try is
//   over the limit, so that a pause of the machine (garbage collection, other test workers, another process) does not
//   count.
// - A time over its limit is reported and does not fail the test (since 1.49.2: the release waited for the tests to run
//   again because a slow CI runner took 5.6 s where 5 s were allowed). On GitHub Actions the report is a warning on the
//   run's page. `RSTATS_TIME_STRICT=1` makes it a failure. A computation that does not end still fails the test, by
//   vitest's testTimeout.
// With `RSTATS_TIME_LOG` set, every timed computation prints its time (to see how far the limits are from the times).

import { expect } from "vitest";

/** The reference computation: plain floating-point arithmetic, independent of the library */
function reference(): number {
  let s = 0;
  for (let i = 1; i <= 1_000_000; i++) s += Math.log(i) * Math.sin(i);
  return s;
}

/** The reference computation's best time on the development machine (ms) */
const REFERENCE_MS = 30;

let factor: number | undefined;
let sink = 0;

/** How much longer limits are on this machine: at least 1, times RSTATS_TIME_FACTOR */
export function speedFactor(): number {
  if (factor === undefined) {
    let best = Infinity;
    for (let k = 0; k < 5; k++) {
      const t0 = performance.now();
      sink += reference();
      best = Math.min(best, performance.now() - t0);
    }
    // (the sum is used, so that the computation cannot be left out)
    if (!Number.isFinite(sink)) throw new Error("the reference computation is not finite");
    const env = Number(process.env.RSTATS_TIME_FACTOR ?? 1);
    if (!(env > 0)) throw new RangeError(`RSTATS_TIME_FACTOR must be a positive number: ${process.env.RSTATS_TIME_FACTOR}`);
    factor = Math.max(1, best / REFERENCE_MS) * env;
  }
  return factor;
}

/** Reports a time (ms) at or over its limit as a warning, without failing the test; with RSTATS_TIME_STRICT=1 it fails */
export function noteTime(ms: number, limitMs: number, label = ""): void {
  if (ms < limitMs) return;
  const { currentTestName, testPath } = expect.getState();
  const file = testPath?.replace(/^.*[\\/](?=test[\\/])/, "") ?? "";
  const text = `${[file, currentTestName, label].filter(Boolean).join(" > ")}: ${ms.toFixed(0)} ms, over the limit of ${limitMs.toFixed(0)} ms`;
  if (process.env.RSTATS_TIME_STRICT === "1") throw new Error(text);
  // (vitest puts colour codes before the first line, and GitHub reads "::warning" only at the start of a line)
  console.warn(process.env.GITHUB_ACTIONS ? `\n::warning title=Slow::${text.replace(/[\r\n]+/g, " ")}` : `[slow] ${text}`);
}

/** Runs f and returns its value and its time in ms */
export function measure<T>(f: () => T): { value: T; ms: number } {
  const t0 = performance.now();
  const value = f();
  return { value, ms: performance.now() - t0 };
}

export interface WithinOptions {
  /** How often f is run before its time is reported (default 3 below a limit of 10 s, else 1: one more run of a long
   *  computation could take the test past its timeout). f must give the same result each time (set a seed in f). */
  tries?: number;
}

/**
 * Runs f, reports it when it does not take less than `limitMs` (scaled by {@link speedFactor}) and returns the value of its first
 * run. A run over the limit is repeated (see {@link WithinOptions.tries}); it is reported ({@link noteTime}) when every
 * run is over it.
 */
export function expectWithin<T>(limitMs: number, f: () => T, label = "", options: WithinOptions = {}): T {
  const limit = limitMs * speedFactor();
  const tries = options.tries ?? (limitMs < 10_000 ? 3 : 1);
  const times: number[] = [];
  let first: { value: T } | undefined;
  for (let k = 0; k < tries; k++) {
    const { value, ms } = measure(f);
    first ??= { value };
    times.push(ms);
    if (ms < limit) break;
  }
  const best = Math.min(...times);
  if (process.env.RSTATS_TIME_LOG) console.info(`[time] ${label || "(unnamed)"}: ${times.map((t) => t.toFixed(1)).join(", ")} ms (limit ${limit.toFixed(0)} ms)`);
  noteTime(best, limit, label);
  return first!.value;
}
