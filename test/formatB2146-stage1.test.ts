import { describe, expect, it } from "vitest";
import { glm, glmSummary } from "../src/index.js";
import { format, localeJa, resolveText, toBlocks } from "../src/entries/format.js";
import { ca, caSummary, cmdscale, dist, isoMDS, kmeans, manova, manovaSummary, sammon } from "../src/entries/multivariate.js";
import { ets, forecast, forecastArima } from "../src/entries/timeseries.js";

describe("format 1.46.0 b2, stage 1", () => {
  it("formats the reference binomial glm summary with coefficient names", () => {
    const d = {
      y: [0,0,1,0,1,1,0,1,1,1],
      x: [1.2,0.8,2.5,3.1,1.0,2.2,2.9,3.5,1.5,2.0],
      g: ["a","b","a","b","a","b","a","b","a","b"],
    };
    const s = glmSummary(glm("y ~ x + g",d,{family:"binomial"}));
    const blocks=toBlocks(s).filter(b=>b.type==="table");
    expect(blocks[0]?.type==="table"?blocks[0].rowNames:undefined).toEqual(["(Intercept)","x","gb"]);
    const en=format(s), ja=format(s,{locale:localeJa()});
    expect(en).toContain("(Intercept)");
    expect(en).toContain("gb");
    expect(ja).toContain("(Intercept)");
    expect(ja).toContain("gb");
    expect(en).not.toContain("covUnscaled");
    expect(s).toHaveProperty("covUnscaled");
    expect(s).toHaveProperty("covScaled");
    const emptySummary={coefNames:[],estimate:[],stdError:[],statistic:[],pValue:[]};
    expect(toBlocks(emptySummary).some(b=>b.type==="table")).toBe(true);
  });

  it("combines ARIMA and ETS forecasts, and retains a supplied time index", () => {
    const y=[112,118,132,129,121,135,148,148,136,119,104,118,115,126,141,135,125,149,170,170,158,133,114,140];
    const ar=forecast(forecastArima(y,{order:[1,0,0]}),{h:4});
    const es=forecast(ets(y,{model:"ANN"}),{h:4});
    expect(Number.isFinite(ar.mean[0])).toBe(true);
    expect(Number.isFinite(es.mean[0])).toBe(true);
    const arBlocks=toBlocks(ar).filter(b=>b.type==="table");
    expect(arBlocks[0]?.type==="table"?arBlocks[0].columns:undefined).toEqual([
      {msg:"forecastPoint"},
      {msg:"forecastLower",params:{level:"80"}},{msg:"forecastUpper",params:{level:"80"}},
      {msg:"forecastLower",params:{level:"95"}},{msg:"forecastUpper",params:{level:"95"}},
    ]);
    expect(arBlocks[0]?.type==="table"?arBlocks[0].rowNames:undefined).toEqual(["1","2","3","4"]);
    const indexed={...ar,index:[25,26,27,28]};
    const indexedTable=toBlocks(indexed).find(b=>b.type==="table");
    expect(indexedTable?.type==="table"?indexedTable.rowNames:undefined).toEqual(["25","26","27","28"]);
    const stringTime={...ar,time:["Q1","Q2","Q3","Q4"]};
    const stringTable=toBlocks(stringTime).find(b=>b.type==="table");
    expect(stringTable?.type==="table"?stringTable.rowNames:undefined).toEqual(["Q1","Q2","Q3","Q4"]);
    const one=forecast(forecastArima(y,{order:[1,0,0]}),{h:3,level:[90]});
    const oneTable=toBlocks(one).find(b=>b.type==="table");
    expect(oneTable?.type==="table"?oneTable.columns.map((column)=>resolveText(column)):undefined).toEqual(["Point Forecast","Lo 90","Hi 90"]);
    expect(format(one)).toContain("Point Forecast");
    expect(format(ar,{locale:localeJa()})).toContain("予測値");
  });

  it("formats the named-table result families using the reference inputs", () => {
    const dm={
      y1:[2.1,2.5,3.0,3.3,4.1,4.4,5.0,5.2,2.8,3.9,4.6,3.1],
      y2:[1.0,1.4,1.1,2.0,2.2,2.6,2.5,3.1,1.7,2.3,2.9,1.2],
      g:["a","a","a","a","b","b","b","b","c","c","c","c"],
    };
    const mv=manova("cbind(y1, y2) ~ g",dm);
    const mvSummary=manovaSummary(mv);
    const tab={rows:["r1","r2","r3","r4"],cols:["c1","c2","c3"],values:[[10,8,9],[5,6,5],[3,2,4],[4,7,6]]};
    const caResult=ca(tab);
    const caS=caSummary(caResult);
    const xk=[[1.0,2.0],[1.2,1.8],[0.8,2.2],[5.0,6.0],[5.3,6.1],[4.9,5.8],[9.0,1.0],[9.2,1.3],[8.8,0.9]];
    const km=kmeans(xk,[xk[0]!,xk[3]!,xk[6]!]);
    const dmat=dist([[0,0],[1,2],[3,1],[4,3],[6,2]]);
    const cmd=cmdscale(dmat,{k:2});
    const iso=isoMDS(dmat);
    const sam=sammon(dmat);
    const namedResults: [string, unknown][] = [
      ["manovaSummary", mvSummary], ["ca", caResult], ["caSummary", caS],
      ["kmeans", km], ["cmdscale", cmd], ["isoMDS", iso], ["sammon", sam],
    ];
    for (const [name, result] of namedResults) {
      expect(toBlocks(result).some(b => b.type === "table"), name).toBe(true);
      expect(format(result).length, name + " English").toBeGreaterThan(0);
      expect(format(result, { locale: localeJa() }).length, name + " Japanese").toBeGreaterThan(0);
    }
    expect(format(mvSummary)).toContain("Pillai");
    expect(toBlocks(caS).some(b=>b.type==="table" && b.rowNames?.includes("r1"))).toBe(true);
  });

  it("recognizes the shared rows/cols/values named-matrix shape", () => {
    const matrix={rows:["r1","r2"],cols:["c1","c2"],values:[[1,2],[3,4]]};
    const blocks=toBlocks(matrix);
    const table=blocks.find(b=>b.type==="table");
    expect(table?.type==="table"?table.rowNames:undefined).toEqual(["r1","r2"]);
    expect(table?.type==="table"?table.columns:undefined).toEqual(["c1","c2"]);
    expect(table?.type==="table"?table.cells:undefined).toEqual([["1","2"],["3","4"]]);
    const legacy=toBlocks({rows:["old"],columns:["value"],values:[[5]]}).find(b=>b.type==="table");
    expect(legacy?.type==="table"?legacy.columns:undefined).toEqual(["value"]);
  });
});
