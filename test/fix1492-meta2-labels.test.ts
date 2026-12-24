import { describe, expect, it } from "vitest";
import { baujat, metagen, netconnection, netposet } from "../src/index.js";

describe("meta-analysis: labels and unequal lengths", () => {
  it("baujat names the studies by the fit's studlab", () => {
    const fit = metagen([0.1, 0.5, 0.2, 0.4], [0.1, 0, 0.3, 0.2], { studlab: ["x", "y", "z", "w"] });
    expect(baujat(fit).studlab).toEqual(["x", "z", "w"]);
  });
  it("netconnection refuses vectors of unequal length", () => {
    expect(() => netconnection(["A", "B"], ["B"])).toThrow("same length");
    expect(() => netconnection(["A", "B"], ["B", "C"], ["s1"])).toThrow("same length");
  });
  it("netposet refuses rows of unequal length", () => {
    expect(() => netposet([[0.9, 0.8], [0.5]])).toThrow("same length");
  });
});
