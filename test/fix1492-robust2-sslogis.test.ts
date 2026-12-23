import { describe, expect, it } from "vitest";
import { nls } from "../src/models/nls.js";

describe("SSlogis on decreasing data", () => {
  const d = { x: [1, 2, 3, 4, 5, 6, 7, 8], y: [98, 92, 77, 52, 26, 11, 4, 1.5] };
  it("finds its own start: the fit of the same model from a start given", () => {
    const given = nls("y ~ SSlogis(x, Asym, xmid, scal)", d, { start: { Asym: 100, xmid: 4, scal: -1 } });
    const own = nls("y ~ SSlogis(x, Asym, xmid, scal)", d);
    const c = (f: unknown) => Object.values((f as { coefficients: Record<string, number> }).coefficients);
    c(own).forEach((v, i) => expect(v).toBeCloseTo(c(given)[i]!, 4));
  });
});
