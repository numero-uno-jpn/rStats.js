// Smoothing (rStats.js/smoothing).
export { runmed, smoothEnds } from "../smoothing/runmed.js";
export { tukeySmooth } from "../smoothing/tukeySmooth.js";
export { ksmooth, isoreg } from "../smoothing/ksmooth.js";
export { smoothSpline, predictSmoothSpline, nknotsSmspl, } from "../smoothing/smoothSpline.js";
export { loess, predictLoess, anovaLoess, loessSmooth, } from "../smoothing/loess.js";
// re-exported from their areas, so that the smoothers are in one place
export { lowess } from "../descriptive/lowess.js";
export { supsmu } from "../timeseries/stl.js";
export { bs, ns, predictBasis, splineDesign, interpSpline, periodicSpline, polySpline, predictSpline, backSpline, splineKnots, splineOrder } from "../models/splines.js";
export { ppr, pprPredict } from "../smoothing/ppr.js";
