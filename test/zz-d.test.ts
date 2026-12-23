import { it } from "vitest";
import { nlminb } from "../src/optim/nlminb.js";
it("d", () => {
  console.log(nlminb([3, 3], (x) => (x[0]! - 1) ** 2 + (x[1]! - 2) ** 2, { gradient: (x) => [-2 * (x[0]! - 1), -2 * (x[1]! - 2)] }));
  console.log(nlminb([1], (x) => (Math.log(x[0]!) - Math.log(5e11)) ** 2, { lower: 1e-3 }));
});
