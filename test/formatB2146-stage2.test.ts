import { describe, expect, it } from "vitest";
import { format, localeJa, toBlocks } from "../src/entries/format.js";
import { cuminc } from "../src/models/competingRisks.js";
import { metagen } from "../src/meta/metagen.js";
import { metaSubgroup } from "../src/meta/metaextra.js";

describe("format 1.46.0 b2, stage 2", () => {
  it("prints Gray tests and separate cumulative-incidence estimate and variance tables", () => {
    const fit = cuminc(
      [1,2,3,4,5,6,2,3,4,5,6,7],
      [1,0,2,1,0,1,0,1,2,0,1,0],
      { group: ["A","A","A","A","A","A","B","B","B","B","B","B"] },
    );
    const en = format(fit), ja = format(fit, { locale: localeJa() });
    expect(en).toContain("Gray tests:");
    expect(en).toContain("Estimates:");
    expect(en).toContain("Variances:");
    expect(ja).toContain("Gray 検定:");
    expect(ja).toContain("推定値:");
    expect(ja).toContain("分散:");
    const tables = toBlocks(fit).filter((b) => b.type === "table");
    expect(tables).toHaveLength(3);
    expect(tables[0]?.type === "table" ? tables[0].rowNames : undefined).toEqual(["1","2"]);
    expect(tables[1]?.type === "table" ? tables[1].rowNames : undefined).toEqual(["A 1","B 1","A 2","B 2"]);
    const timeColumns = [...new Set(fit.curves.flatMap((c) => c.time.filter((t) => t !== 0)))].sort((a,b)=>a-b).map(String);
    expect(tables[1]?.type === "table" ? tables[1].columns : undefined).toEqual(timeColumns);
  });

  it("omits Gray tests for a single group", () => {
    const fit = cuminc([1,2,3,4,5,6],[1,0,2,1,0,2]);
    const blocks = toBlocks(fit).filter((b) => b.type === "table");
    expect(format(fit)).not.toContain("Gray tests:");
    expect(blocks).toHaveLength(2);
  });

  it("prints meta subgroup summaries as labelled common/random tables and tests", () => {
    const te = [-0.3,-0.2,-0.1,0.1,0.2], se = [0.1,0.12,0.11,0.1,0.13];
    const overall = metagen(te, se);
    const result = metaSubgroup(overall, ["x","x","y","y","y"], (rows) =>
      metagen(rows.map(i => te[i]!), rows.map(i => se[i]!)));
    const en = format(result), ja = format(result, { locale: localeJa() });
    expect(en).toContain("Subgroups (common effect):");
    expect(en).toContain("Subgroups (random effects):");
    expect(en).toContain("Test for subgroup differences:");
    expect(ja).toContain("サブグループ (共通効果):");
    expect(ja).toContain("サブグループ間の差の検定:");
    expect(en).toContain("Between groups (common effect)");
    expect(en).toContain("Within groups (common effect)");
    expect(en).toContain("Between groups (random effects)");
    const tables = toBlocks(result).filter((b) => b.type === "table");
    expect(tables).toHaveLength(3);
    expect(tables[0]?.type === "table" ? tables[0].rowNames : undefined).toEqual(["x","y"]);
    expect(tables[0]?.type === "table" ? tables[0].columns.length : 0).toBe(5);
    expect(tables[1]?.type === "table" ? tables[1].columns.length : 0).toBe(5);
  });
});
