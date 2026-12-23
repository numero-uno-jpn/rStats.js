// lmer, glmer and what takes their fits
import { frame, pick, nd, split } from "./_data.mjs";
export default () => {
  const F = frame(21, 96), f = (k) => pick(F, k), all = [];
  const L = (m, fit, D, g, nf, prof) => ({
    lmer: fit, lmerSummary: () => m.lmerSummary(fit), "lmerSummary/KR": () => m.lmerSummary(fit, { ddf: "Kenward-Roger" }), lmerAnova: () => m.lmerAnova(fit), "lmerAnova/2": () => m.lmerAnova(fit, { type: 2 }), "lmerAnova/1": () => m.lmerAnova(fit, { type: 1 }),
    lmerPredict: () => m.lmerPredict(fit, { newdata: D.nd }), "lmerPredict/fixed": () => m.lmerPredict(fit, { newdata: D.nd, reForm: "~0", seFit: true }), confintLmer: () => m.confintLmer(fit, { method: "Wald" }), ...(prof ? { "confintLmer/profile": () => m.confintLmer(fit) } : {}), ranova: () => m.ranova(fit), lmerStep: () => m.lmerStep(fit), kenwardRoger: () => m.kenwardRoger(fit),
    lmerContest: () => m.lmerContest(fit, [Array.from({ length: nf }, (_, i) => i === 1 ? 1 : 0), Array.from({ length: nf }, (_, i) => i === 2 ? 1 : 0)]), ...(g ? { emmeans: () => m.emmSummary(m.emmeans(fit, "Zqg"), { infer: true }), "emmeans/prop": () => m.emmSummary(m.emmeans(fit, "Zqg", { weights: "proportional" })), jointTests: () => m.jointTests(fit), pairs: () => m.emmSummary(m.pairs(m.emmeans(fit, "Zqg"))), lsMeans: () => m.lsMeans(fit) } : {}), simulateLmer: () => m.simulateLmer(fit, { nsim: 1, seed: 1 }), format: () => m.format(fit),
  });
  const base = { tol: 1e-4, wild: ["Zqy", "Zqx"], perm: true, names: true, shift: ["Zqx", "Zqy"], scale: ["Zqx", "Zqy", "Zqw"] };
  for (const [id, form, cols, g, nf] of [["lmer", "Zqy ~ Zqx + Zqg + (1 | Zqs)", ["Zqy", "Zqx", "Zqg", "Zqs"], 1, 4], ["lmer-slope", "Zqy ~ Zqx + Zqg + (Zqx | Zqs)", ["Zqy", "Zqx", "Zqg", "Zqs"], 1, 4], ["lmer-slope2", "Zqy ~ Zqx + Zqz + (Zqx || Zqs)", ["Zqy", "Zqx", "Zqz", "Zqs"], 0, 3], ["lmer-int", "Zqy ~ Zqx * Zqg + (1 | Zqs)", ["Zqy", "Zqx", "Zqg", "Zqs"], 1, 6], ["lmer-nest", "Zqy ~ Zqx + (1 | Zqs/Zqh)", ["Zqy", "Zqx", "Zqh", "Zqs"], 0, 2]]) {
    all.push(...(id === "lmer" ? split : (c) => [c])({ ...base, id, D: { d: f(cols), nd }, miss: cols, run: (m, D) => L(m, m.lmer(form, D.d), D, g, nf, id === "lmer") }, /profile/));
    all.push({ ...base, id: `${id}-w`, only: "AC", D: { d: f([...cols, "Zqw"]), nd }, factors: [10, 1000], miss: ["Zqw"], weight: "Zqw", run: (m, D) => L(m, m.lmer(form, D.d, { weights: "Zqw" }), D, g, nf) });
  }
  all.push({ ...base, id: "lmerAnova-two", D: { d: f(["Zqy", "Zqx", "Zqz", "Zqs"]) }, miss: true, run: (m, D) => ({ lmerAnova: () => m.lmerAnova([m.lmer("Zqy ~ Zqx + (1 | Zqs)", D.d), m.lmer("Zqy ~ Zqx + Zqz + (1 | Zqs)", D.d)]) }) });
  const N = (m, fit, D, g) => ({ glmer: fit, glmerSummary: () => m.glmerSummary(fit), glmerAnova: () => m.glmerAnova(fit), glmerPredict: () => m.glmerPredict(fit, { newdata: D.nd }), confintGlmer: () => m.confintGlmer(fit, { method: "Wald" }), ...(g ? { emmeans: () => m.emmSummary(m.emmeans(fit, "Zqg"), { type: "response" }), "emmeans/prop": () => m.emmSummary(m.emmeans(fit, "Zqg", { weights: "proportional" })), jointTests: () => m.jointTests(fit) } : {}), simulateGlmer: () => m.simulateGlmer(fit, { nsim: 1, seed: 1 }), format: () => m.format(fit) });
  for (const [id, form, cols, opt, g, y] of [["binomial", "Zqb ~ Zqx + Zqg + (1 | Zqs)", ["Zqb", "Zqx", "Zqg", "Zqs"], { family: "binomial" }, 1], ["binomial-slope", "Zqb ~ Zqx + (Zqx | Zqs)", ["Zqb", "Zqx", "Zqs"], { family: "binomial" }, 0], ["poisson", "Zqc ~ Zqx + Zqg + (1 | Zqs)", ["Zqc", "Zqx", "Zqg", "Zqs"], { family: "poisson" }, 1], ["poisson-slope", "Zqc ~ Zqx + (Zqx | Zqs)", ["Zqc", "Zqx", "Zqs"], { family: "poisson" }, 0], ["Gamma-log", "Zqy ~ Zqx + (1 | Zqs)", ["Zqy", "Zqx", "Zqs"], { family: "Gamma", link: "log" }, 0, 1], ["agq", "Zqb ~ Zqx + (1 | Zqs)", ["Zqb", "Zqx", "Zqs"], { family: "binomial", nAGQ: 7 }, 0]]) {
    all.push({ ...base, tol: 1e-3, scale: y ? ["Zqx", "Zqy"] : ["Zqx"], shift: ["Zqx"], id: `glmer-${id}`, D: { d: f(cols), nd }, miss: cols, run: (m, D) => N(m, m.glmer(form, D.d, opt), D, g) });
    all.push({ ...base, tol: 1e-3, only: "AC", scale: ["Zqw"], factors: [10], shift: [], id: `glmer-${id}-w`, D: { d: f([...cols, "Zqw"]), nd }, miss: ["Zqw"], weight: "Zqw", run: (m, D) => N(m, m.glmer(form, D.d, { ...opt, weights: "Zqw" }), D, g) });
  }
  return all;
};
