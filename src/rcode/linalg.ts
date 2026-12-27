// The R code of linear algebra and of numerical methods (rCode): the functions of rstats-js/linalg and
// rstats-js/numerics.
//
// Written for rStats.js (no ported code) from the help pages of base, stats, MASS (ginv), Matrix (lu, Schur), expm,
// pracma (barylag), numDeriv and deSolve (ode).

import { isObject } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple, type Argument, type SimpleOption, type SimpleSpec } from "./simple.js";
import { isRef, isVector, rArg, rCall } from "./text.js";
import type { RCodeFunction } from "./types.js";

type Entry = RCodeFunction & { arity: number };

/** A matrix; a plain array is a column in R's functions, as in rStats.js */
const X = "table";
const optional = (kind: Argument["kind"], name?: string): Argument => ({ kind, optional: true, ...(name === undefined ? {} : { name }) });
const base = (r: string, args: SimpleSpec["args"], options?: SimpleSpec["options"]): Entry => simple({ r, args, ...(options === undefined ? {} : { options }) });
const infix = (sign: string): Entry => simple({ r: "identity", args: ["operand", "operand"], wrap: (call) => call.replace(/^identity/, `\`${sign}\``) });

const NORMS = ["1", "2", "O", "o", "I", "i", "F", "f", "E", "e", "M", "m"];
const TRIANGLE = { triangular: flag("triangular"), uplo: oneOf("uplo", "U", "L") };
const SOLVE = { k: num("k"), upperTri: flag("upper.tri"), transpose: flag("transpose") };
/** The position of a data frame among the arguments of cbind and rbind decides what they bind */
const binding = (r: string): Entry => {
  const frames = simple({ r, args: [], rest: "frame" });
  const arrays = simple({ r, args: [], rest: "operand" });
  return { ...arrays, write: (args, draft) => (args.some(isObject) && !args.every((a) => isRef(a) || isVector(a) || typeof a === "number") ? frames : arrays).write(args, draft) };
};

export const LINALG: Record<string, Entry> = {
  add: infix("+"),
  subtract: infix("-"),
  multiply: infix("*"),
  divide: infix("/"),
  matMul: infix("%*%"),
  backsolve: base("backsolve", ["matrix", X], SOLVE),
  forwardsolve: base("forwardsolve", ["matrix", X], SOLVE),
  cbind: binding("cbind"),
  rbind: binding("rbind"),
  chol: base("chol", ["matrix"], { pivot: flag("pivot"), tol: num("tol") }),
  chol2inv: base("chol2inv", [X], { size: num("size") }),
  crossprod: base("crossprod", [X, optional(X)]),
  tcrossprod: base("tcrossprod", [X, optional(X)]),
  det: base("det", ["matrix"]),
  determinant: base("determinant", ["matrix"], { logarithm: flag("logarithm") }),
  diag: base("diag", ["operand"], { nrow: num("nrow"), ncol: num("ncol") }),
  eigen: base("eigen", ["matrix"], { symmetric: flag("symmetric"), onlyValues: flag("only.values") }),
  expm: base("expm::expm", ["matrix"], { method: oneOf("method", "Higham08.b", "Higham08", "Taylor", "Pade", "PadeO", "TaylorO"), order: num("order") }),
  ginv: base("MASS::ginv", ["matrix"], { tol: num("tol") }),
  kappa: base("kappa", ["matrix"], { exact: flag("exact"), norm: { kind: NORMS, name: "norm" }, method: oneOf("method", "qr", "direct"), ...TRIANGLE, invZ: { kind: "matrix", name: "inv_z" } }),
  kronecker: base("kronecker", ["operand", "operand"]),
  lu: base("Matrix::lu", ["matrix"]),
  matrix: base("matrix", ["numbers"], { nrow: num("nrow"), ncol: num("ncol"), byrow: flag("byrow") }),
  norm: base("norm", ["matrix"], { type: { kind: NORMS, name: "type" } }),
  outer: {
    arity: 3,
    options: { fun: "written" },
    write([x, y, given], draft) {
      const fun = isObject(given) && !isRef(given) ? given.fun : given;
      const code = fun === undefined ? undefined : kindCode(fun, typeof fun === "function" ? "function" : ["*", "+", "-", "/", "^"], "fun", draft, "fun");
      const args = [kindCode(x, "sample", "x", draft), kindCode(y, "sample", "y", draft)];
      return draft.unsupported.length > 0 ? undefined : rCall("outer", [...args, code]);
    },
  },
  prcomp: base("prcomp", ["matrix"], { center: { kind: "values", name: "center" }, scale: { kind: "values", name: "scale." }, rank: num("rank."), tol: num("tol") }),
  qr: base("qr", ["matrix"], { tol: num("tol"), lapack: flag("LAPACK") }),
  qrCoef: base("qr.coef", ["fit", X]),
  qrFitted: base("qr.fitted", ["fit", X], { k: num("k") }),
  qrQ: base("qr.Q", ["fit"], { complete: flag("complete"), dvec: { kind: "numbers", name: "Dvec" } }),
  qrQty: base("qr.qty", ["fit", X]),
  qrQy: base("qr.qy", ["fit", X]),
  qrR: base("qr.R", ["fit"], { complete: flag("complete") }),
  qrResid: base("qr.resid", ["fit", X]),
  qrSolve: base("qr.solve", ["matrix", optional(X, "b")], { tol: num("tol") }),
  qrX: base("qr.X", ["fit"], { complete: flag("complete"), ncol: num("ncol") }),
  rcond: base("rcond", ["matrix"], { norm: oneOf("norm", "O", "I", "1"), ...TRIANGLE }),
  schur: base("Matrix::Schur", ["matrix"]),
  seq: base("seq", [optional("number", "from"), optional("number", "to")], { by: num("by"), lengthOut: num("length.out") }),
  solve: base("solve", ["matrix", optional(X, "b")], { tol: num("tol") }),
  svd: base("svd", ["matrix"], { nu: num("nu"), nv: num("nv") }),
  t: base("t", ["operand"]),
};

const fn: Argument = { kind: "function" };
const numbers = (name: string): Argument => ({ kind: "numbers", name });
const CONTROL: Record<string, Argument> = {
  ...Object.fromEntries(["maxit", "reltol", "abstol", "fnscale", "alpha", "beta", "gamma", "type", "lmm", "factr", "pgtol", "temp", "tmax"].map((k) => [k, num(k)])),
  parscale: numbers("parscale"), ndeps: numbers("ndeps"),
};
const METHODS = oneOf("method", "Nelder-Mead", "BFGS", "CG", "L-BFGS-B", "SANN", "Brent");
const NO_EFFECT = { refused: "this setting has an effect in R only.", code: "different-in-r" } as const;
/** Values are averages of several, or one of them */
const TIES: Argument = { kind: ["mean", "min", "max", "ordered"], name: "ties", code: (code) => (code === '"ordered"' ? code : code.replaceAll('"', "")) };
/** Settings of numDeriv, in its list method.args */
const derivative = (r: string): Entry => simple({
  r, args: [fn, "sample"],
  options: { method: oneOf("method", "Richardson", "simple"), eps: num("eps"), d: num("d"), zeroTol: num("zero.tol"), r: num("r") },
  wrap(call, options) {
    const inner = ["eps", "d", "zeroTol", "r"].some((k) => options[k] !== undefined);
    if (!inner) return call;
    const at = call.search(/, (eps|d|zero\.tol|r) = /);
    return `${call.slice(0, at)}, ${rArg("method.args", `list(${call.slice(at + 2)}`)})`;
  },
});
const random: NonNullable<SimpleSpec["check"]> = (_args, { method }, draft) => {
  if (method === "CG") return draft.refuse("different-in-r", "R's conjugate gradients take the midpoint of each accepted step, whatever the function: another path.", { option: "method", difference: "D0106" }) !== undefined;
  if (method === "SANN") draft.note("random", "The candidates are random: the same values need the same seed, set.seed() and setSeed().", { option: "method" });
  return true;
};

export const NUMERICS: Record<string, Entry> = {
  approx: base("approx", ["sample", "sample"], {
    xout: { kind: "sample", name: "xout" }, method: oneOf("method", "linear", "constant"), n: num("n"), yleft: num("yleft"), yright: num("yright"), rule: numbers("rule"), f: num("f"), ties: TIES,
  }),
  barylag: base("pracma::barylag", ["sample", "sample", "sample"]),
  constrOptim: {
    ...simple({
      r: "constrOptim", args: ["sample", fn, { kind: "matrix", name: "ui" }, { kind: "sample", name: "ci" }],
      options: {
        grad: { kind: "function", name: "grad" }, mu: num("mu"), control: { name: "control", nested: CONTROL }, method: METHODS,
        outerIterations: num("outer.iterations"), outerEps: num("outer.eps"), hessian: flag("hessian"),
      },
      check(args, options, draft) {
        const { hessian, grad } = options;
        if (hessian === true && grad === undefined) return draft.refuse("different-in-r", "R's constrOptim stops for hessian = TRUE without a gradient.", { option: "hessian" }) !== undefined;
        return random(args, options, draft);
      },
      // (R's gradient has no default)
      wrap: (call, { grad }) => (grad === undefined ? call.replace(/\)$/, ", grad = NULL)") : call),
    }),
  },
  grad: derivative("numDeriv::grad"),
  hessian: derivative("numDeriv::hessian"),
  jacobian: derivative("numDeriv::jacobian"),
  integrate: base("integrate", [fn, "number", "number"], { subdivisions: num("subdivisions"), relTol: num("rel.tol"), absTol: num("abs.tol"), stopOnError: flag("stop.on.error") }),
  nlm: simple({
    r: "nlm", args: [fn, "sample"],
    options: { hessian: flag("hessian"), typsize: numbers("typsize"), fscale: num("fscale"), ndigit: num("ndigit"), gradtol: num("gradtol"), stepmax: num("stepmax"), steptol: num("steptol"), iterlim: num("iterlim") },
    check(_args, { fscale }, draft) {
      if (fscale === undefined) draft.note("different-in-r", "where the function starts below 1 in absolute value, rStats.js takes that value for the default of fscale, R 1: they can stop at slightly different points.", { option: "fscale" });
      return true;
    },
  }),
  nlminb: base("nlminb", [{ kind: "sample", name: "start" }, { kind: "function", name: "objective" }], {
    gradient: { kind: "function", name: "gradient" }, hessian: { kind: "function", name: "hessian" }, scale: numbers("scale"), lower: numbers("lower"), upper: numbers("upper"),
    control: {
      name: "control",
      nested: {
        evalMax: num("eval.max"), iterMax: num("iter.max"), absTol: num("abs.tol"), relTol: num("rel.tol"), xTol: num("x.tol"), trace: num("trace"),
        xfTol: NO_EFFECT, stepMin: NO_EFFECT, stepMax: NO_EFFECT, singTol: NO_EFFECT, scaleInit: NO_EFFECT, diffG: NO_EFFECT,
      },
    },
  }),
  ode: {
    ...simple({ r: "deSolve::ode", args: ["sample", "sample", fn, { kind: "sample", optional: true, name: "parms" }], options: { method: { ...oneOf("method", "rk4", "euler", "rk2"), code: (code) => (code === '"rk2"' ? 'deSolve::rkMethod("rk2")' : code) } },
      check(args, _options, draft) {
        draft.note("different-in-r", "the function of R returns a list, list(c(...)).");
        return args.length > 0;
      },
      // (parms has no default in R, and its method is another)
      wrap: (call, { method }) => `${call.slice(0, -1)}${call.includes("parms = ") ? "" : ", parms = NULL"}${method === undefined ? ', method = "rk4"' : ""})` }),
  },
  optim: simple({
    r: "optim", args: ["sample", fn], check: random,
    options: { gr: { kind: "function", name: "gr" }, method: METHODS, lower: numbers("lower"), upper: numbers("upper"), hessian: flag("hessian"), control: { name: "control", nested: CONTROL } as SimpleOption },
  }),
  optimHess: simple({
    r: "optimHess", args: ["sample", fn, { kind: "function", optional: true, name: "gr" }], options: CONTROL,
    wrap(call, options) {
      const first = Object.entries(CONTROL).filter(([k]) => options[k] !== undefined).map(([, a]) => call.indexOf(`, ${a.name} = `));
      const at = first.length === 0 ? -1 : Math.min(...first);
      return at < 0 ? call : `${call.slice(0, at)}, ${rArg("control", `list(${call.slice(at + 2)}`)})`;
    },
  }),
  optimize: base("optimize", [fn, { kind: "number", name: "lower" }, { kind: "number", name: "upper" }], { maximum: flag("maximum"), tol: num("tol") }),
  polyroot: base("polyroot", ["sample"]),
  spline: base("spline", ["sample", "sample"], {
    n: num("n"), method: oneOf("method", "fmm", "natural", "periodic", "hyman"), xmin: num("xmin"), xmax: num("xmax"), xout: { kind: "sample", name: "xout" }, ties: TIES,
  }),
  splinefun: base("splinefun", ["sample", "sample"], { method: oneOf("method", "fmm", "natural", "periodic", "monoH.FC", "hyman"), ties: TIES }),
  splinefunH: base("splinefunH", ["sample", "sample", "sample"]),
  uniroot: base("uniroot", [fn, { kind: "number", name: "lower" }, { kind: "number", name: "upper" }], {
    tol: num("tol"), maxiter: num("maxiter"), extendInt: oneOf("extendInt", "no", "yes", "downX", "upX"), fLower: num("f.lower"), fUpper: num("f.upper"),
  }),
  hermiteInterp: none(4, [], "R has no function for the polynomial through given values and derivatives (splinefunH is piecewise)."),
};
