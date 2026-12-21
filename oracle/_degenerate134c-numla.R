# 1.34.0 X3c (experiments/check134-X3c-log.md): numerical methods and linear algebra on degenerate input: integrate
# over an empty or reversed range, of a constant or zero function, of a non-finite function; optimize, uniroot, optim,
# nlm and nlminb on flat (constant) functions or with the root at an end; approx, spline, splinefun and splinefunH with
# one or two points, duplicated or all-equal x; polyroot of degree 0 or with zero roots; derivatives of a constant;
# solve, det, determinant, chol, qr, svd, eigen, rcond, kappa, ginv, norm, expm, backsolve, Schur and lu on singular,
# zero, 1x1, rank-deficient and NaN matrices. Each call records R's value, its warnings, or its error (time limit 60 s;
# printed output to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(MASS); library(numDeriv); library(expm); library(Matrix) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v) || is.logical(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
# matrices by rows, as rStats.js takes them; vectors of a matrix are read by rows (t(m))
byrow <- function(m) as.vector(t(m))
M <- function(...) matrix(c(...), nrow = round(sqrt(length(c(...)))), byrow = TRUE)
out <- list(version = R.version.string)

ig <- function(r) list(value = r$value, abs = r$abs.error, sub = r$subdivisions, message = r$message)
one <- function(x) rep(1, length(x))
out$integrate <- list(
  empty = run(ig(integrate(one, 1, 1))),
  reversed = run(ig(integrate(one, 3, 1))),
  zero = run(ig(integrate(function(x) 0 * x, 0, 1))),
  const = run(ig(integrate(function(x) rep(2, length(x)), 0, 3))),
  const_infinite = run(ig(integrate(one, 0, Inf))),
  zero_infinite = run(ig(integrate(function(x) 0 * x, -Inf, Inf))),
  nonfinite = run(ig(integrate(function(x) 1 / x, 0, 1))),
  nan_value = run(ig(integrate(function(x) ifelse(x > 0.5, NaN, 1), 0, 1))),
  both_inf_same = run(ig(integrate(one, Inf, Inf))))
op <- function(r) list(optimum = r[[1]], objective = r$objective)
out$optimize <- list(
  const = run(op(optimize(function(x) 3, c(0, 1)))),
  const_max = run(op(optimize(function(x) 3, c(0, 1), maximum = TRUE))),
  linear = run(op(optimize(function(x) x, c(0, 1)))),
  flat_part = run(op(optimize(function(x) pmax(x - 0.5, 0), c(0, 1)))),
  narrow = run(op(optimize(function(x) (x - 2)^2, c(1, 1 + 1e-10)))))
ur <- function(r) list(root = r$root, f_root = r$f.root, iter = r$iter, prec = r$estim.prec)
out$uniroot <- list(
  root_at_lower = run(ur(uniroot(function(x) x - 1, c(1, 3)))),
  root_at_upper = run(ur(uniroot(function(x) x - 3, c(1, 3)))),
  zero_function = run(ur(uniroot(function(x) 0, c(1, 3)))),
  same_sign = run(ur(uniroot(function(x) x^2 + 1, c(-1, 1)))),
  equal_ends = run(ur(uniroot(function(x) x - 1, c(1, 1)))),
  step = run(ur(uniroot(function(x) ifelse(x < 0.3, -1, 1), c(0, 1)))))
opt <- function(r) list(par = r$par, value = r$value, counts = unname(r$counts), convergence = r$convergence)
flat2 <- function(p) 5
out$optim <- list(
  nm_const = run(opt(optim(c(1, 2), flat2))),
  bfgs_const = run(opt(optim(c(1, 2), flat2, method = "BFGS"))),
  cg_const = run(opt(optim(c(1, 2), flat2, method = "CG"))),
  lbfgsb_const = run(opt(optim(c(1, 2), flat2, method = "L-BFGS-B"))),
  lbfgsb_box_point = run(opt(optim(1, function(p) (p - 3)^2, method = "L-BFGS-B", lower = 2, upper = 2))),
  nm_one_par = run(opt(optim(1, function(p) (p - 3)^2))),
  brent_const = run(opt(optim(1, function(p) 5, method = "Brent", lower = 0, upper = 2))),
  bfgs_at_min = run(opt(optim(c(0, 0), function(p) sum(p^2), method = "BFGS"))),
  nm_nan_start = run(opt(optim(c(1, 2), function(p) NaN))),
  sann_const = run({ set.seed(1); opt(optim(c(1, 2), flat2, method = "SANN", control = list(maxit = 50))) }))
nl <- function(r) list(minimum = r$minimum, estimate = r$estimate, gradient = r$gradient, code = r$code, iterations = r$iterations)
out$nlm <- list(
  const = run(nl(nlm(function(p) 5, c(1, 2)))),
  at_min = run(nl(nlm(function(p) sum(p^2), c(0, 0)))),
  one_par_const = run(nl(nlm(function(p) 5, 1))))
nb <- function(r) list(par = r$par, objective = r$objective, convergence = r$convergence, iterations = r$iterations, message = r$message)
out$nlminb <- list(
  const = run(nb(nlminb(c(1, 2), function(p) 5))),
  at_min = run(nb(nlminb(c(0, 0), function(p) sum(p^2)))),
  box_point = run(nb(nlminb(1, function(p) (p - 3)^2, lower = 2, upper = 2))))
ap <- function(r) list(x = r$x, y = r$y)
out$approx <- list(
  two = run(ap(approx(c(1, 2), c(3, 5), xout = c(0, 1, 1.5, 2, 3)))),
  two_rule2 = run(ap(approx(c(1, 2), c(3, 5), xout = c(0, 1.5, 3), rule = 2))),
  one_linear = run(ap(approx(1, 3, xout = 1))),
  one_constant = run(ap(approx(1, 3, xout = c(0, 1, 2), method = "constant", rule = 2))),
  dup_mean = run(ap(approx(c(1, 1, 2), c(2, 4, 6), xout = c(1, 1.5, 2)))),
  dup_ordered = run(ap(approx(c(1, 1, 2), c(2, 4, 6), xout = c(1, 1.5, 2), ties = "ordered"))),
  all_equal = run(ap(approx(c(1, 1, 1), c(2, 4, 6), xout = 1))),
  all_equal_constant = run(ap(approx(c(1, 1, 1), c(2, 4, 6), xout = c(0, 1, 2), method = "constant", rule = 2))),
  const_y = run(ap(approx(1:4, rep(2, 4), xout = c(1.5, 3.5)))),
  n_default_two = run(ap(approx(c(1, 2), c(3, 5), n = 3))))
out$spline <- list(
  two_fmm = run(ap(spline(c(1, 2), c(3, 5), xout = c(0, 1.5, 3)))),
  two_natural = run(ap(spline(c(1, 2), c(3, 5), xout = c(0, 1.5, 3), method = "natural"))),
  three_fmm = run(ap(spline(c(1, 2, 4), c(3, 5, 4), xout = c(0, 1.5, 3, 5)))),
  one = run(ap(spline(1, 3, xout = c(0, 1, 2)))),
  dup = run(ap(spline(c(1, 1, 2, 3), c(2, 4, 6, 5), xout = c(1, 1.5, 2.5)))),
  all_equal = run(ap(spline(c(1, 1, 1), c(2, 4, 6), xout = 1))),
  const_y = run(ap(spline(1:5, rep(2, 5), xout = c(0, 2.5, 6)))),
  periodic_two = run(ap(spline(c(1, 2), c(3, 3), xout = c(1.25, 1.5), method = "periodic"))),
  periodic_mismatch = run(ap(spline(c(1, 2, 3), c(3, 4, 5), xout = c(1.5, 2.5), method = "periodic"))),
  hyman_flat = run(ap(spline(1:5, c(1, 1, 1, 2, 2), xout = c(1.5, 3.5, 4.5), method = "hyman"))))
sf <- function(f, x, d = 0) f(x, deriv = d)
out$splinefun <- list(
  two = run(sf(splinefun(c(1, 2), c(3, 5)), c(0, 1.5, 3))),
  two_d1 = run(sf(splinefun(c(1, 2), c(3, 5)), c(0, 1.5, 3), 1)),
  two_d2 = run(sf(splinefun(c(1, 2), c(3, 5)), c(0, 1.5, 3), 2)),
  monoH_const = run(sf(splinefun(1:4, rep(2, 4), method = "monoH.FC"), c(1.5, 3.5))),
  monoH_two = run(sf(splinefun(c(1, 2), c(3, 5), method = "monoH.FC"), c(0, 1.5, 3))),
  hyman_const = run(sf(splinefun(1:4, rep(2, 4), method = "hyman"), c(1.5, 3.5))),
  one = run(sf(splinefun(1, 3), c(0, 1))),
  natural_two_d3 = run(sf(splinefun(c(1, 2), c(3, 5), method = "natural"), c(1.5), 3)),
  splinefunH_two = run(splinefunH(c(1, 2), c(3, 5), c(0, 0))(c(0, 1.25, 1.5, 3))),
  splinefunH_one = run(splinefunH(1, 3, 2)(c(0, 1, 2))))
pr <- function(z) { r <- polyroot(z); list(re = Re(r), im = Im(r)) }
out$polyroot <- list(
  const = run(pr(5)),
  linear = run(pr(c(2, 1))),
  zero_roots = run(pr(c(0, 0, 1))),
  trailing_zeros = run(pr(c(1, 1, 0, 0))),
  all_zero = run(pr(c(0, 0))),
  zero_const = run(pr(0)))
out$deriv <- list(
  grad_const = run(grad(function(p) 5, c(1, 2))),
  hessian_const = run(byrow(hessian(function(p) 5, c(1, 2)))),
  grad_nan = run(grad(function(p) NaN, c(1, 2))),
  optimhess_const = run(byrow(optimHess(c(1, 2), function(p) 5))))

# linear algebra
Z2 <- M(0, 0, 0, 0)
S2 <- M(1, 2, 2, 4)
S3 <- M(1, 2, 3, 2, 4, 6, 1, 0, 1)
N2 <- M(1, NaN, 2, 3)
one1 <- matrix(4, 1, 1)
zero1 <- matrix(0, 1, 1)
PSD <- M(1, 1, 1, 1)
out$solve <- list(
  singular = run(byrow(solve(S2))),
  zero = run(byrow(solve(Z2))),
  one = run(byrow(solve(one1))),
  zero1 = run(byrow(solve(zero1))),
  nan = run(byrow(solve(N2))),
  near_singular = run(byrow(solve(M(1, 1, 1, 1 + 1e-17)))),
  b_singular = run(solve(S2, c(1, 2))))
dt <- function(m) { d <- determinant(m); list(modulus = as.numeric(d$modulus), sign = d$sign) }
out$det <- list(
  singular = run(det(S2)),
  singular3 = run(det(S3)),
  zero = run(det(Z2)),
  one = run(det(one1)),
  nan = run(det(N2)),
  determinant_singular = run(dt(S2)),
  determinant_zero = run(dt(Z2)),
  determinant_neg1 = run(dt(matrix(-4, 1, 1))),
  determinant_nan = run(dt(N2)))
cp <- function(r) list(r = byrow(r), rank = attr(r, "rank"), pivot = attr(r, "pivot"))
out$chol <- list(
  psd = run(byrow(chol(PSD))),
  zero = run(byrow(chol(Z2))),
  one = run(byrow(chol(one1))),
  zero1 = run(byrow(chol(zero1))),
  negative1 = run(byrow(chol(matrix(-1, 1, 1)))),
  nan = run(byrow(chol(M(1, NaN, NaN, 3)))),
  psd_pivot = run(cp(suppressWarnings(chol(PSD, pivot = TRUE)))),
  psd_pivot_warn = run(cp(chol(PSD, pivot = TRUE))),
  zero_pivot = run(cp(chol(Z2, pivot = TRUE))),
  chol2inv_one = run(byrow(chol2inv(matrix(2, 1, 1)))),
  chol2inv_zero1 = run(byrow(chol2inv(zero1))))
qrr <- function(q) list(rank = q$rank, pivot = q$pivot, qraux = q$qraux)
out$qr <- list(
  rankdef = run(qrr(qr(S3))),
  zero = run(qrr(qr(Z2))),
  one = run(qrr(qr(one1))),
  zero1 = run(qrr(qr(zero1))),
  col_zero = run(qrr(qr(M(0, 1, 0, 2)))),
  coef_rankdef = run(qr.coef(qr(S3), c(1, 2, 3))),
  coef_zero = run(qr.coef(qr(Z2), c(1, 2))),
  resid_zero = run(qr.resid(qr(Z2), c(1, 2))),
  fitted_rankdef = run(qr.fitted(qr(S3), c(1, 2, 3))),
  solve_singular = run(qr.solve(S2, c(1, 2))),
  solve_zero = run(qr.solve(Z2, c(1, 2))),
  nan = run(qrr(qr(N2))),
  lapack_rankdef = run(qrr(qr(S3, LAPACK = TRUE))))
out$svd <- list(
  zero = run(svd(Z2)$d),
  one = run(svd(matrix(-4, 1, 1))$d),
  rankdef = run(svd(S3)$d),
  nan = run(svd(N2)$d),
  zero_u = run(byrow(svd(Z2)$u)),
  wide_zero = run(svd(matrix(0, 1, 3))$d))
ev <- function(e) list(values = e$values)
out$eigen <- list(
  zero = run(ev(eigen(Z2))),
  zero_vectors = run(byrow(eigen(Z2)$vectors)),
  one = run(ev(eigen(one1))),
  identity = run(ev(eigen(diag(3)))),
  identity_vectors = run(byrow(eigen(diag(3))$vectors)),
  singular_sym = run(ev(eigen(S2))),
  defective = run(ev(eigen(M(1, 1, 0, 1)))),
  nan = run(ev(eigen(N2))),
  zero_nonsym = run(ev(eigen(Z2, symmetric = FALSE))),
  zero3_nonsym = run(ev(eigen(matrix(0, 3, 3), symmetric = FALSE))))
out$cond <- list(
  rcond_singular = run(rcond(S2)),
  rcond_zero = run(rcond(Z2)),
  rcond_one = run(rcond(one1)),
  rcond_zero1 = run(rcond(zero1)),
  rcond_nan = run(rcond(N2)),
  kappa_singular = run(kappa(S2)),
  kappa_singular_exact = run(kappa(S2, exact = TRUE)),
  kappa_zero = run(kappa(Z2)),
  kappa_zero_exact = run(kappa(Z2, exact = TRUE)),
  kappa_one = run(kappa(one1, exact = TRUE)))
out$ginv <- list(
  zero = run(byrow(ginv(Z2))),
  singular = run(byrow(ginv(S2))),
  zero1 = run(byrow(ginv(zero1))),
  one = run(byrow(ginv(one1))),
  row_zero = run(byrow(ginv(matrix(0, 1, 3)))),
  nan = run(byrow(ginv(N2))))
out$norm <- list(
  zero_O = run(norm(Z2)),
  zero_F = run(norm(Z2, "F")),
  zero_2 = run(norm(Z2, "2")),
  one_2 = run(norm(matrix(-4, 1, 1), "2")),
  nan_O = run(norm(N2)),
  nan_F = run(norm(N2, "F")),
  nan_M = run(norm(N2, "M")),
  nan_2 = run(norm(N2, "2")))
out$expm <- list(
  zero = run(byrow(expm(Z2))),
  one = run(byrow(expm(matrix(1, 1, 1)))),
  zero1 = run(byrow(expm(zero1))),
  nilpotent = run(byrow(expm(M(0, 1, 0, 0)))),
  singular = run(byrow(expm(S2))),
  nan = run(byrow(expm(N2))))
out$tri <- list(
  backsolve_zero_diag = run(backsolve(M(1, 2, 0, 0), c(1, 2))),
  backsolve_one = run(backsolve(matrix(2, 1, 1), 4)),
  forwardsolve_zero_diag = run(forwardsolve(M(0, 0, 1, 2), c(1, 2))),
  backsolve_nan = run(backsolve(M(1, 2, 0, NaN), c(1, 2))))
sch <- function(m) { s <- Schur(m); list(T = byrow(s$T), EValues = Re(s$EValues)) }
lud <- function(m) { e <- expand(lu(m)); list(L = byrow(as.matrix(e$L)), U = byrow(as.matrix(e$U)), P = byrow(as.matrix(e$P))) }
out$decomp <- list(
  schur_zero = run(sch(Z2)),
  schur_one = run(sch(one1)),
  schur_zero3 = run(sch(matrix(0, 3, 3))),
  schur_nilpotent3 = run(sch(M(0, 1, 0, 0, 0, 1, 0, 0, 0))),
  schur_singular = run(sch(S2)),
  lu_singular = run(lud(S2)),
  lu_zero = run(lud(Z2)),
  lu_one = run(lud(one1)),
  lu_singular3 = run(lud(S3)))
cat(toJSON(out, auto_unbox = TRUE, digits = NA), "\n")
