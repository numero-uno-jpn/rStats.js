// rStats.js against NIST's certified values (Statistical Reference Datasets, test/helpers/nist.ts): the log relative
// error (LRE, correct significant digits) of every certified value of the 58 datasets. Each dataset must reach its
// floor (the LRE seen when the test was written, rounded down: a fall is a regression). NIST_LRE=<file> writes the
// LREs as JSON for the page on reliability (scripts/reliability.mjs).
import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mean, sd } from "../src/entries/descriptive.js";
import { nls, nlsSummary } from "../src/entries/regression.js";
import { anova, lm } from "../src/entries/tests.js";
import { acf } from "../src/entries/timeseries.js";
import { lre, NIST, readNist, type NistDataset, type NistGroup } from "./helpers/nist.js";

interface Row { group: NistGroup; name: string; values: Record<string, number>; min: number; note?: string }

/** The estimates of rStats.js for the certified values of a dataset (by the same keys) */
function estimates(d: NistDataset, start?: Record<string, number>): Record<string, number> {
  const y = d.columns[d.names[0]!]!;
  if (d.group === "univ") return { ybar: mean(y), s: sd(y), r1: acf(y, { lagMax: 1 }).acf[1]! };
  if (d.group === "anova") {
    const data = { [d.names[0]!]: d.columns[d.names[0]!]!.map(String), [d.names[1]!]: d.columns[d.names[1]!]! };
    const fit = lm(d.formula!, data);
    const t = anova(fit).table;
    return {
      df_between: t[0]![0]!, ss_between: t[0]![1]!, ms_between: t[0]![2]!, f: t[0]![3]!,
      df_within: t[1]![0]!, ss_within: t[1]![1]!, ms_within: t[1]![2]!, r2: fit.rSquared, rsd: fit.sigma,
    };
  }
  if (d.group === "lls") {
    const fit = lm(d.formula!, d.columns);
    const out: Record<string, number> = { rsd: fit.sigma, r2: fit.rSquared };
    // NIST numbers the coefficients from B0 (B1 when there is no intercept)
    const first = d.formula!.includes("~ 0 +") ? 1 : 0;
    fit.coefTable.estimate.forEach((v, j) => (out[`B${j + first}`] = v));
    fit.coefTable.stdError.forEach((v, j) => (out[`sd_B${j + first}`] = v));
    return out;
  }
  const fit = nls(d.formula!, d.columns, { ...(start === undefined ? {} : { start }), control: { maxiter: 1000 } });
  const sm = nlsSummary(fit);
  const out: Record<string, number> = { rss: sm.deviance, rsd: sm.sigma };
  sm.coefficients.rows.forEach((k, j) => {
    out[k] = sm.coefficients.values[j]![0]!;
    out[`sd_${k}`] = sm.coefficients.values[j]![1]!;
  });
  return out;
}

function lres(d: NistDataset, est: Record<string, number>): Record<string, number> {
  return Object.fromEntries(Object.keys(d.certified).map((k) => [k, Math.round(10 * lre(est[k], d.certified[k]!, d.digits[k]!)) / 10]));
}

const rows: Row[] = [];
const floors = (JSON.parse(readFileSync(new URL("./fixtures/nist/floors.json", import.meta.url), "utf8")) as { floors: Record<string, number> }).floors;
for (const [group, { names }] of Object.entries(NIST) as Array<[NistGroup, { names: string[] }]>) {
  describe(`NIST StRD ${group}`, () => {
    for (const name of names) {
      const d = readNist(group, name);
      const starts: Array<[string, Record<string, number> | undefined]> = group === "nls" ? [["start1", d.start1], ["start2", d.start2]] : [["", undefined]];
      for (const [tag, start] of starts) {
        it(`${name}${tag ? ` (${tag})` : ""}`, () => {
          let values: Record<string, number>;
          let note: string | undefined;
          try {
            values = lres(d, estimates(d, start));
          } catch (e) {
            values = Object.fromEntries(Object.keys(d.certified).map((k) => [k, 0]));
            note = (e as Error).message.slice(0, 160);
          }
          const min = Math.min(...Object.values(values));
          rows.push({ group, name: `${name}${tag ? ` ${tag}` : ""}`, values, min, ...(note ? { note } : {}) });
          expect(min, note ?? "").toBeGreaterThanOrEqual(floors[`${group}/${name}${tag ? ` ${tag}` : ""}`]!);
        });
      }
    }
  });
}

describe("NIST StRD summary", () => {
  it("writes the LREs when asked", () => {
    if (process.env.NIST_LRE) writeFileSync(process.env.NIST_LRE, `${JSON.stringify(rows, null, 1)}\n`);
    expect(rows.length).toBe(9 + 11 + 11 + 27 * 2);
  });
});
