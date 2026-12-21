import { describe, expect, it } from "vitest";
import { cuminc } from "../src/entries/tests.js";
import { format, localeJa, toBlocks } from "../src/entries/format.js";
import { metaSubgroup } from "../src/meta/metaextra.js";
import { metagen } from "../src/meta/metagen.js";

describe("format 1.46.0 b2, stage 2", () => {
  const ftime=[1,2,3,4,5,6,7,8,9,10,11,12,13,14];
  const fstatus=[1,2,0,1,1,2,0,1,2,1,0,1,2,1];
  const grp=["A","B","A","B","A","B","A","B","A","B","A","B","A","B"];

  it("prints Gray tests and uses the union of curve time points", () => {
    const fit=cuminc(ftime,fstatus,{group:grp});
    const tables=toBlocks(fit).filter(b=>b.type==="table");
    const expectedTimes=Array.from(new Set(fit.curves.flatMap(c=>c.time.filter(t=>t>0)))).sort((a,b)=>a-b).map(String);
    expect(tables).toHaveLength(3);
    expect(tables[0]?.type==="table"?tables[0].rowNames:undefined).toEqual(["1","2"]);
    expect(tables[1]?.type==="table"?tables[1].columns:undefined).toEqual(expectedTimes);
    expect(tables[1]?.type==="table"?tables[1].rowNames:undefined).toEqual(fit.curves.map(c=>c.name));
    expect(format(fit)).toContain("Gray tests:");
    expect(format(fit,{locale:localeJa()})).toContain("Gray 検定:");
  });

  it("omits Gray tests for a single group", () => {
    const fit=cuminc(ftime,fstatus);
    const blocks=toBlocks(fit).filter(b=>b.type==="table");
    expect(format(fit)).not.toContain("Gray tests:");
    expect(blocks).toHaveLength(2);
  });

  it("prints common/random subgroup tables and within/between tests", () => {
    const TE=[-0.3,-0.1,-0.5,0.1,-0.4];
    const seTE=[0.2,0.15,0.25,0.3,0.18];
    const studlab=["Smith 2001","Jones 2003","Smith 2001","Lee 2005","Garcia 2007"];
    const m={...metagen(TE,seTE,{studlab}),sm:"OR"};
    const result=metaSubgroup(m,["x","x","y","y","y"],rows=>metagen(rows.map(i=>TE[i]!),rows.map(i=>seTE[i]!)));
    const tables=toBlocks(result).filter(b=>b.type==="table");
    expect(tables).toHaveLength(3);
    expect(tables[0]?.type==="table"?tables[0].rowNames:undefined).toEqual(["x","y"]);
    expect(tables[0]?.type==="table"?tables[0].columns.length:0).toBe(5);
    expect(tables[1]?.type==="table"?tables[1].columns.length:0).toBe(5);
    const en=format(result),ja=format(result,{locale:localeJa()});
    expect(en).toContain("Between groups (common effect)");
    expect(en).toContain("Within groups (common effect)");
    expect(en).toContain("Between groups (random effects)");
    expect(ja).toContain("群間 (共通効果)");
    expect(ja).toContain("群内 (共通効果)");
  });
});
