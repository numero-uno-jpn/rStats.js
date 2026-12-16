import { describe, expect, it } from "vitest";
import { format, toBlocks } from "../src/entries/format.js";
import { metagen } from "../src/meta/metagen.js";
import { metainf, metacum, trimfill } from "../src/meta/metaextra.js";

describe("format 1.46.0 b2, stage 3", () => {
  it("retains study labels and allows duplicates but rejects invalid labels", () => {
    const m=metagen([-0.2,0.1,0.3],[0.1,0.12,0.14],{studlab:["Smith 2001","Jones 2003","Smith 2001"]});
    expect(m.studlab).toEqual(["Smith 2001","Jones 2003","Smith 2001"]);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one"]})).toThrow(RangeError);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one"," "]})).toThrow(TypeError);
    expect(()=>metagen([1,2],[0.1,0.2],{studlab:["one",null] as unknown as string[]})).toThrow(TypeError);
    expect(metainf(m).studlab).toEqual(["Smith 2001","Jones 2003","Smith 2001"]);
    expect(metainf(m).action).toBe("omit");
    expect(metacum(m).studlab[1]).toBe("Jones 2003");
    expect(metacum(m).action).toBe("add");
    expect(format(metainf(m))).toContain("Omitting Smith 2001");
  });

  it("back-transforms ratio measures by default and can retain the log scale", () => {
    const m=metagen([Math.log(0.5),Math.log(0.6),Math.log(0.7)],[0.1,0.1,0.1]);
    const ratio={...m,sm:"OR"};
    expect(format(ratio)).toContain("0.6");
    expect(format(ratio,{backtransf:false})).toContain("-0.6931");
    expect(()=>format(ratio,{backtransf:"false" as never})).toThrow(/backtransf/);
    expect(toBlocks(ratio,{backtransf:false}).some(b=>b.type==="table")).toBe(true);
  });

  it("shows trim-and-fill pooled results and the number of added studies", () => {
    const m=metagen([-2,0.1,0.2,0.3,0.4],[0.1,0.1,0.1,0.1,0.1],{studlab:["A","B","C","D","E"]});
    const tf=trimfill(m,{side:"right"});
    expect(tf.studlab?.slice(0,5)).toEqual(["A","B","C","D","E"]);
    expect(format(tf)).toContain("Number of studies");
    expect(tf.studlab?.length).toBe(tf.TE.length);
    expect(tf.k0).toBeGreaterThan(0);
    expect(format(tf)).toContain("Trim-and-fill");
  });
});
