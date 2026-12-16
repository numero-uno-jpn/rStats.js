// Multivariate analysis (rStats.js/multivariate).

export { manova, manovaSummary, type ManovaFit, type ManovaOptions, type ManovaSummary, type ManovaSummaryOptions, type ManovaTestName, type MatrixTable } from "../multivariate/manova.js";
export { cancor, type CancorOptions, type CancorResult } from "../multivariate/cancor.js";
export { lda, ldaPredict, type LdaOptions, type LdaPredictionOptions, type LdaFit, type LdaPrediction, type LdaCVResult, type LdaTable } from "../multivariate/lda.js";
export { dist, asDist, type DistMethod, type DistResult, type DistOptions, type AsDistOptions } from "../multivariate/dist.js";
export { hclust, cutree, type HclustMethod, type HclustFit, type HclustOptions, type CutreeOptions, type CutreeResult } from "../multivariate/hclust.js";
export { kmeans, type KmeansFit, type KmeansOptions, type KmeansTable, type KmeansInputTable } from "../multivariate/kmeans.js";
export { silhouette, type SilhouetteResult } from "../multivariate/silhouette.js";
export { ckmeans, type CkmeansFit, type CkmeansOptions } from "../multivariate/ckmeans.js";
export { classIntervals, type ClassIntervalsOptions, type ClassIntervalsResult, type ClassIntervalStyle } from "../multivariate/classIntervals.js";
export { naiveBayes, naiveBayesPredict, type NaiveBayesFit, type NaiveBayesOptions, type NaiveBayesPredictOptions, type NaiveBayesTable } from "../multivariate/naiveBayes.js";
export {
  mahalanobis, covWt, cov2cor, princomp, princompPredict, princompSummary, varimax, promax,
  type MahalanobisOptions, type CovWtOptions, type CovWtResult, type PrincompOptions, type PrincompResult, type VarimaxOptions, type PromaxOptions,
} from "../multivariate/princomp.js";
export { cmdscale, type CmdscaleOptions, type CmdscaleResult, type CmdscaleInputTable } from "../multivariate/cmdscale.js";

export { ca, caSummary, caCoord, type CaFit, type CaOptions, type CaInputTable, type CaSummary, type CaCoordOptions, type CaMatrix, type CaCoordMaps } from "../multivariate/ca.js";
export { mjca, type MjcaFit, type MjcaInputTable, type MjcaOptions, type MjcaMatrix, type MjcaLevelsN } from "../multivariate/mjca.js";
export { sammon, type SammonOptions, type SammonMatrix, type SammonInputTable, type SammonTrace, type SammonResult } from "../multivariate/sammon.js";
export { isoMDS, type IsoMDSOptions, type IsoMDSResult, type IsoMDSTrace, type IsoMDSMatrix } from "../multivariate/isoMDS.js";
export { LevelsError, type LevelValue, type LevelsOption, type LevelsErrorId } from "../internal/levels.js";
