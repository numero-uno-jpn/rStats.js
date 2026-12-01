// Smoothing (rStats.js/smoothing).

export { runmed, smoothEnds, type RunmedOptions, type RunmedResult } from "../smoothing/runmed.js";
export { tukeySmooth, type TukeySmoothKind, type TukeySmoothOptions, type TukeySmoothResult } from "../smoothing/tukeySmooth.js";
export { ksmooth, isoreg, type KsmoothOptions, type IsoregResult } from "../smoothing/ksmooth.js";
export {
  smoothSpline, predictSmoothSpline, nknotsSmspl,
  type SmoothSplineOptions, type SmoothSplineResult, type SmoothSplineControl, type PredictSmoothSplineOptions,
} from "../smoothing/smoothSpline.js";
// re-exported from their areas, so that the smoothers are in one place
export { lowess } from "../descriptive/lowess.js";
export { supsmu } from "../timeseries/stl.js";
