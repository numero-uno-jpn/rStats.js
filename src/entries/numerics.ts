// Numerical methods (rStats.js/numerics): integration, optimisation, root finding, interpolation, ODEs and
// numerical derivatives

export { integrate, optimize, uniroot } from "../numerics/integrate.js";
export type { IntegrateOptions, IntegrateResult, OptimizeOptions, UnirootOptions, UnirootResult } from "../numerics/integrate.js";
export { approx, barylag, hermiteInterp, spline, splinefun, splinefunH } from "../numerics/interp.js";
export type {
  ApproxOptions,
  SplineFunction,
  SplineFunctionOptions,
  SplineMethod,
  SplineOptions,
  SplinefunOptions,
  Ties,
} from "../numerics/interp.js";
export { ode } from "../numerics/ode.js";
export type { OdeFunc, OdeOptions } from "../numerics/ode.js";
export { grad, hessian, jacobian } from "../numerics/deriv.js";
export type { DerivOptions } from "../numerics/deriv.js";
export { optim, optimHess } from "../optim/optim.js";
export { polyroot } from "../numerics/polyroot.js";
export { nlm, type NlmOptions, type NlmResult, type FnValue } from "../optim/nlm.js";
export { nlminb, type NlminbOptions, type NlminbControl, type NlminbResult } from "../optim/nlminb.js";
export { constrOptim, type ConstrOptimOptions, type ConstrOptimResult } from "../optim/constrOptim.js";
export type { OptimControl, OptimMethod, OptimOptions, OptimResult } from "../optim/optim.js";
// Types used by the functions above, also exported from the root and the other subpaths
export type { Sample } from "../htest/types.js";
