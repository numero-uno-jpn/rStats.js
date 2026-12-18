// W3 batch 2: rStats.js on the designed cases of 18-glmm-irln.R (parts C, D, E)
import { rmaGlmm, rmaMv } from "../../../src/entries/tests.js";
const show = (label: string, o: Record<string, unknown>) => {
  try {
    const f = rmaGlmm(o as never);
    const s = f["fit.stats"];
    console.log(label, "QE.Wld", f["QE.Wld"], "QE.LRT", f["QE.LRT"], "stats", [s.ll, s.dev, s.AIC, s.BIC, s.AICc].map((v) => v.toPrecision(10)).join(" "), JSON.stringify(f.warnings));
  } catch (e) { console.log(label, "ERROR", (e as Error).message); }
};
show("C t0 100", { measure: "IRLN", xi: [10, 20, 0], ti: [100, 100, 100], method: "EE" });
show("C add 0 all", { measure: "IRLN", xi: [10, 20, 0], ti: [100, 100, 100], method: "EE", add: 0, to: "all" });
show("D k2", { measure: "IRLN", xi: [10, 20], ti: [100, 100], method: "EE" });
show("D k3 p2", { measure: "IRLN", xi: [10, 20, 30], ti: [100, 100, 100], mods: [1, 2, 4], method: "EE" });
show("D k3 ML", { measure: "IRLN", xi: [10, 20, 30], ti: [100, 100, 100], method: "ML" });
show("D k4 p2 ML", { measure: "IRLN", xi: [10, 20, 30, 15], ti: [100, 100, 100, 100], mods: [1, 2, 4, 3], method: "ML" });
show("E IRLN all", { measure: "IRLN", xi: [10, 20, 0, 5], ti: [100, 100, 100, 100], method: "EE", add: 0, to: "all" });
show("E PLO", { measure: "PLO", xi: [10, 20, 0, 5], ni: [100, 100, 100, 100], method: "EE", add: 0 });
show("E OR one zero", { measure: "OR", ai: [10, 0, 5, 8], bi: [90, 100, 95, 92], ci: [12, 4, 7, 9], di: [88, 96, 93, 91], method: "EE", add: 0 });
show("E OR 00 drop", { measure: "OR", ai: [10, 0, 5, 8], bi: [90, 100, 95, 92], ci: [12, 0, 7, 9], di: [88, 100, 93, 91], method: "EE" });
show("E OR 00 nodrop add0", { measure: "OR", ai: [10, 0, 5, 8], bi: [90, 100, 95, 92], ci: [12, 0, 7, 9], di: [88, 100, 93, 91], method: "EE", drop00: false, add: 0 });
show("E OR 00 drop add0", { measure: "OR", ai: [10, 0, 5, 8], bi: [90, 100, 95, 92], ci: [12, 0, 7, 9], di: [88, 100, 93, 91], method: "EE", add: 0 });
show("E IRR", { measure: "IRR", x1i: [10, 0, 5, 8], t1i: [100, 100, 100, 100], x2i: [12, 4, 7, 9], t2i: [100, 100, 100, 100], method: "EE", add: 0 });
for (const method of ["REML", "ML"] as const) {
  const f = rmaMv([0.1, 0.5, 0.3], [0.01, 0.02, 0.015], { mods: [1, 2, 4], random: "~ 1 | study", data: { study: [1, 2, 3] }, method } as never);
  const s = f["fit.stats"] as unknown as Record<string, number>;
  console.log("rma.mv", method, JSON.stringify(s));
}
