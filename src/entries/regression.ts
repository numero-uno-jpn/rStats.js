// Regression models (rStats.js/regression)

export {
  rlm,
  rlmSummary,
  rlmVcov,
  psiHuber,
  psiHampel,
  psiBisquare,
  type RlmPsi,
  type PsiInput,
  type PsiOutput,
  type PsiResult,
  type RlmOptions,
  type RlmModel,
  type RlmResult,
  type RlmSummaryResult,
  type RlmVcovResult,
  type RlmPsiHuberOptions,
  type RlmPsiHampelOptions,
  type RlmPsiBisquareOptions,
} from "../models/rlm.js";

// Multinomial logistic regression (rStats.js/regression)

export {
  multinom,
  multinomSummary,
  multinomConfint,
  multinomPredict,
  multinomAnova,
  multinomVcov,
  type MultinomOptions,
  type MultinomModel,
  type MultinomResult,
  type MultinomSummaryResult,
  type MultinomConfintOptions,
  type MultinomConfintResult,
  type MultinomPredictOptions,
  type MultinomAnovaResult,
  type MultinomVcovResult,
} from "../models/multinom.js";

// Ordinal regression (rStats.js/regression)

export {
  polr,
  polrPredict,
  polrConfint,
  polrAnova,
  polrSummary,
  polrVcov,
  type PolrMethod,
  type PolrModel,
  type PolrPredictOptions,
  type PolrConfintOptions,
  type PolrConfintResult,
  type PolrAnovaResult,
  type PolrPredictProbs,
  type PolrPredictResult,
  type PolrOptions,
  type PolrResult,
  type PolrSummaryResult,
  type PolrVcovResult,
} from "../models/polr.js";

// Cumulative link models (rStats.js/regression)

export {
  clm,
  clmSummary,
  clmVcov,
  clmPredict,
  clmAnova,
  clmConfint,
  clmConvergence,
  clmSlice,
  clmNominalTest,
  clmScaleTest,
  type ClmLink,
  type ClmThreshold,
  type ClmOptions,
  type ClmResult,
  type ClmSummaryResult,
  type ClmVcovResult,
  type ClmPredictOptions,
  type ClmPredictResult,
  type ClmAnovaOptions,
  type ClmAnovaResult,
  type ClmConfintOptions,
  type ClmConfintResult,
  type ClmConvergenceResult,
  type ClmSliceOptions,
  type ClmSliceResult,
  type ClmTestOptions,
  type ClmTestResult,
  type OrdinalLikelihoodFit,
} from "../models/clm.js";

// Nonlinear regression (rStats.js/regression)

export {
  nls,
  nlsSummary,
  nlsVcov,
  nlsPredict,
  nlsConfint,
  nlsAnova,
  type NlsAlgorithm,
  type NlsControl,
  type NlsOptions,
  type NlsModel,
  type NlsResult,
  type NlsSummaryResult,
  type NlsPredictOptions,
  type NlsConfintOptions,
  type NlsConfintResult,
  type NlsAnovaResult,
} from "../models/nls.js";

// Quantile regression (rStats.js/regression)

export {
  rq,
  rqPredict,
  rqSummary,
  rqPredictInterval,
  rqAnova,
  type RqSummaryOptions,
  type RqSummaryResult,
  type RqCoefficientSummary,
  type RqPredictOptions,
  type RqPredictResult,
  type RqWaldResult,
  type RqMethod,
  type RqOptions,
  type RqModel,
  type RqResult,
} from "../models/rq.js";
export type { DesignContrast } from "../models/modelMatrix.js";


// Generalized estimating equations (rStats.js/regression)

export {
  geeglm,
  geeSummary,
  geeVcov,
  geePredict,
  geeAnova,
  geeQIC,
  type GeeOptions,
  type GeeId,
  type GeeResult,
  type GeeVcovOptions,
  type GeeAnovaOptions,
  type GeeQICResult,
  type GeeSummaryResult,
  type GeeVcovResult,
  type GeePredictOptions,
  type GeeAnovaResult,
  type GeeCorrelation,
  type GeeStdErr,
} from "../models/gee.js";


// Penalized regression (rStats.js/regression)

export {
  glmnet,
  glmnetCoef,
  glmnetPredict,
  cvGlmnet,
  type GlmnetFamily,
  type GlmnetMultiType,
  type GlmnetPredictType,
  type GlmnetOptions,
  type GlmnetResult,
  type GlmnetScalarResult,
  type GlmnetMultinomialResult,
  type GlmnetPredictOptions,
  type CvGlmnetOptions,
  type CvGlmnetResult,
} from "../models/glmnet.js";

// Tobit regression (rStats.js/regression)

export {
  tobit,
  tobitSummary,
  type TobitOptions,
  type TobitResult,
  type TobitSummaryResult,
  type TobitCounts,
  type TobitWald,
} from "../models/tobit.js";

// Beta regression (rStats.js/regression)

export {
  betareg,
  betaregSummary,
  betaregConfint,
  betaregPredict,
  betaregResiduals,
  type BetaregLink,
  type BetaregPhiLink,
  type BetaregType,
  type BetaregOptions,
  type BetaregModel,
  type BetaregResult,
  type BetaregCoefficients,
  type BetaregSummaryResult,
  type BetaregCoefficientTable,
  type BetaregConfintResult,
  type BetaregConfintOptions,
  type BetaregPredictOptions,
  type BetaregResidualsOptions,
} from "../models/betareg.js";

// Log-linear models (rStats.js/regression)

export {
  loglin,
  loglm,
  loglmResiduals,
  loglmAnova,
  type ArrayTable,
  type NestedTable,
  type LoglinOptions,
  type LoglinResult,
  type LoglmOptions,
  type LoglmResult,
  type LoglmFrequencies,
  type LoglmResidualsOptions,
  type LoglmAnovaResult,
} from "../models/loglin.js";

// Paired comparisons: Bradley-Terry models and quasi variances (rStats.js/regression)

export {
  btm,
  btAbilities,
  countsToBinomial,
  qvcalc,
  worstErrors,
  type BtmOptions,
  type BtmResult,
  type BtAbilitiesResult,
  type CountsToBinomialResult,
  type QvcalcResult,
} from "../models/bradleyterry.js";
export {
  SSlogis, SSfpl, SSmicmen, SSasymp, SSasympOff, SSasympOrig, SSbiexp, SSfol, SSgompertz, SSweibull, getInitial,
  type SelfStartValue,
} from "../models/selfStart.js";
export {
  mle, mleSummary, mleProfile, mleConfint,
  type MleOptions, type MleFit, type MleParams, type MleProfileOptions, type MleProfile, type MleConfintOptions,
} from "../models/mle.js";
export { line, type LineResult } from "../models/tukeyEda.js";
export { proj, modelTables, seContrast, replications, alias, dummyCoef, type ProjOptions, type ProjResult, type ProjStrataResult, type FactorTable, type ModelTablesOptions, type ModelTablesResult, type SeContrastOptions, type ReplicationsResult, type NamedMatrix, type AliasResult, type DummyCoefOptions } from "../models/aovTables.js";
export {
  negativeBinomial,
  thetaMl,
  thetaMd,
  thetaMm,
  glmNb,
  glmNbAnova,
  type ThetaOptions,
  type ThetaResult,
  type ThetaMlResult,
  type GlmNbFields,
  type GlmNbResult,
  type GlmNbFormulaResult,
  type GlmNbOptions,
  type GlmNbFormulaOptions,
  type GlmNbAnovaRow,
  type GlmNbAnovaResult,
} from "../models/glmNb.js";
export { simulateLm, simulateGlm, type SimulateFitOptions, type FitSimulations } from "../models/simulateFit.js";
export type { LevelValue, LevelsOption, LevelsErrorId } from "../internal/levels.js";
