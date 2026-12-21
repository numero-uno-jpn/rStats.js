import { describe, expect, it } from "vitest";
import { format, toBlocks } from "../src/entries/format.js";
import { metagen } from "../src/meta/metagen.js";
import { rma } from "../src/models/metaAnalysis.js";
import { metainf, metacum, trimfill } from "../src/meta/metaextra.js";

const TE=[-0.3,-0.1,-0.5,0.1,-0.4];
const seTE=[0.2,0.15,0.25,0.3,0.18];
const studlab=["Smith 2001","Jones 2003","Smith 2001","Lee 2005","Garcia 2007"];
const TE2=[-0.8,-0.3,-0.4,-0.6,-0.5,-0.2,-0.7];
const seTE2=[0.2,0.25,0.18,0.22,0.2,0.3,0.19];
const filledLabels=["S1","S2","S3","S4","S5","S6","S7"];

describe("format 1.46.0 b2, stage 3", () => {
  it("retains the reference study labels and allows duplicates but rejects invalid labels", () => {
    const m={...metagen(TE,seTE,{studlab}),sm:"OR"};
    expect(m.studlab).toEqual(studlab);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one"]})).toThrow(RangeError);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one"," "]})).toThrow(TypeError);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one",null] as unknown as string[]})).toThrow(TypeError);
    const influence=metainf(m), cumulative=metacum(m);
    expect(influence.studlab).toEqual(studlab);
    expect(influence.action).toBe("omit");
    expect(cumulative.studlab).toEqual(studlab);
    expect(cumulative.action).toBe("add");
    expect(format(influence)).toContain("Omitting Smith 2001");
    const influenceTable=toBlocks(influence).find(b=>b.type==="table");
    expect(influenceTable?.type==="table"?influenceTable.columns.length:0).toBe(7);
    expect(format(cumulative)).toContain("Adding Smith 2001 (k=1)");
    const unlabeled={...metagen(TE,seTE),sm:"OR"};
    expect(metainf(unlabeled).studlab).toEqual(["1","2","3","4","5"]);
    expect(metacum(unlabeled).studlab).toEqual(["1","2","3","4","5"]);
  });

  it("back-transforms the reference OR by default and labels the log scale when disabled", () => {
    const m=metagen(TE,seTE,{sm:"OR",studlab});
    expect(m.sm).toBe("OR");
    const withoutMeasure=metagen(TE,seTE);
    expect(withoutMeasure.sm).toBeUndefined();
    expect(m["TE.common"]).toBe(withoutMeasure["TE.common"]);
    expect(format(m)).toContain(String(Number(Math.exp(m["TE.common"]).toFixed(4))));
    const metaText=format(m);
    expect(metaText).toContain("Heterogeneity");
    expect(metaText).toContain("Test of heterogeneity");
    expect(metaText).toContain("weights (common)");
    expect(metaText).toContain("weights (random)");
    expect(metaText).toContain("Prediction interval");
    expect(metaText).toContain("SE");
    expect(metaText).toContain("Details of meta-analysis methods");
    expect(metaText).toContain("tau² estimator");
    expect(metaText).toContain("CI of the random effects");
    expect(metaText).toContain("CI of tau²");
    expect(metaText).toContain("level of the pooled CIs");
    const rmaText=format(rma(TE,seTE.map(v=>v*v)));
    expect(rmaText).toContain("Test for heterogeneity");
    expect(rmaText).not.toContain("Test of heterogeneity");
    const logOutput=format(m,{backtransf:false});
    expect(logOutput).toContain("lnOR");
    expect(logOutput).toContain(String(Number(m["TE.common"].toFixed(4))));
    expect(()=>format(m,{backtransf:"false" as never})).toThrow(/backtransf/);
    expect(toBlocks(m,{backtransf:false}).some(b=>b.type==="table")).toBe(true);
  });

  it("carries the reference trim-and-fill labels and pooled results", () => {
    const m={...metagen(TE2,seTE2,{studlab:filledLabels}),sm:"OR"};
    const tf=trimfill(m);
    expect(tf.k0).toBe(2);
    expect(tf.studlab.slice(0,7)).toEqual(filledLabels);
    expect(tf.studlab.slice(7)).toEqual(["Filled study 1","Filled study 2"]);
    expect(tf.studlab.length).toBe(tf.TE.length);
    expect(format(tf)).toContain("Number of studies");
    expect(format(tf)).toContain("Trim-and-fill");
    expect(format(tf)).toContain(String(Number(Math.exp(tf.meta["TE.common"]).toFixed(4))));
    const logOutput=format(tf,{backtransf:false});
    expect(logOutput).toContain("lnOR");
    expect(logOutput).toContain(String(Number(tf.meta["TE.common"].toFixed(4))));
    const md=trimfill({...metagen(TE2,seTE2,{studlab:filledLabels}),sm:"MD"});
    expect(format(md)).toContain(String(Number(md.meta["TE.common"].toFixed(4))));
  });
});

// ChatGPT's review of (b2), F1: the refit of a Mantel-Haenszel or Peto fit (metainf, metacum) kept the labels of all
// the studies and threw on the subsets; the labels now follow the rows refitted
import { metabin } from "../src/meta/metabin.js";
describe("format 1.46.0 b2: study labels of refitted Mantel-Haenszel and Peto fits", () => {
  it("metainf and metacum keep the labels and give the same estimates as without them", () => {
    const args = [[1, 2, 3], [10, 10, 10], [2, 1, 2], [10, 10, 10]] as const;
    for (const method of ["MH", "Peto"] as const) {
      const plain = metabin(...args, { method, sm: "OR" });
      const labelled = metabin(...args, { method, sm: "OR", studlab: ["A", "B", "C"] });
      for (const f of [metainf, metacum]) {
        const a = f(plain), b = f(labelled);
        expect(b.studlab).toEqual(["A", "B", "C"]);
        expect(b.TE).toEqual(a.TE);
      }
    }
  });
});
