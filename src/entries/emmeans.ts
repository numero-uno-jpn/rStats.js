// Estimated marginal means and contrasts (rStats.js/emmeans, from 1.23.0): reference grids, marginal means, contrasts
// and their multiplicity adjustments, trends, joint tests and the response scale of lm, aov, glm, manova, lmer,
// glmer, clm, clmm, polr, coxph and coxme fits and of metafor's fits (emmprep), as R's emmeans (with pbkrtest's
// Kenward-Roger df for lmer fits). Not in dist/rstats.js, as the other areas from 1.7.0 on.

export {
  refGrid,
  type EmmGrid,
  type EmmTransform,
  type GridValue,
  type CovReduce,
  type LmerDfMethod,
  type RefGridOptions,
  type RegridTransform,
} from "../models/emmGrid.js";
export {
  emmeans,
  contrast,
  pairs,
  emtrends,
  jointTests,
  regrid,
  emmSummary,
  emmConfint,
  emmTest,
  type EmmWeights,
  type EmmeansOptions,
  type EmmList,
  type EmtrendsList,
  type ContrastMethod,
  type ContrastOptions,
  type EmmSummaryOptions,
  type EmmSummary,
  type EmmTestOptions,
  type JointTestsOptions,
  type RegridOptions,
  type EmtrendsOptions,
} from "../models/emmeans.js";
export { kenwardRoger, type KenwardRoger } from "../models/kenwardRoger.js";
export type { OrdinalMode } from "../models/emmOrdinal.js";
export { emmprep, type EmmprepOptions } from "../models/emmRma.js";
export type { EmmprepObject } from "../models/emmGrid.js";
