// Mixed models (rStats.js/mixed): linear mixed models fitted by REML or maximum likelihood, as lme4's lmer, lmerTest's
// Satterthwaite t- and F-tests and ANOVA tables of their fixed effects, the likelihood-ratio comparison of fits, and
// generalized linear mixed models, as lme4's glmer, with the predictions, simulations and confidence intervals of both;
// cumulative link mixed models (ordinal's clmm) and Cox models with random effects (coxme)
//
// Provenance (audit of 2026-12-08, briefs/precleanroom-audit.ja.md): written for rStats.js, no ported code. Its
// lines from 2026-10-24 to 11-09 are fixes from the external reviews and issues (docs/review-logs) and API
// documentation, made from R's output and the reports, not from R's source.

export { lmer, type LmerContrastName, type LmerOptions, type LmerResult, type LmerVarCorr, type LmerRanef } from "../models/lmer.js";
export {
  lmerContest,
  lmerSummary,
  type LmerContestF,
  type LmerContestOptions,
  type LmerContestT,
  type LmerSummary,
  type LmerSummaryOptions,
} from "../models/lmerTest.js";
export {
  lmerAnova,
  type LmerAnovaOptions,
  type LmerAnovaTable,
  type LmerAnovaType,
  type LmerCompareOptions,
  type LmerCompareTable,
} from "../models/lmerAnova.js";
export {
  lmerStep,
  lsMeans,
  ranova,
  type LmerStepFixedTable,
  type LmerStepOptions,
  type LmerStepRandomTable,
  type LmerStepResult,
  type LsMeansOptions,
  type LsMeansTable,
  type RanovaOptions,
  type RanovaTable,
} from "../models/lmerStep.js";
export type { MixedControl, MixedCheckAction } from "../models/mixedControl.js";
export type { MixedSubset } from "../models/mixedSubset.js";
export { glmer, type GlmerOptions, type GlmerResult } from "../models/glmer.js";
export { glmerSummary, type GlmerSummary, type GlmerSummaryOptions } from "../models/glmerSummary.js";
export { glmerAnova, type GlmerAnovaOptions, type GlmerAnovaTable } from "../models/glmerAnova.js";
export {
  glmerPredict,
  lmerPredict,
  type GlmerPredictOptions,
  type LmerPredictOptions,
  type MixedPrediction,
} from "../models/mixedPredict.js";
export type { GlmerFamilyName } from "../models/glmerFamily.js";
// Types used by the functions above, also exported from the root and the other subpaths
export type { DataFrame } from "../models/modelFrame.js";
export type { ContrastName } from "../models/modelMatrix.js";
export type { GlmLinkName } from "../models/glmFamily.js";
// The handler of R's warnings that the tests, models and fits return (also exported from the root and /distributions)
export { setWarningHandler, type WarningHandler } from "../internal/warnings.js";
// the counts of the observations used and left out of every test and fit (1.46.0)
export type { DataDrop, DataDropReason, DataUsage, DataUsageResult, DataUsageUnit } from "../internal/dataUsage.js";

export { simulateLmer, simulateGlmer, type MixedSimulateOptions, type MixedSimulations } from "../models/mixedSimulate.js";

export { confintLmer, confintGlmer, type MixedConfintOptions, type MixedConfintResult } from "../models/mixedConfint.js";

// The parametric bootstrap (1.35.0)
export {
  bootMerLmer, bootMerGlmer,
  type MixedBootOptions, type MixedBootResult, type MixedBootStatistic, type MixedBootType,
} from "../models/mixedBoot.js";

// Cumulative link mixed models (1.25.0)
export {
  clmm, clmmSummary, clmmVcov, clmmPredict, clmmAnova,
  type ClmmOptions, type ClmmResult, type ClmmVarCorr, type ClmmRanef, type ClmmSummaryResult, type ClmmVcovResult,
  type ClmmPredictOptions, type ClmmPredictResult,
} from "../models/clmm.js";

// Cox models with random effects (1.26.0)
export {
  coxme, coxmePredict, coxmeAnova,
  type CoxmeOptions, type CoxmeResult, type CoxmeVarCorr, type CoxmeRanef, type CoxmeTest, type CoxmeAnovaRow,
  type CoxmeAnovaResult,
} from "../models/coxme.js";
export type { LevelValue, LevelsOption, LevelsErrorId } from "../internal/levels.js";
