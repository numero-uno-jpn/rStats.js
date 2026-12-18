import { cases, nums } from "../fx.mts";
for (const i of [1, 26, 31, 69, 71, 5]) {
  const c = cases("fuzz1351-multivariate-ca")[i]!;
  const x = nums((c.input as { x: string[] }).x);
  const mx = Math.max(...x), mn = Math.min(...x.filter((v) => v !== 0));
  console.log(i, "sv R", JSON.stringify((c.r.value as Record<string, unknown>)?.sv), "entries rel spread", ((mx - mn) / mx).toExponential(2), "axes", JSON.stringify(c.axes));
}
