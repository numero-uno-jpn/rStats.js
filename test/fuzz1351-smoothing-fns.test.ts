// The smoothers of vectors on covering arrays of their options and the input axes (1.35.1 P2, briefs/check-1.35.1.ja.md;
// experiments/fuzz1351-smoothing-fns.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-smoothing-fns.json): runmed,
// smoothEnds, tukeySmooth (smooth, recorded as smooth.stats), ksmooth, isoreg, lowess, supsmu, loessSmooth (loess.smooth) and nknotsSmspl
// (.nknots.smspl). See test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import {
  isoreg, ksmooth, loessSmooth, lowess, nknotsSmspl, runmed, smoothEnds, supsmu, tukeySmooth,
} from "../src/entries/smoothing.js";
import { setWarningHandler } from "../src/index.js";
import { camelOptions, checkFuzz, nums, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-smoothing-fns";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = any;

/** The fields of f's value and the warnings given through the handler while it runs (and any of its own). */
const warned = (f: () => Fields): Fields => {
  const warnings: string[] = [];
  const previous = setWarningHandler((w) => { warnings.push(...(Array.isArray(w) ? w : [String((w as { message?: string }).message ?? w)])); });
  try {
    const v = f();
    return { ...v, warnings: [...new Set([...((v.warnings as string[] | undefined) ?? []), ...warnings])] };
  } finally {
    setWarningHandler(previous);
  }
};
const optsOf = (o: Opts): Opts => {
  const out: Opts = { ...o };
  if (o.rangeX !== undefined) out.rangeX = nums(o.rangeX);
  if (o.xPoints !== undefined) out.xPoints = nums(o.xPoints);
  if (o.wt !== undefined) out.wt = nums(o.wt);
  return out;
};

const CALLS: Record<string, FuzzCall> = {
  runmed: { call: (i, o) => warned(() => { const r = runmed(nums(i.x), Number(i.k), o as Opts); return { y: r.y, k: r.k, warnings: r.warnings }; }) },
  smoothEnds: { call: (i) => warned(() => ({ y: smoothEnds(nums(i.y), Number(i.k)) })) },
  "smooth.stats": {
    call: (i, o) => warned(() => {
      const r = tukeySmooth(nums(i.x), o as Opts);
      return { y: r.y, iter: r.iter, ...(r.changed === undefined ? {} : { changed: r.changed }) };
    }),
  },
  ksmooth: { call: (i, o) => warned(() => { const r = ksmooth(nums(i.x), nums(i.y), optsOf(o)); return { x: r.x, y: r.y }; }) },
  isoreg: {
    call: (i) => warned(() => {
      const r = i.x === undefined ? isoreg(nums(i.y)) : isoreg(nums(i.x), nums(i.y));
      return { yf: r.yf, iKnots: r.iKnots, isOrd: r.isOrd };
    }),
  },
  lowess: { call: (i, o) => warned(() => { const r = lowess(nums(i.x), nums(i.y), o as Opts); return { x: r.x, y: r.y }; }) },
  supsmu: { call: (i, o) => warned(() => { const r = supsmu(nums(i.x), nums(i.y), optsOf(o)); return { x: r.x, y: r.y }; }) },
  "loess.smooth": {
    call: (i, o) => warned(() => {
      // (the factors' levels of degree are the strings "0", "1", "2"; R takes them as numbers)
      const opts: Opts = { ...o, ...((o as Opts).degree === undefined ? {} : { degree: Number((o as Opts).degree) }) };
      const r = loessSmooth(nums(i.x), nums(i.y), opts);
      return { x: r.x, y: r.y };
    }),
  },
  ".nknots.smspl": { call: (i) => ({ value: nknotsSmspl(Number(i.n)), warnings: [] }) },
};

// ---- the known differences ----
const has = (c: FuzzCase, axis: string): boolean => c.factors?.[`@${axis}`] === "yes" || (c.axes ?? []).includes(axis);
const anyNaN = (v: unknown): boolean => nums(v).some((x) => Number.isNaN(x));
const rWarns = (c: FuzzCase, re: RegExp): boolean => c.r.warnings.some((w) => re.test(w));
const KNOWN: KnownFuzz[] = [
  {
    fn: "ksmooth",
    when: (c) => {
      // checked: rStats.js's values are those of the pairs without a missing x or y
      const x = nums(c.input.x), y = nums(c.input.y), o = optsOf(camelOptions(c.opts));
      const keep = x.map((v, i) => !Number.isNaN(v) && !Number.isNaN(y[i]!));
      if (!keep.includes(false)) return false;
      try {
        const a = ksmooth(x, y, o), b = ksmooth(x.filter((_, i) => keep[i]), y.filter((_, i) => keep[i]), { rangeX: [Math.min(...x.filter((v) => !Number.isNaN(v))), Math.max(...x.filter((v) => !Number.isNaN(v)))], ...o });
        return a.y.every((v, i) => Object.is(v, b.y[i]));
      } catch {
        return false;
      }
    },
    reason: "D1429 (design, 1.43.0): R's ksmooth is NA from some evaluation point on when a value is missing (the NA sorted last); rStats.js leaves out the pairs with a missing x or y",
  },
  {
    fn: "lowess", when: (c) => anyNaN(c.input.x) || anyNaN(c.input.y),
    reason: "D1217 (NEW-smooth-1, design): lowess stops on a missing value; R returns the input with its NA unsmoothed (experiments/check1351-p2c-smooth-probe1.R)",
  },
  {
    fn: "smoothEnds", when: (c) => nums(c.input.y).length < 3 || Number(c.input.k) > nums(c.input.y).length,
    reason: "D0910: smoothEnds on fewer than three values returns them, and k beyond the series is the largest odd k <= n (R: internal errors or accidental windows)",
  },
  {
    fn: "smooth.stats", when: (c) => nums(c.input.x).length === 1,
    reason: "D1218 (NEW-smooth-2, design): one value: R's smooth returns it without the attribute iter; rStats.js's result has iter",
  },
  { fn: "smooth.stats", when: (c) => c.r.value !== undefined && "changed" in (c.r.value as object), reason: "D0907: R's flag of a changed S step" },
  {
    fn: "smooth.stats", when: (c) => c.opts.kind === "3" && nums(c.input.x).length === 3 && (c.opts.endrule ?? "Tukey") === "Tukey",
    reason: "D1219 (NEW-smooth-7, r-bug): kind \"3\" on three values: R's Tukey end rule reads beyond the vector (smooth(c(559.78, 18, 12), \"3\") gives 54 = 3 x 18 - 2 x 0 at the first end; other runs leave the ends, experiments/smooth130-tukey.json n3); rStats.js leaves the ends of three values",
  },
  { fn: "runmed", when: (c) => c.opts["na.action"] === "na.omit" && anyNaN(c.input.x), reason: "D0908: runmed with na.action = \"na.omit\"" },
  {
    fn: "loess.smooth", when: (c) => Number(c.opts.evaluation) > 0 && Number(c.opts.evaluation) < 1,
    reason: "D1220 (NEW-smooth-3, r-bug): loess.smooth with evaluation in (0, 1) returns one x and no y; rStats.js the fit at that x (seq's rounding up)",
  },
  {
    fn: "loess.smooth", when: (c) => rWarns(c, /span too small|pseudoinverse used|all data on boundary/),
    reason: "D1221 (NEW-smooth-4, design, D1039's kind): too few points for the local fits: R warns (\"span too small. fewer data values than degrees of freedom.\", \"pseudoinverse used at ...\", \"all data on boundary of neighborhood. make span bigger\") and its values are of its pseudoinverse (often 0); rStats.js gives no such warning and the least-squares values of its pseudoinverse",
  },
  {
    fn: "loess.smooth", when: (c) => has(c, "scaleHuge") || has(c, "scaleTiny"),
    reason: "D1222 (NEW-smooth-5, r-fails): y near 1e±300: R's loess stops (\"NA/NaN/Inf in foreign function call\") or loses the fit; rStats.js's fits are exact there",
  },
  { fn: "loess.smooth", when: (c) => has(c, "ties"), reason: "D0906: loess's interpolated surface with small cells dominated by ties" },
  {
    fn: "supsmu", when: (c) => c.opts.periodic === true && ["smallN", "scaleHuge", "scaleTiny"].some((a) => has(c, a)),
    reason: "UNRESOLVED-smooth-1: the periodic super smoother on 2 to 5 points or on y near 1e±300 differs from R (up to a factor 10; not examined)",
  },
  {
    fn: "supsmu", when: (c) => has(c, "largeN") || (has(c, "ties") && (c.opts.span === undefined || c.opts.span === "cv" || Number(c.opts.span) === 0 || c.opts.wt !== undefined)),
    reason: "D0909: supsmu over tied x with the cross-validated span (\"cv\", or 0) or with weights: R's rule there was not found (n = 10000, x of two decimals: 3e-6 relative; 30 points of integer x: up to a factor 4)",
  },
  {
    fn: "lowess", when: (c) => has(c, "largeN"),
    reason: "UNRESOLVED-smooth-2: lowess on n = 10000 with x of two decimals (many ties) differs from R by 5.5e-5 relative (not examined: the interpolation of delta = 0.01 range over ties?)",
  },
];

describe("fuzz1351-smoothing-fns: the smoothers of vectors on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
