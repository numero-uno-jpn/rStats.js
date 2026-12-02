# check134-C-mv.R: which warnings R gives in the multivariate fits that rStats.js has (1.34.0, group C: warnings in
# every result): cancor, princomp (and its summary), sammon, isoMDS (MASS), ca and mjca (ca), summary.manova, on
# ordinary and designed data (collinear and constant columns, few rows, duplicated points, distances of zero, a
# sparse table), and the summaries of nnet's multinom, betareg and AER's tobit on fits whose standard errors are NaN.
# Output: JSON on stdout (each call's warnings, or its error). Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
suppressPackageStartupMessages({ library(MASS); library(ca); library(nnet); library(betareg); library(AER) })
out <- list(R = R.version.string)
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers({ expr; list(ok = TRUE) },
                                    warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") }),
                error = function(e) list(error = conditionMessage(e)))
  r$warnings <- I(unique(w))
  r
}
X <- as.matrix(iris[, 1:4]); Y <- as.matrix(mtcars[1:30, c("mpg", "hp")])
res <- list()
res$cancor <- grab(cancor(X[1:30, 1:2], Y))
res$cancor_collinear <- grab(cancor(cbind(X[1:30, 1:2], X[1:30, 1] * 2), Y))
res$cancor_small <- grab(cancor(X[1:3, 1:2], Y[1:3, ]))
res$cancor_const <- grab(cancor(cbind(X[1:30, 1], 1), Y))
res$princomp <- grab(princomp(X))
res$princomp_cor <- grab(princomp(X, cor = TRUE))
res$princomp_const <- grab(princomp(cbind(X[, 1:2], 1)))
res$princomp_const_cor <- grab(princomp(cbind(X[, 1:2], 1), cor = TRUE))
res$princomp_collinear <- grab(princomp(cbind(X[, 1:2], X[, 1] + X[, 2])))
res$princomp_summary <- grab(summary(princomp(X)))
res$princomp_fewrows <- grab(princomp(X[1:3, ]))
D <- dist(X[1:30, ])
res$sammon <- grab(sammon(D, trace = FALSE))
res$sammon_dup <- grab(sammon(dist(rbind(X[1:10, ], X[1, ])), trace = FALSE))
res$sammon_k1 <- grab(sammon(D, k = 1, trace = FALSE))
res$sammon_maxit <- grab(sammon(D, niter = 2, trace = FALSE))
res$isoMDS <- grab(isoMDS(D, trace = FALSE))
res$isoMDS_dup <- grab(isoMDS(dist(rbind(X[1:10, ], X[1, ])), trace = FALSE))
res$isoMDS_maxit <- grab(isoMDS(D, maxit = 2, trace = FALSE))
res$isoMDS_k1 <- grab(isoMDS(D, k = 1, trace = FALSE))
tab <- matrix(c(10, 5, 3, 2, 8, 6, 1, 4, 9, 7, 2, 3), 4)
res$ca <- grab(ca(tab))
res$ca_summary <- grab(summary(ca(tab)))
res$ca_sparse <- grab(ca(matrix(c(10, 0, 0, 0, 8, 0, 0, 0, 9), 3)))
res$ca_rank1 <- grab(ca(matrix(c(1, 2, 2, 4), 2)))
df <- data.frame(a = c("x", "y", "x", "z", "y", "x"), b = c("p", "q", "p", "q", "q", "p"), c = c("u", "u", "v", "v", "u", "v"))
for (lam in c("adjusted", "indicator", "Burt", "JCA")) res[[paste("mjca", lam, sep = "_")]] <- grab(mjca(df, lambda = lam))
fit <- manova(cbind(Sepal.Length, Sepal.Width, Petal.Length) ~ Species, data = iris)
for (te in c("Pillai", "Wilks", "Hotelling-Lawley", "Roy")) res[[paste("manova", te, sep = "_")]] <- grab(summary(fit, test = te))
fit2 <- manova(cbind(Sepal.Length, Sepal.Width, Petal.Length) ~ Species, data = iris[c(1:3, 51:53, 101:103), ])
res$manova_small <- grab(summary(fit2))
# summaries of fits with a separated or degenerate design
dm <- data.frame(y = factor(c("a", "a", "b", "b", "c", "c", "a", "b")), x = c(1, 2, 3, 4, 5, 6, 1.5, 3.5))
res$multinom_sep <- grab({ m <- multinom(y ~ x, data = dm, trace = FALSE); summary(m) })
res$multinom_sep_fit <- grab(multinom(y ~ x, data = dm, trace = FALSE))
res$multinom_ok <- grab({ m <- multinom(Species ~ Sepal.Length, data = iris, trace = FALSE); summary(m); confint(m); vcov(m) })
res$multinom_anova <- grab({ m0 <- multinom(Species ~ 1, data = iris, trace = FALSE); m1 <- multinom(Species ~ Sepal.Length, data = iris, trace = FALSE); anova(m0, m1) })
db <- data.frame(y = c(0.21, 0.35, 0.3, 0.52, 0.48, 0.66, 0.6, 0.81), x = 1:8)
res$betareg_summary <- grab({ b <- betareg(y ~ x, data = db); summary(b); confint(b) })
dt <- data.frame(y = c(0, 0, 1.2, 0.4, 2.5, 0, 3.1, 1.8), x = c(1, 2, 3, 2, 5, 1, 6, 4))
res$tobit_summary <- grab({ t <- tobit(y ~ x, data = dt); summary(t) })
res$tobit_allcens <- grab({ t <- tobit(y ~ x, data = data.frame(y = c(0, 0, 0, 0.5, 0, 0), x = 1:6)); summary(t) })
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
