// Descriptive statistics (rStats.js/descriptive): R's summaries of vectors and matrices, with naRm for missing values

export {
  sum, prod, mean, weightedMean, variance, sd, median, range, cumsum, cumprod, cummax, cummin, diff,
  type NaRmOptions, type MeanOptions, type DiffOptions,
} from "../descriptive/basic.js";
export { quantile, IQR, fivenum, mad, type QuantileOptions, type MadOptions } from "../descriptive/quantile.js";
export { rank, type RankOptions, type TiesMethod } from "../descriptive/rank.js";
export { cov, cor, type CovOptions, type CorMethod, type CorUse } from "../descriptive/cov.js";
export {
  tabulate,
  table,
  unique,
  cut,
  findInterval,
  type TabulateOptions,
  type TableOptions,
  type CutOptions,
  type FindIntervalOptions,
} from "../descriptive/table.js";
export {
  xtabs, ftable, addmargins, propTable, marginTable,
  type ContingencyTable, type TableInput, type XtabsOptions, type FtableOptions, type FlatTable, type AddmarginsOptions,
} from "../descriptive/xtabs.js";
export { completeCases, naOmit, type MissingVector } from "../descriptive/missing.js";
export { hist, pretty, ecdf, type HistOptions, type HistResult, type PrettyOptions } from "../descriptive/hist.js";
export {
  density, bwNrd0, bwNrd, type KernelDensityOptions, type KernelDensityResult, type DensityKernel,
} from "../descriptive/density.js";
export {
  ppoints, qqnorm, qqline, type PpointsOptions, type QqnormResult, type QqlineOptions,
} from "../descriptive/qq.js";
export { boxplotStats, type BoxplotStatsOptions, type BoxplotStatsResult } from "../descriptive/boxplotStats.js";
export { lowess, type LowessOptions } from "../descriptive/lowess.js";
export { powerTransform, yjPower, type PowerTransformOptions, type PowerTransformResult, type PowerTransformTest } from "../descriptive/powerTransform.js";
export {
  skewness, kurtosis, geometricMean, modes, meanAD, cv, scale,
  type MomentOptions, type MeanADOptions, type CvOptions, type ScaleOptions,
} from "../descriptive/moments.js";
export {
  tapply, split, aggregate,
  type TapplyResult, type SplitOptions, type AggregateValue, type GroupingLabels, type GroupingLevel, type TapplyOptions,
  type AggregateOptions,
} from "../data/grouping.js";
export {
  merge, subset, fromRows, toRows,
  type MergeOptions, type SubsetOptions, type FromRowsOptions, type DataRow, type DataValue,
} from "../descriptive/dataFrames.js";
export {
  pivotLonger, pivotWider,
  type PivotLongerOptions, type PivotWiderOptions, type PivotSummary,
} from "../descriptive/pivot.js";
export {
  qcc, shewhartRules, cusum, ewma, ewmaSmooth,
  type QccType, type QccStdDevMethod, type QccData, type QccOptions, type QccResult, type QccViolations,
  type CusumOptions, type CusumResult, type EwmaOptions, type EwmaResult, type EwmaSmoothOptions, type EwmaSmoothResult,
} from "../descriptive/qcc.js";
export {
  ocCurves, processCapability, mqcc, qccOverdispersionTest, paretoChart, qccGroups, medianChart,
  type OcCurvesOptions, type OcCurvesResult, type ProcessCapabilityOptions, type ProcessCapabilityResult,
  type MqccOptions, type MqccResult, type QccOverdispersionTestOptions, type QccOverdispersionTestResult,
  type ParetoChartResult, type QccGroupsResult, type MedianChartResult,
} from "../descriptive/qccTools.js";
// Types used by the functions above, also exported from the root and the other subpaths
export type { Sample } from "../htest/types.js";
export type { DataFrame } from "../models/modelFrame.js";
export { medpolish, type MedpolishOptions, type MedpolishResult } from "../models/tukeyEda.js";
export type { LevelValue, LevelsOption, LevelsErrorId } from "../internal/levels.js";
