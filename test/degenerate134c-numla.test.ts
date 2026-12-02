// Numerical methods and linear algebra on degenerate input against R (1.34.0, X3c; experiments/degenerate134c-numla.R,
// experiments/check134-X3c-log.md): empty, reversed or divergent integrals, flat functions for the optimisers, roots
// at an end, interpolation through one or two points or with duplicated x, polynomials of degree 0, and singular,
// zero, 1x1, rank-deficient and NaN matrices. The numerical methods and the matrix functions have no `warnings` (they
// are not tests or fits, CONTRIBUTING design rule 10), so R's warnings are compared only for optim and nlminb.
import { describe, it } from "vitest";
import {
  approx,
  grad,
  hessian,
  integrate,
  nlm,
  nlminb,
  optim,
  optimHess,
  optimize,
  polyroot,
  spline,
  splinefun,
  splinefunH,
  uniroot,
} from "../src/entries/numerics.js";
import {
  backsolve,
  chol,
  chol2inv,
  det,
  determinant,
  eigen,
  expm,
  forwardsolve,
  ginv,
  kappa,
  lu,
  norm,
  qr,
  qrCoef,
  qrFitted,
  qrResid,
  qrSolve,
  rcond,
  schur,
  solve,
  svd,
} from "../src/entries/linalg.js";
import { setSeed } from "../src/entries/distributions.js";
import { checkDegenerate, type DegenerateCase, type Fields } from "./helpers/degenerate.js";

const EXP = "degenerate134c-numla";
const cases: DegenerateCase[] = [];
const NOW = { warnings: false } as const;
const add = (path: string, call: () => Fields, options: DegenerateCase["options"] = NOW): void => {
  cases.push({ path, call, options });
};
/** A bare value of R (a vector, or a matrix read by rows) as the fields of the helper: R's value is an array, compared by index */
const vec = (v: number[] | number[][] | number): Fields => [v].flat(2) as unknown as Fields;
const one = (): number => 1;
const ig = (r: ReturnType<typeof integrate>): Fields => ({ value: r.value, abs: r.absError, sub: r.subdivisions, message: r.message });

add("integrate.empty", () => ig(integrate(one, 1, 1)));
add("integrate.reversed", () => ig(integrate(one, 3, 1)), { warnings: false, fieldTol: { abs: 1e-12 } });
add("integrate.zero", () => ig(integrate(() => 0, 0, 1)));
add("integrate.const", () => ig(integrate(() => 2, 0, 3)), { warnings: false, fieldTol: { abs: 1e-12 } });
add("integrate.const_infinite", () => ig(integrate(one, 0, Infinity)));
add("integrate.zero_infinite", () => ig(integrate(() => 0, -Infinity, Infinity)));
add("integrate.nonfinite", () => ig(integrate((x) => 1 / x, 0, 1)));
add("integrate.nan_value", () => ig(integrate((x) => (x > 0.5 ? NaN : 1), 0, 1)));
add("integrate.both_inf_same", () => ig(integrate(one, Infinity, Infinity)));

const op = (r: { optimum: number; objective: number }): Fields => ({ optimum: r.optimum, objective: r.objective });
add("optimize.const", () => op(optimize(() => 3, 0, 1)));
add("optimize.const_max", () => op(optimize(() => 3, 0, 1, { maximum: true })));
add("optimize.linear", () => op(optimize((x) => x, 0, 1)));
add("optimize.flat_part", () => op(optimize((x) => Math.max(x - 0.5, 0), 0, 1)));
add("optimize.narrow", () => op(optimize((x) => (x - 2) ** 2, 1, 1 + 1e-10)));

const ur = (r: ReturnType<typeof uniroot>): Fields => ({ root: r.root, f_root: r.fRoot, iter: r.iter, prec: r.estimPrec, warnings: r.warnings });
add("uniroot.root_at_lower", () => ur(uniroot((x) => x - 1, 1, 3)), {});
add("uniroot.root_at_upper", () => ur(uniroot((x) => x - 3, 1, 3)), {});
add("uniroot.zero_function", () => ur(uniroot(() => 0, 1, 3)), {});
add("uniroot.same_sign", () => ur(uniroot((x) => x * x + 1, -1, 1)), {});
add("uniroot.equal_ends", () => ur(uniroot((x) => x - 1, 1, 1)), {});
add("uniroot.step", () => ur(uniroot((x) => (x < 0.3 ? -1 : 1), 0, 1)), {});

const opt = (r: ReturnType<typeof optim>): Fields => ({ par: r.par, value: r.value, counts: r.counts, convergence: r.convergence, warnings: r.warnings });
const flat2 = (): number => 5;
add("optim.nm_const", () => opt(optim([1, 2], flat2)), {});
add("optim.bfgs_const", () => opt(optim([1, 2], flat2, { method: "BFGS" })), {});
add("optim.cg_const", () => opt(optim([1, 2], flat2, { method: "CG" })), {});
add("optim.lbfgsb_const", () => opt(optim([1, 2], flat2, { method: "L-BFGS-B" })), {});
add("optim.lbfgsb_box_point", () => opt(optim([1], (p) => (p[0]! - 3) ** 2, { method: "L-BFGS-B", lower: 2, upper: 2 })), {});
add("optim.nm_one_par", () => opt(optim([1], (p) => (p[0]! - 3) ** 2)), {});
add("optim.brent_const", () => opt(optim([1], () => 5, { method: "Brent", lower: 0, upper: 2 })), {});
add("optim.bfgs_at_min", () => opt(optim([0, 0], (p) => p[0]! ** 2 + p[1]! ** 2, { method: "BFGS" })), {});
add("optim.nm_nan_start", () => opt(optim([1, 2], () => NaN)), {});
add("optim.sann_const", () => {
  setSeed(1);
  return opt(optim([1, 2], flat2, { method: "SANN", control: { maxit: 50 } }));
}, {});

const nl = (r: ReturnType<typeof nlm>): Fields => ({ minimum: r.minimum, estimate: r.estimate, gradient: r.gradient, code: r.code, iterations: r.iterations });
// the iteration counts of nlm and nlminb are rStats.js's own (src/optim/nlm.ts, nlminb.ts: R's paths cannot be
// reproduced); nlm stops at the start when the scaled gradient is below gradtol / 1000, R after its first test
const NLM = { warnings: false, skip: ["iterations"] } as const;
add("nlm.const", () => nl(nlm(() => 5, [1, 2])), NLM);
add("nlm.at_min", () => nl(nlm((p) => p[0]! ** 2 + p[1]! ** 2, [0, 0])), NLM);
add("nlm.one_par_const", () => nl(nlm(() => 5, [1])), NLM);
const nb = (r: ReturnType<typeof nlminb>): Fields => ({ par: r.par, objective: r.objective, convergence: r.convergence, iterations: r.iterations, message: r.message, warnings: r.warnings });
const NLMINB = { skip: ["iterations"] } as const;
add("nlminb.const", () => nb(nlminb([1, 2], () => 5)), NLMINB);
add("nlminb.at_min", () => nb(nlminb([0, 0], (p) => p[0]! ** 2 + p[1]! ** 2)), NLMINB);
add("nlminb.box_point", () => nb(nlminb([1], (p) => (p[0]! - 3) ** 2, { lower: 2, upper: 2 })), NLMINB);

const ap = (r: { x: number[]; y: number[] }): Fields => ({ x: r.x, y: r.y });
add("approx.two", () => ap(approx([1, 2], [3, 5], { xout: [0, 1, 1.5, 2, 3] })));
add("approx.two_rule2", () => ap(approx([1, 2], [3, 5], { xout: [0, 1.5, 3], rule: 2 })));
add("approx.one_linear", () => ap(approx([1], [3], { xout: [1] })));
add("approx.one_constant", () => ap(approx([1], [3], { xout: [0, 1, 2], method: "constant", rule: 2 })));
add("approx.dup_mean", () => ap(approx([1, 1, 2], [2, 4, 6], { xout: [1, 1.5, 2] })));
add("approx.dup_ordered", () => ap(approx([1, 1, 2], [2, 4, 6], { xout: [1, 1.5, 2], ties: "ordered" as never })));
add("approx.all_equal", () => ap(approx([1, 1, 1], [2, 4, 6], { xout: [1] })));
add("approx.all_equal_constant", () => ap(approx([1, 1, 1], [2, 4, 6], { xout: [0, 1, 2], method: "constant", rule: 2 })));
add("approx.const_y", () => ap(approx([1, 2, 3, 4], [2, 2, 2, 2], { xout: [1.5, 3.5] })));
add("approx.n_default_two", () => ap(approx([1, 2], [3, 5], { n: 3 })));
add("spline.two_fmm", () => ap(spline([1, 2], [3, 5], { xout: [0, 1.5, 3] })));
add("spline.two_natural", () => ap(spline([1, 2], [3, 5], { xout: [0, 1.5, 3], method: "natural" })));
add("spline.three_fmm", () => ap(spline([1, 2, 4], [3, 5, 4], { xout: [0, 1.5, 3, 5] })));
add("spline.one", () => ap(spline([1], [3], { xout: [0, 1, 2] })));
add("spline.dup", () => ap(spline([1, 1, 2, 3], [2, 4, 6, 5], { xout: [1, 1.5, 2.5] })));
add("spline.all_equal", () => ap(spline([1, 1, 1], [2, 4, 6], { xout: [1] })));
add("spline.const_y", () => ap(spline([1, 2, 3, 4, 5], [2, 2, 2, 2, 2], { xout: [0, 2.5, 6] })));
add("spline.periodic_two", () => ap(spline([1, 2], [3, 3], { xout: [1.25, 1.5], method: "periodic" })));
add("spline.periodic_mismatch", () => ap(spline([1, 2, 3], [3, 4, 5], { xout: [1.5, 2.5], method: "periodic" })));
add("spline.hyman_flat", () => ap(spline([1, 2, 3, 4, 5], [1, 1, 1, 2, 2], { xout: [1.5, 3.5, 4.5], method: "hyman" })));
add("splinefun.two", () => vec(splinefun([1, 2], [3, 5])([0, 1.5, 3])));
add("splinefun.two_d1", () => vec(splinefun([1, 2], [3, 5])([0, 1.5, 3], 1)));
add("splinefun.two_d2", () => vec(splinefun([1, 2], [3, 5])([0, 1.5, 3], 2)));
add("splinefun.monoH_const", () => vec(splinefun([1, 2, 3, 4], [2, 2, 2, 2], { method: "monoH.FC" })([1.5, 3.5])));
add("splinefun.monoH_two", () => vec(splinefun([1, 2], [3, 5], { method: "monoH.FC" })([0, 1.5, 3])));
add("splinefun.hyman_const", () => vec(splinefun([1, 2, 3, 4], [2, 2, 2, 2], { method: "hyman" })([1.5, 3.5])));
add("splinefun.one", () => vec(splinefun([1], [3])([0, 1])));
add("splinefun.natural_two_d3", () => vec(splinefun([1, 2], [3, 5], { method: "natural" })([1.5], 3)));
add("splinefun.splinefunH_two", () => vec(splinefunH([1, 2], [3, 5], [0, 0])([0, 1.25, 1.5, 3])));
add("splinefun.splinefunH_one", () => vec(splinefunH([1], [3], [2])([0, 1, 2])));
add("polyroot.const", () => polyroot([5]));
add("polyroot.linear", () => polyroot([2, 1]));
add("polyroot.zero_roots", () => polyroot([0, 0, 1]));
add("polyroot.trailing_zeros", () => polyroot([1, 1, 0, 0]));
add("polyroot.all_zero", () => polyroot([0, 0]));
add("polyroot.zero_const", () => polyroot([0]));
add("deriv.grad_const", () => vec(grad(() => 5, [1, 2])));
add("deriv.hessian_const", () => vec(hessian(() => 5, [1, 2])));
add("deriv.grad_nan", () => vec(grad(() => NaN, [1, 2])));
add("deriv.optimhess_const", () => vec(optimHess([1, 2], () => 5)));

const Z2 = [[0, 0], [0, 0]];
const S2 = [[1, 2], [2, 4]];
const S3 = [[1, 2, 3], [2, 4, 6], [1, 0, 1]];
const N2 = [[1, NaN], [2, 3]];
const ONE1 = [[4]];
const ZERO1 = [[0]];
const PSD = [[1, 1], [1, 1]];
add("solve.singular", () => vec(solve(S2)));
add("solve.zero", () => vec(solve(Z2)));
add("solve.one", () => vec(solve(ONE1)));
add("solve.zero1", () => vec(solve(ZERO1)));
add("solve.nan", () => vec(solve(N2)));
add("solve.near_singular", () => vec(solve([[1, 1], [1, 1 + 1e-17]])));
add("solve.b_singular", () => vec(solve(S2, [1, 2])));
const dt = (m: number[][]): Fields => {
  const d = determinant(m);
  return { modulus: d.modulus, sign: d.sign };
};
add("det.singular", () => vec(det(S2)));
add("det.singular3", () => vec(det(S3)));
add("det.zero", () => vec(det(Z2)));
add("det.one", () => vec(det(ONE1)));
add("det.nan", () => vec(det(N2)));
add("det.determinant_singular", () => dt(S2));
add("det.determinant_zero", () => dt(Z2));
add("det.determinant_neg1", () => dt([[-4]]));
add("det.determinant_nan", () => dt(N2));
const cp = (r: { r: number[][]; rank: number; pivot: number[] }): Fields => ({ r: r.r, rank: r.rank, pivot: r.pivot.map((v) => v + 1) });
add("chol.psd", () => vec(chol(PSD)));
add("chol.zero", () => vec(chol(Z2)));
add("chol.one", () => vec(chol(ONE1)));
add("chol.zero1", () => vec(chol(ZERO1)));
add("chol.negative1", () => vec(chol([[-1]])));
add("chol.nan", () => vec(chol([[1, NaN], [NaN, 3]])));
add("chol.psd_pivot", () => cp(chol(PSD, { pivot: true })));
add("chol.psd_pivot_warn", () => cp(chol(PSD, { pivot: true })));
add("chol.zero_pivot", () => cp(chol(Z2, { pivot: true })));
add("chol.chol2inv_one", () => vec(chol2inv([[2]])));
add("chol.chol2inv_zero1", () => vec(chol2inv(ZERO1)));
const qrr = (q: ReturnType<typeof qr>): Fields => ({ rank: q.rank, pivot: q.pivot.map((v) => v + 1), qraux: q.qraux });
add("qr.rankdef", () => qrr(qr(S3)), { warnings: false, fieldTol: { qraux: 1e-12 } });
add("qr.zero", () => qrr(qr(Z2)));
add("qr.one", () => qrr(qr(ONE1)));
add("qr.zero1", () => qrr(qr(ZERO1)));
add("qr.col_zero", () => qrr(qr([[0, 1], [0, 2]])));
add("qr.coef_rankdef", () => vec(qrCoef(qr(S3), [1, 2, 3])), { warnings: false, tol: 1e-12 });
add("qr.coef_zero", () => vec(qrCoef(qr(Z2), [1, 2])));
add("qr.resid_zero", () => vec(qrResid(qr(Z2), [1, 2])));
add("qr.fitted_rankdef", () => vec(qrFitted(qr(S3), [1, 2, 3])), { warnings: false, tol: 1e-12 });
add("qr.solve_singular", () => vec(qrSolve(S2, [1, 2])));
add("qr.solve_zero", () => vec(qrSolve(Z2, [1, 2])));
add("qr.nan", () => qrr(qr(N2)));
add("qr.lapack_rankdef", () => qrr(qr(S3, { lapack: true })), { warnings: false, fieldTol: { qraux: 1e-12 } });
add("svd.zero", () => vec(svd(Z2).d));
add("svd.one", () => vec(svd([[-4]]).d));
// the smallest singular value is rounding residue (R 5.3e-16)
add("svd.rankdef", () => vec(svd(S3).d), { warnings: false, tol: 1e-12 });
add("svd.nan", () => vec(svd(N2).d));
add("svd.zero_u", () => vec(svd(Z2).u!));
add("svd.wide_zero", () => vec(svd([[0, 0, 0]]).d));
add("eigen.zero", () => ({ values: eigen(Z2).values }));
add("eigen.zero_vectors", () => vec(eigen(Z2).vectors!));
add("eigen.one", () => ({ values: eigen(ONE1).values }));
add("eigen.identity", () => ({ values: eigen([[1, 0, 0], [0, 1, 0], [0, 0, 1]]).values }));
add("eigen.identity_vectors", () => vec(eigen([[1, 0, 0], [0, 1, 0], [0, 0, 1]]).vectors!));
add("eigen.singular_sym", () => ({ values: eigen(S2).values }), { warnings: false, tol: 1e-14 });
add("eigen.defective", () => ({ values: eigen([[1, 1], [0, 1]]).values }));
add("eigen.nan", () => ({ values: eigen(N2).values }));
add("eigen.zero_nonsym", () => ({ values: eigen(Z2, { symmetric: false }).values }));
add("eigen.zero3_nonsym", () => ({ values: eigen([[0, 0, 0], [0, 0, 0], [0, 0, 0]], { symmetric: false }).values }));
add("cond.rcond_singular", () => vec(rcond(S2)));
add("cond.rcond_zero", () => vec(rcond(Z2)));
add("cond.rcond_one", () => vec(rcond(ONE1)));
add("cond.rcond_zero1", () => vec(rcond(ZERO1)));
add("cond.rcond_nan", () => vec(rcond(N2)));
add("cond.kappa_singular", () => vec(kappa(S2)));
add("cond.kappa_singular_exact", () => vec(kappa(S2, { exact: true })));
add("cond.kappa_zero", () => vec(kappa(Z2)));
add("cond.kappa_zero_exact", () => vec(kappa(Z2, { exact: true })));
add("cond.kappa_one", () => vec(kappa(ONE1, { exact: true })));
add("ginv.zero", () => vec(ginv(Z2)));
add("ginv.singular", () => vec(ginv(S2)), { warnings: false, tol: 1e-14 });
add("ginv.zero1", () => vec(ginv(ZERO1)));
add("ginv.one", () => vec(ginv(ONE1)));
add("ginv.row_zero", () => vec(ginv([[0, 0, 0]])));
add("ginv.nan", () => vec(ginv(N2)));
add("norm.zero_O", () => vec(norm(Z2)));
add("norm.zero_F", () => vec(norm(Z2, { type: "F" })));
add("norm.zero_2", () => vec(norm(Z2, { type: "2" })));
add("norm.one_2", () => vec(norm([[-4]], { type: "2" })));
add("norm.nan_O", () => vec(norm(N2)));
add("norm.nan_F", () => vec(norm(N2, { type: "F" })));
add("norm.nan_M", () => vec(norm(N2, { type: "M" })));
add("norm.nan_2", () => vec(norm(N2, { type: "2" })));
add("expm.zero", () => vec(expm(Z2)));
add("expm.one", () => vec(expm([[1]])));
add("expm.zero1", () => vec(expm(ZERO1)));
add("expm.nilpotent", () => vec(expm([[0, 1], [0, 0]])));
add("expm.singular", () => vec(expm(S2)), { warnings: false, tol: 1e-13 });
add("expm.nan", () => vec(expm(N2)));
add("tri.backsolve_zero_diag", () => vec(backsolve([[1, 2], [0, 0]], [1, 2])));
add("tri.backsolve_one", () => vec(backsolve([[2]], [4])));
add("tri.forwardsolve_zero_diag", () => vec(forwardsolve([[0, 0], [1, 2]], [1, 2])));
add("tri.backsolve_nan", () => vec(backsolve([[1, 2], [0, NaN]], [1, 2])));
const sch = (m: number[][]): Fields => {
  const s = schur(m);
  return { T: s.T, EValues: s.valuesRe };
};
add("decomp.schur_zero", () => sch(Z2));
add("decomp.schur_one", () => sch(ONE1));
add("decomp.schur_zero3", () => sch([[0, 0, 0], [0, 0, 0], [0, 0, 0]]));
add("decomp.schur_nilpotent3", () => sch([[0, 1, 0], [0, 0, 1], [0, 0, 0]]));
add("decomp.schur_singular", () => sch(S2), { warnings: false, tol: 1e-14 });
const lud = (m: number[][]): Fields => {
  const r = lu(m);
  return { L: r.L, U: r.U, P: r.P };
};
add("decomp.lu_singular", () => lud(S2));
add("decomp.lu_zero", () => lud(Z2));
add("decomp.lu_one", () => lud(ONE1));
add("decomp.lu_singular3", () => lud(S3));

const known: Record<string, string> = {
  "integrate.both_inf_same": "between equal infinite limits the integral is 0 (src/numerics/integrate.ts); R integrates over (-Inf, Inf) and fails (D0374)",
  "nlminb.at_min": "a start at the minimum of a quadratic: R's PORT ends with 'function evaluation limit reached without convergence (9)'; rStats.js converges at the start (5) (D0915; proposed addition)",
  "approx.dup_ordered": "ties = 'ordered' (keep tied x as given) is not implemented: a RangeError (it was taken as 'mean'; proposed difference)",
  "eigen.zero_vectors": "the eigenvectors of a repeated eigenvalue are not unique: rStats.js's basis of the zero matrix is the identity, R's LAPACK gives (0, 1) and (-1, 0) (D0569: EISPACK's algorithms, values agree)",
};

describe("numerical methods and linear algebra on degenerate input against R (degenerate134c-numla)", () => {
  it("agrees with R or differs only where listed", () => {
    checkDegenerate(EXP, cases, known);
  });
});
