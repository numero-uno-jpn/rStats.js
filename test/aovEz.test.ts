// afex's aov_ez (anova table) with car's univariate tests, corrections and Mauchly tests against R (oracle/aovez.R)
import { describe, expect, it } from "vitest";
import { aovEz, type AovEzEffectSize, type AovEzOptions } from "../src/index.js";
import { Comparison, dataFrameOf, loadAnovaFixture, type FixtureTable, type KnownDifference } from "./helpers/anova.js";

/** Cells that differ from R by more than 1e-12 but are within 1e-12 of the exact reference */
/**
 * Mauchly p-values with the right third term of the expansion (experiments/fix1492/CG9/01-reference-3p.txt, 40 digits):
 * case, rows, value
 */
const HOUR = ["hour", "treatment:hour", "gender:hour", "treatment:gender:hour"];
const PHASE_HOUR = ["phase:hour", "treatment:phase:hour", "gender:phase:hour", "treatment:gender:phase:hour"];
const P_3P = new Map<string, string>([
  ...[10, 11, 12].flatMap((i) => ["W", "G:W"].map((r) => [`${i} ${r}`, "0.139420857204499027"] as const)),
  ...[19, 20].map((i) => [`${i} W`, "0.0321823810023361656"] as const),
  ...[21, 22].flatMap((i) => [
    ...HOUR.map((r) => [`${i} ${r}`, "0.00746292013199497614"] as const),
    ...PHASE_HOUR.map((r) => [`${i} ${r}`, "0.447690946616637301"] as const),
  ]),
]);
const KNOWN: KnownDifference[] = [...P_3P.keys()].map((key) => ({
  case: parseInt(key), table: "sphericity", row: key.slice(key.indexOf(" ") + 1), col: "p-value",
  reason: "R has 3 times the number of measurements in the third term of the expansion, where the dimension tested belongs; the reference is made with it (experiments/fix1492/CG9)",
}));
/** The reference table with those p-values */
const with3p = (index: number, t: FixtureTable | undefined): FixtureTable | undefined => t && {
  ...t, table: t.table.map((row, i) => [row[0]!, P_3P.get(`${index} ${t.rowNames?.[i]}`) ?? row[1]!]),
};

/** Errors compared on their first line only (R prints a table after it; see oracle/anova-behaviour.md) */
const FIRST_LINE = ["Rank deficient model matrix;", "Empty cells in within-subjects design"];
/** Warnings compared up to (excluding) this text */
const MISSING_IDS = "Missing values for ";
const BELOW = "\nBelow the first few rows";

const fixture = loadAnovaFixture("aovEz");

const strs = (v: unknown): string[] | undefined => (v === undefined ? undefined : ([] as string[]).concat(v as string | string[]));

describe("aovEz", () => {
  it(`matches R (${fixture.r_version})`, () => {
    const cmp = new Comparison(KNOWN);
    let errors = 0;
    let substituted = 0;
    fixture.cases.forEach((c, index) => {
      const a = c.args;
      const options: AovEzOptions = {
        id: a.id as string,
        dv: a.dv as string,
        ...(a.between === undefined ? {} : { between: strs(a.between)! }),
        ...(a.within === undefined ? {} : { within: strs(a.within)! }),
        ...(a.type === undefined ? {} : { type: Number(a.type) as 2 | 3 }),
        ...(a.correction === undefined ? {} : { correction: a.correction as "GG" | "HF" | "none" }),
        ...(a.es === undefined ? {} : { es: strs(a.es) as AovEzEffectSize[] }),
        ...(a.observed === undefined ? {} : { observed: strs(a.observed)! }),
      };
      // Deliberate difference: a within factor with one level is an error (afex returns an empty table)
      const data = a.data as Record<string, unknown[]>;
      const oneLevel = (strs(a.within) ?? []).find((w) => new Set(data[w]).size < 2);
      const e = oneLevel === undefined ? c.expected : { error: `Factor "${oneLevel}" consists of one level only. Remove factor from model?` };
      if (oneLevel !== undefined) substituted++;
      let r;
      try {
        r = aovEz(dataFrameOf(a.data, a.dataTypes), options);
      } catch (err) {
        const msg = (err as Error).message;
        const want = e.error as string | undefined;
        if (want === undefined) return cmp.fail(index, "(exception)", "result", msg);
        errors++;
        const firstLine = FIRST_LINE.some((p) => want.startsWith(p));
        if (firstLine ? msg.split("\n")[0] !== want.split("\n")[0] : msg !== want) cmp.fail(index, "error", want, msg);
        return;
      }
      if (e.error !== undefined) return cmp.fail(index, "(exception)", e.error, "no exception thrown");
      const ref = c.reference as Record<string, FixtureTable> | undefined;
      for (const t of ["anova", "univariate", "corrections", "sphericity"] as const) {
        const exp = e[t] as FixtureTable | undefined;
        const act = r[t];
        if (exp === undefined || act === undefined) {
          if (exp !== act) cmp.fail(index, t, exp === undefined ? "absent" : "present", act === undefined ? "absent" : "present");
          continue;
        }
        cmp.table(index, t, exp, act, t === "sphericity" ? with3p(index, ref?.[t]) : ref?.[t], false);
      }
      const cut = (w: string): string => (w.startsWith(MISSING_IDS) && w.includes(BELOW) ? w.slice(0, w.indexOf(BELOW)) : w);
      cmp.strings(index, "warnings", (e.warnings as string[]).map(cut), r.warnings.map(cut));
    });
    console.log(cmp.summary("aovEz", fixture.cases.length, errors));
    console.log(`  ${substituted} known difference(s): a within factor with one level is an error (afex returns an empty table)`);
    expect(cmp.failures, cmp.failures.slice(0, 30).join("\n")).toEqual([]);
    expect(cmp.unused(), "known differences that are not needed").toEqual([]);
  });
});

// 1.47.0 (W1 numerics, experiments/w147/w1num/03-aovez-names): factor columns whose names are not syntactic. afex
// accepts any name and backquotes it in the row names; a between factor named __proto__ was lost (a plain object's
// prototype) and the others were errors of the formula ("invalid formula: unexpected '_'").
describe("aovEz with factor names that are not syntactic", () => {
  const id: string[] = [], g: string[] = [], t: string[] = [], y: number[] = [];
  const ys = [5.1, 6.2, 4.8, 7.0, 6.1, 7.4, 5.5, 6.0, 6.9, 7.7, 8.1, 9.0, 4.2, 5.0, 5.9, 6.6, 7.1, 8.3, 5.8, 6.4, 7.2, 6.3, 7.9, 8.8];
  for (let s = 0; s < 8; s++) for (const tt of ["t1", "t2", "t3"]) { id.push("s" + s); g.push(s < 4 ? "a" : "b"); t.push(tt); y.push(ys[id.length - 1]!); }
  const ref = aovEz({ id, g, t, y }, { id: "id", dv: "y", between: "g", within: "t" });
  const refB = aovEz({ id, g, y }, { id: "id", dv: "y", between: "g" });
  it("gives afex's table with the names in backquotes (__proto__, a space, _, a digit, -)", () => {
    // R: F 0.0009 (p 0.977537), 11.3701 (0.002903), 2.2544 (0.156261)
    expect(ref.anova.table.map((r) => r[3])).toEqual([expect.closeTo(0.0008614363653766, 12), expect.closeTo(11.370059288537552, 10), expect.closeTo(2.254446640316206, 10)]);
    for (const nm of ["__proto__", "my grp", "_g", "1g", "g-h"]) {
      const d = Object.fromEntries([["id", id], [nm, g], ["t", t], ["y", y]]);
      const a = aovEz(d, { id: "id", dv: "y", between: nm, within: "t", observed: nm });
      expect(a.anova.rowNames).toEqual([`\`${nm}\``, "t", `\`${nm}\`:t`]);
      expect(a.anova.table.map((r) => r.slice(0, 4))).toEqual(ref.anova.table.map((r) => r.slice(0, 4)));
      const b = aovEz(Object.fromEntries([["id", id], [nm, g], ["y", y]]), { id: "id", dv: "y", between: nm });
      expect(b.anova.rowNames).toEqual([`\`${nm}\``]);
      expect(b.anova.table).toEqual(refB.anova.table);
    }
  });
  it("takes a within factor with such a name", () => {
    const a = aovEz(Object.fromEntries([["id", id], ["g", g], ["time point", t], ["y", y]]), { id: "id", dv: "y", between: "g", within: "time point" });
    expect(a.anova.rowNames).toEqual(["g", "`time point`", "g:`time point`"]);
    expect(a.anova.table).toEqual(ref.anova.table);
    expect(a.within).toEqual(["time point"]);
  });
});
