import { describe, expect, it } from "vitest";
import * as T from "../src/api-reference.js";

describe("optim control NA", () => {
  it("H3", () => {
    expect(() =>
      T.optim([1, 2], (x) => (x[0]! - 3) ** 2 + (x[1]! - 4) ** 2, { control: { fnscale: null as never } }),
    ).toThrow(/function cannot be evaluated at initial parameters/);
  });
});