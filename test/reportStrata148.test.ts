// 1.48.0 (A0, RB2 of 1.47.0's review): report on the summary of a fit with Error() strata. Each stratum's F tests,
// the terms named with their stratum, and the effect sizes matched by the stratum (etaSquared's groups), so that a
// term in two strata gets its own in each.
import { describe, expect, it } from "vitest";
import { localeJa, report } from "../src/entries/format.js";
import { aov, aovSummary, etaSquared, type AovStrataSummary } from "../src/index.js";

// a split plot: group between subjects, time within (3 subjects per group, 3 times)
const long = (() => {
  const y = [5.1, 6.0, 7.2, 4.8, 5.9, 6.6, 5.5, 6.3, 7.9, 6.2, 6.1, 6.4, 5.9, 6.5, 6.0, 6.8, 6.2, 6.9];
  const id: string[] = [], group: string[] = [], time: string[] = [];
  for (let s = 0; s < 6; s++) for (let t = 0; t < 3; t++) { id.push(`s${s}`); group.push(s < 3 ? "a" : "b"); time.push(`t${t}`); }
  return { y, id, group, time };
})();

describe("report on Error() strata", () => {
  const fit = aov("y ~ group * time + Error(id/time)", long);
  const summary = aovSummary(fit) as AovStrataSummary;

  it("reports every F test of every stratum, the stratum named", () => {
    const text = report(summary);
    const id = summary.strata.find((s) => s.stratum === "Error: id")!;
    const within = summary.strata.find((s) => s.stratum === "Error: id:time")!;
    const f = (s: typeof id, term: string) => s.table[s.rowNames.indexOf(term)]![s.colNames.indexOf("F value")]!;
    expect(text).toContain(`For group in the id stratum, F(1, 4) = ${f(id, "group").toFixed(2)}`);
    expect(text).toContain(`For time in the id:time stratum, F(2, 8) = ${f(within, "time").toFixed(2)}`);
    expect(text).toContain(`For group:time in the id:time stratum, F(2, 8) = ${f(within, "group:time").toFixed(2)}`);
    expect(text.match(/For /g)).toHaveLength(3);
  });

  it("matches the effect sizes within each stratum", () => {
    const eta = etaSquared(fit);
    expect(eta.groups).toEqual(["id", "id:time", "id:time"]);
    const text = report(summary, { effectSize: eta });
    const col = eta.colNames.indexOf("Eta2_partial");
    for (const [j, term] of eta.rowNames.entries()) {
      const value = eta.table[j]![col]!.toFixed(2).replace(/^0/, "");
      expect(text).toMatch(new RegExp(`For ${term} in the ${eta.groups![j]} stratum, F\\([^)]*\\) = [^,]*, p [=<] [^,]*, η²p = ${value.replace(".", "\\.")}`));
    }
  });

  it("names the stratum in the other languages too", () => {
    expect(report(summary, { locale: localeJa() })).toContain("id の層の group では");
  });

  it("stops on a summary whose strata have no F tests", () => {
    const none = { strata: [{ stratum: "Error: id", colNames: ["Df", "Sum Sq", "Mean Sq"], rowNames: ["group"], table: [[1, 2, 2]] }], warnings: [] };
    expect(() => report(none)).toThrow("The result shape is not supported by report().");
  });
});
