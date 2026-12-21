// A1 item 2 (plot-2 #71): rStats.js on the designed fits of 10-emm-regrid-sigma.R (the same data: R's set.seed(3) and
// rpois, which rStats.js reproduces), emmeans with regrid and biasAdjust, with and without sigma, summarised on the
// response scale; R's values and warnings beside
import { readFileSync } from "node:fs";
import { setSeed } from "../../../src/random/rng.js";
import { rpois1 } from "../../../src/random/poisson.js";
import { glm } from "../../../src/models/glm.js";
import { clm } from "../../../src/entries/regression.js";
import { emmeans, emmSummary, regrid } from "../../../src/entries/emmeans.js";
import { setWarningHandler } from "../../../src/index.js";
const R = JSON.parse(readFileSync("experiments/w148/a1/10-emm-regrid-sigma.txt", "utf8").split("\n").find((l) => l.startsWith("{"))!);
setSeed(3);
const A = Array.from({ length: 30 }, (_, i) => ["a1", "a2", "a3"][i % 3]!); const x = Array.from({ length: 30 }, (_, i) => Math.floor(i / 3) + 1);
const y = A.map((a, i) => rpois1(Math.exp(0.5 + 0.1 * x[i]! + (["a1", "a2", "a3"].indexOf(a) + 1) / 5)));
const ord = y.map((v) => ["lo", "mid", "hi"][v % 3]!);
const fp = glm("y ~ A + x", { y, A, x } as never, { family: "poisson" } as never);
const fo = clm("ord ~ A + x", { ord, A, x } as never, { levels: { ord: ["lo", "mid", "hi"] } } as never);
const run = (name: string, f: () => unknown): void => {
  const W: string[] = []; const prev = setWarningHandler((w: unknown) => { W.push(String(w).slice(0, 30)); });
  let v: unknown; try { const s = emmSummary(f() as never, { type: "response" }); v = Object.values(s.data)[1]; W.push(...((s as any).warnings ?? []).map((w: string) => w.slice(0, 30))); } catch (e) { v = (e as Error).message; }
  setWarningHandler(prev);
  console.log(name.padEnd(24), "rStats", JSON.stringify(v), JSON.stringify(W), "| R", JSON.stringify(R[name].value), JSON.stringify([R[name].warnings].flat().map((w: string) => w.slice(0, 30))));
};
run("pois_regrid_log", () => emmeans(fp as never, ["A"], { regrid: "log", biasAdjust: true } as never));
run("pois_regrid_log_sigma", () => emmeans(fp as never, ["A"], { regrid: "log", biasAdjust: true, sigma: 1.5 } as never));
run("pois_sigma_only", () => emmeans(fp as never, ["A"], { biasAdjust: true, sigma: 1.5 } as never));
run("pois_regrid_after", () => regrid(emmeans(fp as never, ["A"], { sigma: 1.5 } as never), { transform: "log", biasAdjust: true } as never));
run("pois_regrid_after_sigma", () => regrid(emmeans(fp as never, ["A"]), { transform: "log", biasAdjust: true, sigma: 1.5 } as never));
run("clm_latent_regrid", () => emmeans(fo as never, ["A"], { mode: "latent", regrid: "cloglog", biasAdjust: true } as never));
run("clm_latent_regrid_sigma", () => emmeans(fo as never, ["A"], { mode: "latent", regrid: "cloglog", biasAdjust: true, sigma: 1.5 } as never));
run("clm_regrid_sigma", () => emmeans(fo as never, ["A"], { regrid: "cloglog", biasAdjust: true, sigma: 1.5 } as never));
// the grids' sigma (debug)
console.log("clm latent sigma 1.5, no regrid: grid.sigma", (emmeans(fo as never, ["A"], { mode: "latent", sigma: 1.5 } as never) as any).sigma);
console.log("clm latent sigma 1.5, regrid: grid.sigma", (emmeans(fo as never, ["A"], { mode: "latent", sigma: 1.5, regrid: "cloglog" } as never) as any).sigma);
console.log("pois sigma 1.5: grid.sigma", (emmeans(fp as never, ["A"], { sigma: 1.5 } as never) as any).sigma);
