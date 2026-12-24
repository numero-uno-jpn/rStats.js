// 1.38.0 against R (test/fixtures/cluster138.json from oracle/cluster138.R, x86_64 R): cluster's silhouette, classInt's
// classIntervals in every style (with R's random state after the random ones), e1071's naiveBayes and predict, and
// Ckmeans.1d.dp. Each case carries its input.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ckmeans, classIntervals, dist, naiveBayes, naiveBayesPredict, silhouette, type ClassIntervalsOptions } from "../src/entries/multivariate.js";
import { runif, setSeed } from "../src/entries/distributions.js";

type Case = Record<string, any> & { fn: string; tag: string; expected: Record<string, any> };
const cases = JSON.parse(readFileSync(new URL("./fixtures/cluster138.json", import.meta.url), "utf8")) as Case[];

function num(v: unknown): number {
  if (v === "NA" || v === "NaN" || v === null) return NaN;
  if (v === "Inf") return Infinity;
  if (v === "-Inf") return -Infinity;
  return Number(v);
}
const nums = (v: unknown): number[] => (Array.isArray(v) ? v : [v]).map(num);
const arr = <T>(v: T | T[]): T[] => (Array.isArray(v) ? v : [v]);

/** Relative (absolute near 0) difference of each pair, or a message */
function differs(label: string, actual: readonly number[], expected: readonly number[], tol: number): string | null {
  if (actual.length !== expected.length) return `${label}: length ${actual.length}, R ${expected.length}`;
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i]!;
    const e = expected[i]!;
    if (Object.is(a, e) || (Number.isNaN(a) && Number.isNaN(e))) continue;
    const err = Math.abs(a - e) / Math.max(1, Math.abs(e));
    if (!(err <= tol)) return `${label}[${i}]: ${a}, R ${e}`;
  }
  return null;
}

describe("silhouette (cluster)", () => {
  for (const c of cases.filter((k) => k.fn === "silhouette")) {
    it(c.tag, () => {
      const rows = (c.rows as unknown[]).map((r) => nums(r));
      const d = dist(rows, { method: c.method });
      const codes = arr(c.codes as number | number[]);
      if (c.expected.error) {
        expect(() => silhouette(codes, d)).toThrow();
        return;
      }
      const s = silhouette(codes, d);
      if (c.expected.na) {
        expect(s).toBeNull();
        return;
      }
      expect(s).not.toBeNull();
      const e = c.expected;
      expect(s!.cluster).toEqual(arr(e.cluster));
      expect(s!.neighbor).toEqual(arr(e.neighbor));
      expect(differs("silWidth", s!.silWidth, nums(e.silWidth), 1e-13)).toBeNull();
      expect(differs("avgWidth", [s!.avgWidth], nums(e.avgWidth), 1e-13)).toBeNull();
      expect(s!.clusters).toEqual(arr(e.clusters));
      expect(differs("clusAvgWidths", s!.clusAvgWidths, nums(e.clusAvgWidths), 1e-13)).toBeNull();
      expect(s!.clusSizes).toEqual(arr(e.clusSizes));
      const q = s!.siSummary;
      expect(differs("siSummary", [q.min, q.q1, q.median, q.mean, q.q3, q.max], nums(e.siSummary), 1e-13)).toBeNull();
    });
  }
});

describe("ckmeans (Ckmeans.1d.dp)", () => {
  for (const c of cases.filter((k) => k.fn === "ckmeans")) {
    it(c.tag, () => {
      const y = nums(c.y);
      const opts = { y: y.length === 1 ? y[0]! : y, estimateK: c.est, method: c.method };
      const k = arr(c.k as number | number[]);
      const kk = k.length === 1 ? k[0]! : ([k[0]!, k[1]!] as [number, number]);
      const e = c.expected;
      if (e.error) {
        expect(() => ckmeans(nums(c.x), kk, opts)).toThrow();
        return;
      }
      const f = ckmeans(nums(c.x), kk, opts);
      expect(f.cluster).toEqual(arr(e.cluster));
      expect(differs("centers", f.centers, nums(e.centers), 1e-13)).toBeNull();
      expect(differs("withinss", f.withinss, nums(e.withinss), 1e-9)).toBeNull();
      expect(differs("size", f.size, nums(e.size), 1e-14)).toBeNull();
      expect(differs("totss", [f.totss, f.totWithinss], [num(e.totss), num(e.totWithinss)], 1e-12)).toBeNull();
      // betweenss = totss - tot.withinss: an error relative to totss
      expect(Math.abs(f.betweenss - num(e.betweenss))).toBeLessThanOrEqual(1e-12 * Math.max(1, num(e.totss)));
      expect(differs("bic", f.bic.map((b) => b.bic), nums(e.bic), 1e-10)).toBeNull();
      expect(f.warnings).toEqual(arr(e.warnings ?? []));
    });
  }
});

/** R's numbers as strings (NA as "NA"), logicals and strings as they are */
function frame(cols: Record<string, unknown[]>): Record<string, (number | string | boolean | null)[]> {
  const out: Record<string, (number | string | boolean | null)[]> = {};
  for (const [name, col] of Object.entries(cols)) {
    const values = arr(col);
    const numeric = values.every((v) => v === null || (typeof v === "string" && (v === "NA" || !Number.isNaN(Number(v)))));
    const looksNumber = numeric && values.some((v) => typeof v === "string" && /^-?[\d.]/.test(v));
    out[name] = values.map((v) => (v === null || v === "NA" ? null : looksNumber ? Number(v) : (v as string | boolean)));
  }
  return out;
}

describe("naiveBayes and predict (e1071)", () => {
  for (const c of cases.filter((k) => k.fn === "naiveBayes")) {
    it(c.tag, () => {
      const data = frame(c.data);
      const levels: Record<string, string[]> = {};
      for (const [k, v] of Object.entries({ ...(c.levels ?? {}), ...(c.newLevels ?? {}) })) levels[k] = arr(v as string[]);
      const fit = naiveBayes("y ~ .", data, { laplace: c.laplace, levels });
      const e = c.expected;
      expect(differs("apriori", fit.apriori, arr(e.apriori), 0)).toBeNull();
      expect(fit.predictors).toEqual(arr(e.tableNames));
      const nc = fit.levels.length;
      for (const p of fit.predictors) {
        const t = fit.tables[p]!;
        const flat = nums(e.tables[p]);
        if (t.kind === "numeric") {
          expect(differs(`${p} mean`, t.mean, flat.slice(0, nc), 1e-14)).toBeNull();
          expect(differs(`${p} sd`, t.sd, flat.slice(nc), 1e-14)).toBeNull();
        } else {
          // R: classes x levels, column-major
          const mine = t.levels.flatMap((_, j) => t.prob.map((row) => row[j]!));
          expect(differs(`${p} prob`, mine, flat, 1e-14)).toBeNull();
        }
      }
      const nd = frame(c.newdata);
      const raw = naiveBayesPredict(fit, nd, { type: "raw", threshold: c.threshold, eps: c.eps });
      const rawR = (e.raw as unknown[][]).map((r) => nums(r));
      expect(raw.length).toBe(rawR.length);
      // (a declared class without training rows: e1071's posteriors are NaN for every class; rStats.js's 0 for it and those
      // of the fit without it for the others, 1.49.2)
      if (c.tag === "empty class") {
        const full = fit.apriori.map((a, k) => (a > 0 ? k : -1)).filter((k) => k >= 0);
        expect(rawR.flat().every(Number.isNaN)).toBe(true);
        const without = naiveBayesPredict(naiveBayes("y ~ .", data, { laplace: c.laplace, levels: { ...levels, y: full.map((k) => fit.levels[k]!) } }), nd, { type: "raw", threshold: c.threshold, eps: c.eps });
        raw.forEach((row, i) => {
          expect(differs(`raw[${i}]`, full.map((k) => row[k]!), without[i]!, 1e-12)).toBeNull();
          expect(row.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 12);
        });
      } else raw.forEach((row, i) => expect(differs(`raw[${i}]`, row, rawR[i]!, 1e-12)).toBeNull());
      expect(naiveBayesPredict(fit, nd, { threshold: c.threshold, eps: c.eps })).toEqual(arr(e.class));
    });
  }
});

const R_OPTION: Record<string, keyof ClassIntervalsOptions> = {
  sd_m: "sdM", fixedBreaks: "fixedBreaks", thr: "thr", iqr_mult: "iqrMult", intervalClosure: "intervalClosure", type: "type",
  method: "method", level: "level", scalest: "scalest", gridsize: "gridsize", truncate: "truncate", "range.x": "rangeX",
  nstart: "nstart", "iter.base": "iterBase", "base.centers": "baseCenters", "hclust.method": "hclustMethod", rtimes: "rtimes",
  samp_prop: "sampProp", largeN: "largeN", warnLargeN: "warnLargeN",
};
const VECTOR_OPTIONS = new Set(["sdM", "fixedBreaks", "rangeX"]);

describe("classIntervals (classInt)", () => {
  for (const c of cases.filter((k) => k.fn === "classIntervals")) {
    it(c.tag, () => {
      const opts: Record<string, unknown> = { style: c.style };
      for (const [rName, value] of Object.entries(c.options ?? {})) {
        if (rName === "verbose") continue;
        const key = R_OPTION[rName];
        if (!key) throw new Error(`no option for ${rName}`);
        opts[key] = VECTOR_OPTIONS.has(key) ? nums(value) : typeof value === "string" && !Number.isNaN(Number(value)) ? Number(value) : value;
      }
      const x = nums(c.x).map((v) => (Number.isNaN(v) ? null : v));
      const e = c.expected;
      if (c.seed !== null) setSeed(c.seed);
      const run = () => classIntervals(x, c.n ?? undefined, opts as ClassIntervalsOptions);
      if (e.error) {
        expect(run).toThrow(e.error);
      } else {
        const r = run();
        if (c.style === "maximum" && c.tag === "maximum s n=5") {
          // the 4th and 5th gaps are both 0.8 in the data's decimals (-1.7 to -0.9, 1.1 to 1.9): ties, whatever the unit; in
          // binary the first is the larger, and R cuts there only (1.49.2)
          expect(r.brks).toEqual([-3.1, -2.4000000000000004, -1.3, 1.5, 2.3499999999999996, 3.6, 4.4].map((v) => expect.closeTo(v, 12)));
          return;
        }
        // dpih: R sums by FFT, rStats.js directly (an ulp or two)
        expect(differs("brks", r.brks, nums(e.brks), c.style === "dpih" ? 1e-14 : 0)).toBeNull();
        expect(r.nobs).toBe(e.nobs);
        expect(r.intervalClosure).toBe(e.closure);
        expect(r.warnings).toEqual(arr(e.warnings));
      }
      if (e.nextRunif !== undefined) expect((runif(1) as number[])[0]).toBe(num(e.nextRunif));
    });
  }
});
