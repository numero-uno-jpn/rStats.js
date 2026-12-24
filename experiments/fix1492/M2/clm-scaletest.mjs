// node clm-scaletest.mjs bundle : the refits of clmScaleTest for the weighted case of K/cases/categorical.mjs
import { resolve } from "node:path";
import { frame, pick } from "../K/cases/_data.mjs";
const m = await import(resolve(process.argv[2])); m.setWarningHandler(() => {});
const F = frame(31, 120); F.Zqo = F.Zqo.map((v) => `o${v}`);
const d = pick(F, ["Zqo", "Zqx", "Zqz", "Zqg", "Zqw"]);
for (const k of [0, 2.46e6]) {
  const e = { ...d, Zqx: d.Zqx.map((v) => v + k) };
  const f = m.clm("Zqo ~ Zqx + Zqz + Zqg", e, { weights: "Zqw" });
  console.log(k, JSON.stringify(m.clmScaleTest(f).values));
  for (const s of ["~ Zqx", "~ Zqz"]) { try { const g = m.clm("Zqo ~ Zqx + Zqz + Zqg", e, { weights: "Zqw", scale: s }); console.log(s, g.logLik, g.convergence.code, g.zeta); } catch (err) { console.log(s, err.message); } }
}
