// Numerical methods (rStats.js/numerics): integration, optimisation, root finding, interpolation, ODEs and
// numerical derivatives
export { integrate, optimize, uniroot } from "../numerics/integrate.js";
export { approx, barylag, hermiteInterp, spline, splinefun, splinefunH } from "../numerics/interp.js";
export { ode } from "../numerics/ode.js";
export { grad, hessian, jacobian } from "../numerics/deriv.js";
export { optim, optimHess } from "../optim/optim.js";
export { polyroot } from "../numerics/polyroot.js";
export { nlm } from "../optim/nlm.js";
export { nlminb } from "../optim/nlminb.js";
export { constrOptim } from "../optim/constrOptim.js";
