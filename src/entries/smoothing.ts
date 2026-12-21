// Smoothing (rStats.js/smoothing).

export { runmed, smoothEnds, type RunmedOptions, type RunmedResult } from "../smoothing/runmed.js";
export { tukeySmooth, type TukeySmoothKind, type TukeySmoothOptions, type TukeySmoothResult } from "../smoothing/tukeySmooth.js";
export { ksmooth, isoreg, type KsmoothOptions, type IsoregResult } from "../smoothing/ksmooth.js";
export {
  smoothSpline, predictSmoothSpline, nknotsSmspl,
  type SmoothSplineOptions, type SmoothSplineResult, type SmoothSplineControl, type PredictSmoothSplineOptions,
} from "../smoothing/smoothSpline.js";
export {
  loess, predictLoess, anovaLoess, loessSmooth,
  type LoessOptions, type LoessResult, type PredictLoessOptions, type AnovaLoessResult, type LoessSmoothOptions,
} from "../smoothing/loess.js";
// re-exported from their areas, so that the smoothers are in one place
export { lowess } from "../descriptive/lowess.js";
export { supsmu, type SupsmuOptions } from "../timeseries/stl.js";
export { bs, ns, predictBasis, splineDesign, interpSpline, periodicSpline, polySpline, predictSpline, backSpline, splineKnots, splineOrder, type SplineBasis, type SplineBasisOptions, type SplineDesignOptions, type InterpSplineOptions, type PeriodicSplineOptions, type PolySpline, type BSpline, type SplineObject } from "../models/splines.js";
export { ppr, pprPredict, type PprOptions, type PprResult } from "../smoothing/ppr.js";
