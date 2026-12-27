// Causal inference (rStats.js/causal).

export { match, type MatchEstimand, type MatchOptions, type MatchResult } from "../causal/match.js";
export { matchWeights, balTab, tableOneSmd, type BalTabOptions, type BalTabResult, type TableOneSmdOptions } from "../causal/balance.js";
export {
  weightit, trimWeights, weightSummary, type WeightitEstimand, type WeightitMethod, type WeightitOptions,
  type WeightitResult, type WeightitEstimation, type CovariateColumn,
  type TrimWeightsOptions, type WeightSummaryGroup, type WeightSummaryResult,
} from "../causal/weightit.js";
export {
  lmWeightit, glmWeightit, coxphWeightit, type LmWeightitOptions, type GlmWeightitOptions, type CoxphWeightitOptions,
  type WeightitModelResult, type CoxphWeightitResult, type WeightitVcovType,
} from "../causal/weightitModels.js";
export {
  mediate, type MediateOptions, type MediateResult, type MediateEffect, type MediationModel,
} from "../causal/mediate.js";
export {
  simSlopes, johnsonNeyman, type SimSlopesOptions, type SimSlopesResult, type JohnsonNeymanOptions,
  type JohnsonNeymanResult, type ModerationModel,
} from "../causal/moderation.js";
export {
  sobelTest, mediationMonteCarlo, moderatedMediation, type SobelTestOptions, type SobelTestResult,
  type MediationMonteCarloOptions, type MediationMonteCarloResult, type MonteCarloEffect,
  type ModeratedMediationOptions, type ModeratedMediationResult,
} from "../causal/mediationProcedures.js";
export type { LevelValue, LevelsOption, LevelsErrorId } from "../internal/levels.js";
