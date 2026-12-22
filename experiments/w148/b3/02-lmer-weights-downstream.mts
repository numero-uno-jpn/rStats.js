// B3 item 1: rStats.js on the data of 02-lmer-weights-downstream.R (compare with its .txt)
import { lmer, lmerSummary, lmerAnova, lmerPredict, confintLmer } from "../../../src/entries/mixed.ts";
import { emmeans, emmSummary } from "../../../src/entries/emmeans.ts";
const col = (g: any, name: string) => emmSummary(g).data[name] as number[];
const d = {
  y: [9.8, 10.4, 10.1, 12.3, 12.9, 12.0, 8.1, 7.6, 8.4, 11.0, 11.6, 10.2, 9.1, 9.9, 10.8, 12.2],
  x: [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 4, 4, 4, 4],
  A: ["p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "p", "q", "q", "p"],
  w: [1, 2, 0.5, 1, 3, 1, 2, 1, 1, 0.25, 1, 4, 2, 1, 1, 0.5],
  o: [0.1, -0.2, 0, 0.3, 0.1, 0, -0.1, 0.2, 0.05, 0, 0, 0.4, 0.2, -0.3, 0, 0.1],
  g: ["a", "a", "a", "b", "b", "b", "c", "c", "c", "d", "d", "d", "a", "b", "c", "d"],
};
const p = (label: string, v: number | number[]) => console.log(label, (Array.isArray(v) ? v : [v]).map((x) => x.toPrecision(15)).join(" "));
const fits = {
  fw: lmer("y ~ x * A + (1 | g)", d, { weights: d.w }),
  fo: lmer("y ~ x * A + (1 | g)", d, { offset: d.o }),
  fwo: lmer("y ~ x * A + (1 | g)", d, { weights: "w", offset: d.o }),
};
for (const [nm, f] of Object.entries(fits)) {
  console.log("==", nm);
  p("theta", f.theta); p("fixef", f.fixef); p("sigma", f.sigma);
  const s = lmerSummary(f); p("sat.df", s.df!); p("sat.p", s.pValue!);
  const k = lmerSummary(f, { ddf: "Kenward-Roger" }); p("kr.se", k.stdError); p("kr.df", k.df!); p("kr.p", k.pValue!);
  for (const type of ["I", "II", "III"] as const) {
    const a = lmerAnova(f, { type }); p(`anova ${type} F`, a.F); p(`anova ${type} DenDF`, a.denDF);
    const b = lmerAnova(f, { type, ddf: "Kenward-Roger" }); p(`anovaKR ${type} F`, b.F); p(`anovaKR ${type} DenDF`, b.denDF);
  }
  const e = emmeans(f, ["A"]); p("emm.A", col(e, "emmean")); p("emm.A.se", col(e, "SE")); p("emm.A.df", col(e, "df"));
  const es = emmeans(f, ["A"], { lmerDf: "satterthwaite" } as any); p("emm.A.sat", col(es, "emmean")); p("emm.A.sat.df", col(es, "df"));
  const ex = emmeans(f, "~ x | A", { at: { x: [1, 3] } } as any); p("emm.xA", col(ex, "emmean"));
  const nd = { x: [1.5, 2.5], A: ["p", "q"], g: ["a", "e"], o: [1, 2], w: [1, 1] };
  p("pred.new", lmerPredict(f, { newdata: nd, allowNewLevels: true }).fit);
  p("pred.se", lmerPredict(f, { seFit: true }).seFit!.slice(0, 4));
  const cw = confintLmer(f, { method: "Wald" }) as any; p("confint.Wald", [...cw.lower.slice(2), ...cw.upper.slice(2)]);
  const cp = confintLmer(f, { method: "profile" }) as any; p("confint.profile", [...cp.lower, ...cp.upper]);
}
const fw0 = lmer("y ~ x + A + (1 | g)", d, { weights: d.w });
const c = lmerAnova([fw0, fits.fw]); p("compare.logLik", c.logLik); p("compare.Chisq", c.Chisq);
const ff = lmer("y ~ x * A + offset(o) + (1 | g)", d);
p("emm.ff", col(emmeans(ff, ["A"]), "emmean"));
p("emm.fo", col(emmeans(fits.fo, ["A"]), "emmean"));
