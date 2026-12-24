// Mixed models (rStats.js/mixed): linear mixed models fitted by REML or maximum likelihood, as lme4's lmer, lmerTest's
// Satterthwaite t- and F-tests and ANOVA tables of their fixed effects, the likelihood-ratio comparison of fits, and
// generalized linear mixed models, as lme4's glmer, with the predictions, simulations and confidence intervals of both;
// cumulative link mixed models (ordinal's clmm) and Cox models with random effects (coxme)
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.
export { lmer } from "../models/lmer.js";
export { lmerContest, lmerSummary, } from "../models/lmerTest.js";
export { lmerAnova, } from "../models/lmerAnova.js";
export { lmerStep, lsMeans, ranova, } from "../models/lmerStep.js";
export { glmer } from "../models/glmer.js";
export { glmerSummary } from "../models/glmerSummary.js";
export { glmerAnova } from "../models/glmerAnova.js";
export { glmerPredict, lmerPredict, } from "../models/mixedPredict.js";
// The handler of R's warnings that the tests, models and fits return (also exported from the root and /distributions)
export { setWarningHandler } from "../internal/warnings.js";
export { simulateLmer, simulateGlmer } from "../models/mixedSimulate.js";
export { confintLmer, confintGlmer } from "../models/mixedConfint.js";
// The parametric bootstrap (1.35.0)
export { bootMerLmer, bootMerGlmer, } from "../models/mixedBoot.js";
// Cumulative link mixed models (1.25.0)
export { clmm, clmmSummary, clmmVcov, clmmPredict, clmmAnova, } from "../models/clmm.js";
// Cox models with random effects (1.26.0)
export { coxme, coxmePredict, coxmeAnova, } from "../models/coxme.js";
