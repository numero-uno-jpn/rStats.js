// A1 item 2 (plot-2 #71): rStats.js warns "Bias adjustment skipped: No valid 'sigma' provided" for a clm grid with a
// given sigma (1.5); R does not. Which options make it so?
import { clm } from "../../../src/entries/regression.js";
import { emmeans, emmSummary } from "../../../src/entries/emmeans.js";
import { setWarningHandler } from "../../../src/index.js";
const A = ["a1", "a2", "a3"]; const ord = ["lo", "mid", "hi"];
const frame: any = { ord: [], A: [], x: [] };
for (let i = 0; i < 30; i++) { frame.A.push(A[i % 3]); frame.x.push((i * 7) % 11); frame.ord.push(ord[(i + Math.floor(i / 4)) % 3]); }
const fit = clm("ord ~ A + x", frame, { levels: { ord } } as never);
for (const o of [{ mode: "latent" }, { mode: "latent", regrid: "cloglog" }, { regrid: "cloglog" }, { mode: "prob" }, {}] as any[]) {
  const W: string[] = []; const prev = setWarningHandler((w: unknown) => { W.push(String(w).slice(0, 40)); });
  try {
    const g = emmeans(fit as never, ["A"], { ...o, biasAdjust: true, sigma: 1.5 } as never);
    const s = emmSummary(g, { type: "response" });
    console.log(JSON.stringify(o), "est", JSON.stringify(Object.values(s.data)[1]).slice(0, 80), "warnings", JSON.stringify([...W, ...((s as any).warnings ?? []).map((w: string) => w.slice(0, 40))]));
  } catch (e) { console.log(JSON.stringify(o), "ERROR", (e as Error).message); }
  setWarningHandler(prev);
}
