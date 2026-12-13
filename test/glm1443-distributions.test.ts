import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("null logical options are R's NA", () => {
  it("G1", () => {
    expect(() => T.pwilcox(5, 4, 6, { lowerTail: null as never })).toThrow();
    expect(() => T.dwilcox(5, 4, 6, { log: null as never })).toThrow();
    expect(() => T.qwilcox(0.9, 4, 6, { lowerTail: null as never })).toThrow();
  });

  it("G2", () => {
    expect(() => T.dunif(0.5, { min: 0, max: 2, log: null as never })).toThrow();
    expect(() => T.punif(0.3, { lowerTail: null as never })).toThrow();
    expect(() => T.qunif(0.75, { lowerTail: null as never })).toThrow();
  });

  it("G3", () => {
    expect(() => T.dweibull(1, 2, { log: null as never })).toThrow();
    expect(() => T.pweibull(1, 2, { lowerTail: null as never })).toThrow();
    expect(() => T.qweibull(0.9, 1.5, { scale: 3, lowerTail: null as never })).toThrow();
  });
});
