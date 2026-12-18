// W3 batch 2, UNRESOLVED-Ctd-1/-2: the cases' axes, marker range and options
import { cases, nums } from "./fx.mts";
const cs = cases("fuzz1351-tests-Ctdroc");
const want = (process.argv[2] ?? "1").split(",").map(Number);
for (const i of want) {
  const c = cs[i]!;
  const m = nums(c.input.marker);
  console.log(i, c.fn, JSON.stringify(c.axes), "n", m.length, "marker", m.slice(0, 6).map((v) => v.toPrecision(4)).join(" "), JSON.stringify(c.opts).slice(0, 150));
}
