import { describe, expect, it } from "vitest";
import { rq } from "../src/models/rq.js";

// integer data with ties: the interior point's weights made its Gram matrix singular at the default eps
describe("rq method fn on tied integer data", () => {
  const x = [0, 1, 0, 3, 2, 0, 2, 3, 2, 3, 2, 0], y = [2, 3, 1, 4, 4, 1, 3, 4, 2, 5, 3, 2];
  it("reaches the minimum of the check loss", () => {
    const loss = (a: number, b: number) => y.reduce((s, v, i) => { const r = v - a - b * x[i]!; return s + r * (0.5 - (r < 0 ? 1 : 0)); }, 0);
    // the minimum of a linear program lies on a line through two of the points
    let best = Infinity;
    x.forEach((xi, i) => x.forEach((xj, j) => { if (xi !== xj) { const b = (y[i]! - y[j]!) / (xi - xj); best = Math.min(best, loss(y[i]! - b * xi, b)); } }));
    const f = rq("y~x", { x, y }, { method: "fn" });
    const c = f.coefficients as unknown as Record<string, number>;
    expect(loss(c["(Intercept)"]!, c.x!)).toBeCloseTo(best, 7);
  });
});
