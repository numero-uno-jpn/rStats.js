// Studies without weight in the meta functions against R (test/fixtures/meta134.json from oracle/meta134.R; the
// experiments in experiments/check134-meta-log.md): metacont with a standard deviation of 0 (no weight, R's note),
// subgroups, metacum and metainf with one row per study, the notes of trimfill, metabias and metareg, trimfill's error
// with fewer than three studies, and ROM / MLN with a mean of 0 (left out here, counted in R's k); from
// experiments/check134-meta2-log.md, metacum and metainf on MH and Peto fits, metagen's seTE of 0, the seTE NaN of
// metamean's sd of 0 and ROM's negative ratio, and the prediction interval of one study.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { setWarningHandler, type WarningHandler } from "../src/index.js";
import { metagen, type MetaResult } from "../src/meta/metagen.js";
import { metabin } from "../src/meta/metabin.js";
import { metacont, metainc, metamean } from "../src/meta/metaother.js";
import { metabias, metacum, metainf, metareg, metaSubgroup, trimfill } from "../src/meta/metaextra.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const fx = JSON.parse(readFileSync(new URL("./fixtures/meta134.json", import.meta.url), "utf8")) as Record<string, any>;
type Data = Record<"n1" | "m1" | "s1" | "n2" | "m2" | "s2" | "e1" | "en1" | "e2" | "en2", number[]>;
const { n1, m1, s1, n2, m2, s2, e1, en1, e2, en2 } = fx.data as Data;
const NOTE = "Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis.";

afterEach(() => {
  setWarningHandler(null);
});

/**
 * Fields that differ from R's beyond tol (relative above 1); R's null (NA, NaN, +-Inf) must be a non-finite value. The
 * bounds of tau2's interval within 2.5e-4 absolute: R's root search stops at uniroot's eps^0.25 (differences D0668).
 */
function diffs(a: Record<string, unknown>, r: Record<string, unknown>, tol: number, skip: readonly string[] = []): string[] {
  const bad: string[] = [];
  for (const [f, ev] of Object.entries(r)) {
    if (f === "warnings" || skip.includes(f)) continue;
    const e = Array.isArray(ev) ? ev : [ev]; const av = a[f]; const x = Array.isArray(av) ? av : [av];
    if (x.length !== e.length) { bad.push(`${f}: length ${x.length} vs ${e.length}`); continue; }
    e.forEach((ei, i) => {
      const y = x[i] as number | null;
      if (ei === null) { if (y !== null && Number.isFinite(y)) bad.push(`${f}[${i}]: ${y} vs NA`); return; }
      if (typeof ei === "string") { if ((y as unknown) !== ei) bad.push(`${f}[${i}]: ${y} vs ${ei}`); return; }
      const t = f === "lower.tau2" || f === "upper.tau2" ? 2.5e-4 : tol * Math.max(1, Math.abs(ei));
      if (y === null || !(Math.abs(y - ei) <= t)) bad.push(`${f}[${i}]: ${y} vs ${ei}`);
    });
  }
  return bad;
}
const set = (v: readonly number[], at: readonly number[], value: number): number[] => v.map((x, i) => (at.includes(i) ? value : x));

describe("metacont with an sd of 0: no weight, as meta (experiments/check134-meta-log.md, 1)", () => {
  it("every output of the fit, MD, SMD and ROM, tau2 REML and DL, classic and HK, one group or both", () => {
    const bad: string[] = [];
    for (const [key, r] of Object.entries(fx.sd0 as Record<string, Record<string, unknown>>)) {
      const [sm, a, b] = key.split(" ") as ["MD" | "SMD" | "ROM", string, string | undefined];
      let x1 = set(s1, [0], 0), x2 = s2, mm1 = m1;
      const options: Parameters<typeof metacont>[6] = { sm };
      if (a === "sd2") { x1 = s1; x2 = set(s2, [2], 0); }
      else if (a === "both") { x1 = set(s1, [4], 0); x2 = set(s2, [4], 0); }
      else if (a === "negative") mm1 = set(m1, [1], -6);
      else if (a === "one") x1 = [0, 0, 0, 0, 1.3];
      else Object.assign(options, { methodTau: a, methodRandomCi: b });
      const m = metacont(n1, mm1, x1, n2, m2, x2, options);
      // (also the seTE of ROM's study with a negative ratio and the prediction interval of one study, NA in R: from
      // 1.34.0 NaN here, experiments/check134-meta2-log.md, d and e)
      bad.push(...diffs(m as unknown as Record<string, unknown>, r, 1e-8).map((d) => `${key} ${d}`));
      expect(m.warnings, key).toEqual(r.warnings);
    }
    expect(bad).toEqual([]);
  });
  it("the note is passed to the handler under metacont, after NaNs produced", () => {
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    metacont(n1, set(m1, [1], -6), set(s1, [0], 0), n2, m2, s2, { sm: "ROM" });
    expect(handler.mock.calls).toEqual([["NaNs produced", "metacont"], [NOTE, "metacont"]]);
  });
  it("every study with an sd of 0 is an error (R: k = 0 and NA everywhere), as metamean", () => {
    expect(() => metacont(n1, m1, [0, 0, 0, 0, 0], n2, m2, s2)).toThrow(/no study/);
    expect(() => metamean(n1, m1, [0, 0, 0, 0, 0])).toThrow(/no study/);
  });
});

describe("subgroups with a study without weight (kept as R's empty subgroup)", () => {
  const cont = (g: string[]) => {
    const x1 = set(s1, [0], 0); const pick = (v: number[], rows: number[]) => rows.map((i) => v[i]!);
    const m = metacont(n1, m1, x1, n2, m2, s2, { methodTau: "DL" });
    return metaSubgroup(m, g, (rows) => metacont(pick(n1, rows), pick(m1, rows), pick(x1, rows), pick(n2, rows), pick(m2, rows), pick(s2, rows), { methodTau: "DL" }), { methodTau: "DL" });
  };
  it("metacont: the study with others, and alone in its subgroup", () => {
    for (const [key, g] of [["with_others", ["a", "a", "b", "b", "b"]], ["alone", ["x", "y", "y", "z", "z"]]] as const) {
      const r = fx.subgroup[key]; const s = cont([...g]);
      expect(s.levels, key).toEqual(r["subgroup.levels"]);
      expect(diffs(s as unknown as Record<string, unknown>, r, 1e-9, ["subgroup.levels"]), key).toEqual([]);
      expect(s.warnings).toEqual([NOTE]);
    }
  });
  it("metabin: a subgroup whose only study is double-zero", () => {
    const r = fx.subgroup.bin; const g = ["a", "b", "c", "c", "a"]; const pick = (v: number[], rows: number[]) => rows.map((i) => v[i]!);
    const m = metabin(e1, en1, e2, en2, { methodTau: "DL" });
    const s = metaSubgroup(m, g, (rows) => metabin(pick(e1, rows), pick(en1, rows), pick(e2, rows), pick(en2, rows), { methodTau: "DL" }), { methodTau: "DL" });
    expect(s.levels).toEqual(r["subgroup.levels"]);
    expect(diffs(s as unknown as Record<string, unknown>, r, 1e-9, ["subgroup.levels"])).toEqual([]);
  });
});

describe("metacum and metainf: one row per study, as meta", () => {
  const fits: Record<string, () => MetaResult> = {
    first: () => metacont(n1, m1, set(s1, [0], 0), n2, m2, s2, { methodTau: "DL" }),
    mid: () => metacont(n1, m1, set(s1, [2], 0), n2, m2, s2, { methodTau: "DL" }),
    last: () => metacont(n1, m1, set(s1, [4], 0), n2, m2, s2, { methodTau: "DL" }),
    two: () => metacont(n1, m1, set(s1, [1, 3], 0), n2, m2, s2, { methodTau: "DL" }),
    // (inverse variance; MH and Peto in the next describe)
    bin: () => metabin(e1, en1, e2, en2, { methodTau: "DL", method: "Inverse" }),
  };
  it("a study without weight first, in the middle, last, two of them, and metabin's double zero", () => {
    const bad: string[] = [];
    for (const [key, make] of Object.entries(fits)) {
      const m = make(); const r = fx.sequence[key];
      const got = { metacum: metacum(m), metacum_random: metacum(m, { pooled: "random" }), metainf: metainf(m), metainf_random: metainf(m, { pooled: "random" }) };
      for (const [f, v] of Object.entries(got)) {
        bad.push(...diffs(v as unknown as Record<string, unknown>, r[f], 1e-9).map((d) => `${key} ${f} ${d}`));
        expect(v.warnings).toEqual(m.warnings);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("metacum and metainf pool each step with the fit's method (experiments/check134-meta2-log.md, a)", () => {
  const A = { e1: [12, 8, 20, 5, 30, 9], n1: [100, 80, 150, 60, 200, 90], e2: [18, 10, 28, 9, 41, 8], n2: [100, 85, 150, 55, 210, 95] };
  const B = { e1, n1: en1, e2, n2: en2 };
  const check = (key: string, m: MetaResult, r: Record<string, Record<string, unknown>>, options: Parameters<typeof metacum>[1] = {}): string[] => {
    const got: Record<string, () => ReturnType<typeof metacum>> = {
      metacum: () => metacum(m, options), metacum_random: () => metacum(m, { ...options, pooled: "random" }),
      metainf: () => metainf(m, options), metainf_random: () => metainf(m, { ...options, pooled: "random" }),
    };
    return Object.keys(r).flatMap((f) => diffs(got[f]!() as unknown as Record<string, unknown>, r[f]!, 1e-8).map((d) => `${key} ${f} ${d}`));
  };
  it("metabin by MH (OR, RR, RD) and Peto, REML and DL, with and without a double-zero study; metainc by MH", () => {
    const bad: string[] = [];
    for (const [dn, D] of [["A", A], ["B", B]] as const) {
      for (const [method, sm] of [["MH", "OR"], ["MH", "RR"], ["MH", "RD"], ["Peto", "OR"]] as const) for (const methodTau of ["REML", "DL"] as const) {
        const key = `${dn} ${method} ${sm} ${methodTau}`;
        bad.push(...check(key, metabin(D.e1, D.n1, D.e2, D.n2, { method, sm, methodTau }), fx.mh[key]));
      }
    }
    bad.push(...check("inc", metainc([10, 4, 15, 7, 22], [1000, 500, 1200, 900, 2000], [14, 9, 13, 12, 30], [1100, 480, 1000, 950, 2100], { method: "MH", methodTau: "DL" }), fx.mh["inc MH IRR DL"]));
    bad.push(...check("override", metabin(A.e1, A.n1, A.e2, A.n2, { method: "MH", sm: "OR" }), fx.mh["A MH OR REML, metacum DL"], { methodTau: "DL" }));
    expect(bad).toEqual([]);
  });
  it("the steps differ from inverse-variance pooling of the study values (the fix), and the refits warn nothing", () => {
    const m = metabin(B.e1, B.n1, B.e2, B.n2, { methodTau: "DL" });
    const iv = metabin(B.e1, B.n1, B.e2, B.n2, { methodTau: "DL", method: "Inverse" });
    expect(Math.abs(metacum(m).TE[4]! - m["TE.common"])).toBeLessThan(1e-12);
    expect(Math.abs(metacum(m).TE[4]! - metacum(iv).TE[4]!)).toBeGreaterThan(1e-3);
    const peto = metabin([5, 0, 3], [50, 40, 30], [8, 2, 1], [50, 40, 30], { method: "Peto", sm: "OR", allstudies: true });
    expect(peto.warnings).toHaveLength(1);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    expect(metacum(peto).warnings).toEqual(peto.warnings);
    expect(handler.mock.calls).toEqual([]);
  });
});

describe("studies without weight and one study (experiments/check134-meta2-log.md, b-e)", () => {
  const te = [0.3, 0.5, 0.1, 0.4, 0.25];
  const nm = [20, 30, 25, 12, 40], mm = [5, 6, 5.5, 7, 6.2], sm0 = [1, 0, 1.2, 0.8, 1.3];
  const fits: Record<string, () => MetaResult> = {
    metagen_se0: () => metagen(te, [0.1, 0, 0.15, 0.12, 0.3]),
    metagen_se0_two: () => metagen(te, [0, 0.2, 0.15, 0, 0.3]),
    metagen_se0_hk: () => metagen(te, [0.1, 0, 0.15, 0.12, 0.3], { methodTau: "DL", methodRandomCi: "HK" }),
    metamean_sd0: () => metamean(nm, mm, sm0),
    metamean_sd0_mln: () => metamean(nm, mm, sm0, { sm: "MLN" }),
    rom_negative2: () => metacont(n1, m1, s1, n2, set(m2, [3], -6), s2, { sm: "ROM" }),
    rom_both_negative: () => metacont(n1, set(m1, [1], -6), s1, n2, set(m2, [1], -5), s2, { sm: "ROM" }),
    one: () => metagen([0.3], [0.1]),
    one_hk: () => metagen([0.3], [0.1], { methodRandomCi: "HK" }),
    one_se0: () => metagen([0.3, 0.5], [0.1, 0]),
    one_bin: () => metabin([5, 0, 0], [50, 40, 30], [8, 0, 0], [50, 40, 30]),
    one_bin_dl: () => metabin([5, 0, 0], [50, 40, 30], [8, 0, 0], [50, 40, 30], { methodTau: "DL" }),
  };
  it("every output against R: seTE NaN (R's NA) and weight 0 for the study, the prediction interval NaN with one study", () => {
    const bad: string[] = [];
    for (const [key, make] of Object.entries(fits)) {
      const m = make(); const r = fx.na[key];
      bad.push(...diffs(m as unknown as Record<string, unknown>, r, 1e-8).map((d) => `${key} ${d}`));
      expect(m.warnings, key).toEqual(r.warnings);
    }
    expect(bad).toEqual([]);
    const one = fits.one!();
    expect([one["seTE.predict"], one["df.predict"], one["lower.predict"], one["upper.predict"]].every(Number.isNaN)).toBe(true);
  });
  it("metagen: the warning goes to the handler under metagen; every seTE 0 is an error (R: k = 0), as metacont", () => {
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    metagen(te, [0.1, 0, 0.15, 0.12, 0.3]);
    expect(handler.mock.calls).toEqual([["Zero values in seTE replaced by NAs.", "metagen"]]);
    expect(() => metagen([0.3, 0.5], [0, 0])).toThrow(/no study/);
    expect(() => metagen([0.3, 0.5], [0.1, -0.1])).toThrow(/finite and non-negative/);
  });
});

describe("trimfill, metabias and metareg on fits with studies without weight", () => {
  const at = (j: number[]) => metacont(n1, m1, set(s1, j, 0), n2, m2, s2, { methodTau: "DL" });
  it("trimfill: R's values and its note on the dropped studies", () => {
    for (const [key, m] of [["trimfill", at([0])], ["trimfill_two", at([1, 3])], ["trimfill_bin", metabin(e1, en1, e2, en2, { methodTau: "DL" })]] as const) {
      const r = fx.others[key]; const t = trimfill(m);
      expect(t.k0, key).toBe(r.k0);
      expect(diffs({ TE: t.TE, seTE: t.seTE, "TE.common": t.meta["TE.common"] }, { TE: r.TE, seTE: r.seTE, "TE.common": r["TE.common"] }, 1e-9), key).toEqual([]);
      expect(t.warnings, key).toEqual([...m.warnings, ...r.warnings]);
    }
  });
  it("trimfill: fewer than three studies with weight are an error (R: the warning and NULL)", () => {
    for (const key of ["trimfill_k2", "trimfill_k1", "trimfill_sd0_k2"]) expect(fx.others[key].null).toBe(true);
    expect(fx.others.trimfill_k2.warnings).toEqual(["Minimal number of three studies for trim-and-fill method"]);
    const msg = /trimfill: minimal number of three studies for trim-and-fill method/;
    expect(() => trimfill(metagen([0.3, 0.5], [0.1, 0.2]))).toThrow(msg);
    expect(() => trimfill(metagen([0.3], [0.1]))).toThrow(msg);
    expect(() => trimfill(metacont(n1.slice(0, 3), m1.slice(0, 3), [0, 1.5, 1.2], n2.slice(0, 3), m2.slice(0, 3), s2.slice(0, 3)))).toThrow(msg);
    expect(() => trimfill(metabin([5, 0, 3], [50, 40, 30], [8, 0, 1], [50, 40, 30]))).toThrow(msg);
    expect(() => trimfill(metagen([0.3, 0.5, 0.1], [0.1, 0.2, 0.15]))).not.toThrow();
  });
  it("metabias and metareg: R's values and notes", () => {
    for (const [key, m] of [["metabias", at([2])], ["metabias_two", at([1, 3])]] as const) {
      const r = fx.others[key]; const b = metabias(m);
      expect(diffs({ statistic: b.statistic, df: b.df }, r, 1e-9), key).toEqual([]);
      expect(b.warnings, key).toEqual([...m.warnings, ...r.warnings]);
    }
    for (const [key, m] of [["metareg", at([2])], ["metareg_two", at([1, 3])]] as const) {
      const r = fx.others[key]; const f = metareg(m, [[1], [2], [3], [4], [5]]);
      expect(diffs({ beta: (f.beta.rows as number[][]).map((x) => x[0]!), tau2: f.tau2 }, r, 1e-8), key).toEqual([]);
      expect(f.warnings, key).toEqual(r.warnings);
    }
    expect(metareg(metagen([0.3, 0.5, 0.1, 0.2], [0.1, 0.2, 0.15, 0.1]), [[1], [2], [3], [4]]).warnings).toEqual([]);
  });
  it("the notes go to the handler under the function called, not those of the fit given", () => {
    const m = at([0]);
    const handler = vi.fn<WarningHandler>();
    setWarningHandler(handler);
    trimfill(m); metabias(m); metareg(m, [[1], [2], [3], [4], [5]]); metacum(m); metainf(m);
    expect(handler.mock.calls).toEqual([["1 observation(s) dropped due to missing values", "trimfill"],
      ["1 observation(s) dropped due to missing values", "metabias"], ["1 study with NAs omitted from model fitting.", "metareg"]]);
  });
});

describe("ROM and MLN with a mean of 0: left out (R counts the study in k; experiments/check134-meta-log.md, 2)", () => {
  it("the values of R's fit without the study; R's own fit agrees on Q, its df and tau2 but not on k, the prediction interval and HK", () => {
    const bad: string[] = [];
    for (const tm of ["REML", "DL"] as const) for (const ci of ["classic", "HK"] as const) {
      const options = { methodTau: tm, methodRandomCi: ci };
      for (const [sm, m] of [["ROM", metacont(n1, set(m1, [0], 0), s1, n2, m2, s2, { ...options, sm: "ROM" })], ["MLN", metamean(n1, set(m1, [0], 0), s1, { ...options, sm: "MLN" })]] as const) {
        const without = fx.zero[`${sm} without ${tm} ${ci}`]; const withStudy = fx.zero[`${sm} ${tm} ${ci}`];
        bad.push(...diffs(m as unknown as Record<string, unknown>, without, 1e-8, ["TE", "seTE", "w.common", "w.random"]).map((d) => `${sm} ${tm} ${ci} ${d}`));
        bad.push(...diffs(m as unknown as Record<string, unknown>, withStudy, 1e-8, ["TE", "seTE", "w.common", "w.random", "k", "df.predict", "lower.predict", "upper.predict", "seTE.random", "lower.random", "upper.random", "df.random"]).map((d) => `${sm} ${tm} ${ci} (R with the study) ${d}`));
        expect(m.k).toBe(withStudy.k - 1);
        expect(m["df.predict"]).toBe(withStudy["df.predict"] - 1);
        expect(m.TE[0]).toBe(-Infinity);
        expect(m.warnings).toEqual(withStudy.warnings);
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("metamean MLN with a negative mean", () => {
  it("gives that study's TE and seTE as NaN (R's NA), not a negative standard error", () => {
    const r = metamean([10, 12, 15], [2, -1, 3], [1, 1, 1], { sm: "MLN" });
    expect(Number.isNaN(r.TE[1]!)).toBe(true);
    expect(Number.isNaN(r.seTE[1]!)).toBe(true);
    expect(r.seTE.filter((s) => s < 0)).toEqual([]);
    expect(r.warnings).toContain("NaNs produced");
  });
});
