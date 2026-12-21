# 1.34.0 X3 (experiments/check134-X3-log.md): multivariate and smoothing functions on degenerate data: a constant
# column, fewer rows than columns, one row, identical points, a group of one, constant within groups, as many centres
# as points, a singular covariance, all weight on one row; smoothing with few distinct x, a constant x or y, one point,
# a bandwidth narrower than the spacing, a window wider than the series. Each call records R's value, its warnings, or
# its error (time limit 60 s; what the functions print goes to stderr). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(MASS); library(splines) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
a <- c(1.2, 2.3, 3.1, 4.8, 5.0, 6.7)
b <- c(2.0, 1.1, 3.9, 3.2, 6.1, 5.5)
cc <- c(0.5, 0.9, 0.2, 1.4, 1.1, 0.7)
M <- cbind(a, b, cc)
Mc <- cbind(a, b, 5)
g <- c("x", "x", "x", "y", "y", "y")
out <- list(version = R.version.string)
out$mv <- list(
  prcomp_const_scale = run(prcomp(Mc, scale. = TRUE)$sdev),
  prcomp_const = run(prcomp(Mc)$sdev),
  prcomp_one_row = run(prcomp(M[1, , drop = FALSE])$sdev),
  prcomp_two_rows = run(prcomp(M[1:2, ])$sdev),
  princomp_n_lt_p = run(unname(princomp(M[1:2, ])$sdev)),
  princomp_const = run(unname(princomp(Mc)$sdev)),
  princomp_const_cor = run(unname(princomp(Mc, cor = TRUE)$sdev)),
  cancor_const = run(cancor(Mc, cbind(cc, a + b))$cor),
  cancor_n3 = run(cancor(M[1:3, 1:2], cbind(cc[1:3], b[1:3]))$cor),
  lda_const_within = run({ f <- lda(cbind(c(1, 1, 1, 2, 2, 2), a), g); list(svd = f$svd, scaling = as.vector(f$scaling)) }),
  lda_group_one = run({ f <- lda(M[, 1:2], c("x", "x", "x", "y", "y", "z")); list(svd = f$svd, means = as.vector(f$means)) }),
  lda_identical_groups = run({ f <- lda(cbind(c(1, 2, 3, 1, 2, 3), c(3, 1, 2, 3, 1, 2)), g); list(svd = f$svd) }),
  kmeans_more_than_distinct = run(kmeans(cbind(c(1, 1, 1, 5, 5, 5)), centers = 3)$cluster),
  kmeans_k1 = run({ k <- kmeans(M, centers = 1); list(withinss = k$withinss, centers = as.vector(k$centers)) }),
  hclust_two = run({ h <- hclust(dist(M[1:2, ])); list(merge = as.vector(h$merge), height = h$height, order = h$order) }),
  hclust_equal = run({ h <- hclust(as.dist(matrix(1, 4, 4) - diag(4))); list(merge = as.vector(h$merge), height = h$height, order = h$order) }),
  hclust_identical = run({ h <- hclust(dist(rbind(c(1, 1), c(1, 1), c(1, 1)))); list(merge = as.vector(h$merge), height = h$height) }),
  cmdscale_identical = run({ r <- cmdscale(dist(rbind(c(1, 1), c(1, 1), c(1, 1))), k = 2, eig = TRUE); list(points = as.vector(r$points), eig = r$eig) }),
  cmdscale_collinear = run({ r <- cmdscale(dist(cbind(1:4, 2 * (1:4))), k = 2, eig = TRUE); list(eig = r$eig, GOF = r$GOF) }),
  factanal_const = run(factanal(cbind(M, a + 0.1 * b, b - cc, 5), factors = 1)$uniquenesses),
  mahalanobis_singular = run(mahalanobis(M[, 1:2], c(3, 3), matrix(c(1, 1, 1, 1), 2))),
  cov2cor_zero = run(as.vector(cov2cor(matrix(c(2, 0, 0, 0), 2)))),
  covwt_one = run({ r <- cov.wt(M, wt = c(1, 0, 0, 0, 0, 0)); list(cov = as.vector(r$cov), center = r$center) }),
  covwt_one_ml = run({ r <- cov.wt(M, wt = c(1, 0, 0, 0, 0, 0), method = "ML"); list(cov = as.vector(r$cov), center = r$center) }),
  isomds_identical = run(isoMDS(dist(rbind(c(1, 1), c(1, 1), c(2, 3), c(4, 1))), trace = FALSE)$stress))
xs <- c(1, 2, 3, 4, 5, 6, 7, 8)
ys <- c(2.1, 2.9, 4.2, 3.8, 5.5, 6.1, 5.9, 7.4)
out$smooth <- list(
  sspline_3unique = run(smooth.spline(c(1, 1, 2, 2, 3, 3), ys[1:6])$df),
  sspline_4unique = run({ s <- smooth.spline(c(1, 2, 3, 4), ys[1:4]); list(df = s$df, y = s$y) }),
  sspline_const_y = run({ s <- smooth.spline(xs, rep(3, 8)); list(df = s$df, y = s$y) }),
  loess_small = run(fitted(loess(y ~ x, data.frame(x = xs[1:4], y = ys[1:4])))),
  loess_const_y = run(fitted(loess(y ~ x, data.frame(x = xs, y = rep(3, 8))))),
  loess_const_x = run(fitted(loess(y ~ x, data.frame(x = rep(2, 8), y = ys)))),
  lowess_one = run(lowess(1, 2)$y),
  lowess_const_x = run(lowess(rep(1, 5), ys[1:5])$y),
  lowess_const_y = run(lowess(xs, rep(3, 8))$y),
  supsmu_small = run(supsmu(xs[1:3], ys[1:3])$y),
  supsmu_const_x = run(supsmu(rep(1, 8), ys)$y),
  isoreg_const = run(isoreg(xs, rep(3, 8))$yf),
  ksmooth_narrow = run(ksmooth(xs, ys, "normal", bandwidth = 0.01, x.points = c(1, 1.5, 2))$y),
  ksmooth_box_narrow = run(ksmooth(xs, ys, "box", bandwidth = 0.5, x.points = c(1, 1.5, 2))$y),
  runmed_k_gt_n = run(runmed(ys[1:5], 7)),
  runmed_k_eq_n = run(runmed(ys[1:5], 5)),
  smooth_const = run(as.vector(smooth(rep(3, 8)))),
  smooth_short = run(as.vector(smooth(c(1, 5, 2)))),
  smoothends_short = run(smoothEnds(c(1, 5, 2), k = 5)),
  interp_two = run(predict(interpSpline(c(1, 2), c(3, 4)), c(1, 1.5, 2))$y),
  interp_const = run(predict(interpSpline(xs[1:4], rep(3, 4)), c(1, 2.5, 4))$y))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
