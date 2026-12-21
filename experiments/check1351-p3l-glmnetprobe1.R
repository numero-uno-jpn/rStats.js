# 1.35.1 P3 (p3l): what glmnet, cv.glmnet, coef and predict take (the levels of the factors of
# briefs/check-1.35.1/factors/regression.json: negative, 0, fractional and large values of alpha, nlambda,
# lambda.min.ratio, dfmax, pmax, maxit, thresh, the limits, glmnet.control's fdev and devmax; predict's s and types;
# cv.glmnet's type.measure by family), to write the error levels and the forbidden combinations of the arrays.
# Public calls and their printed results only.
suppressPackageStartupMessages(library(glmnet))
set.seed(13510694)
n <- 30
x <- matrix(round(rnorm(n * 3), 3), n, 3)
y <- round(1 + x %*% c(1, -0.5, 0) + rnorm(n), 3)[, 1]
yb <- as.numeric(x[, 1] + rnorm(n) > 0)
show <- function(label, expr) {
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { cat(label, "WARN:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }),
    error = function(e) paste("ERROR:", conditionMessage(e)))
  if (is.character(r)) cat(label, r, "\n")
  else if (inherits(r, "glmnet")) cat(label, ": nlambda", length(r$lambda), "lambda1", formatC(r$lambda[1], digits = 8), "last", formatC(tail(r$lambda, 1), digits = 8), "df", paste(r$df, collapse = ","), "a0.last", formatC(tail(as.numeric(r$a0), 1), digits = 8), "beta.last", paste(formatC(as.numeric(as.matrix(r$beta)[, ncol(r$beta)]), digits = 6), collapse = ","), "jerr", r$jerr, "\n")
  else cat(label, ":", paste(formatC(as.numeric(unlist(r)), digits = 8), collapse = " ")[1], "\n")
}
for (v in c(-1, 0, 0.5, 2)) show(paste("alpha", v), glmnet(x, y, alpha = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("nlambda", v), glmnet(x, y, nlambda = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("lambda.min.ratio", v), glmnet(x, y, lambda.min.ratio = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("dfmax", v), glmnet(x, y, dfmax = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("pmax", v), glmnet(x, y, pmax = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("maxit", v), glmnet(x, y, maxit = v))
for (v in c(1e-10, 1e-4, 0, -1)) show(paste("thresh", v), glmnet(x, y, thresh = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("lower.limits", v), glmnet(x, y, lower.limits = v))
for (v in c(-1, 0, 0.5, 2)) show(paste("upper.limits", v), glmnet(x, y, upper.limits = v))
for (v in c(-1, 0, 0.5, 2)) { glmnet.control(fdev = v); show(paste("fdev", v), glmnet(x, y)); glmnet.control(factory = TRUE) }
for (v in c(-1, 0, 0.5, 2)) { glmnet.control(devmax = v); show(paste("devmax", v), glmnet(x, y)); glmnet.control(factory = TRUE) }
show("intercept FALSE", glmnet(x, y, intercept = FALSE))
show("standardize FALSE", glmnet(x, y, standardize = FALSE))
show("type.multinomial gaussian", glmnet(x, y, type.multinomial = "grouped"))
show("lambda given increasing", glmnet(x, y, lambda = c(0.01, 0.1, 0.5)))
show("lambda given negative", glmnet(x, y, lambda = c(0.5, -0.1)))
show("penalty.factor 0,1,1", glmnet(x, y, penalty.factor = c(0, 1, 1)))
show("penalty.factor all 0", glmnet(x, y, penalty.factor = c(0, 0, 0)))
show("weights with 0", glmnet(x, y, weights = c(0, rep(1, n - 1))))
show("weights 1e8", glmnet(x, y, weights = c(1e8, rep(1, n - 1))))
show("NA in x", { x2 <- x; x2[1, 1] <- NA; glmnet(x2, y) })
show("NA in y", { y2 <- y; y2[1] <- NA; glmnet(x, y2) })
show("constant y", glmnet(x, rep(1.5, n)))
show("constant x1", { x2 <- x; x2[, 1] <- 2; glmnet(x2, y) })
show("n 1", glmnet(x[1, , drop = FALSE], y[1]))
show("n 2", glmnet(x[1:2, ], y[1:2]))
show("binomial few", glmnet(x[1:5, ], yb[1:5], family = "binomial"))
show("binomial one class", glmnet(x, rep(1, n), family = "binomial"))
show("poisson", glmnet(x, rpois(n, 2), family = "poisson"))
show("poisson negative y", glmnet(x, y, family = "poisson"))
show("multinomial", glmnet(x, sample(c("a", "b", "c"), n, TRUE), family = "multinomial"))
f <- glmnet(x, y)
for (v in c(-1, 0, 0.5, 2)) show(paste("predict s", v), predict(f, newx = x[1:2, ], s = v))
for (t in c("class", "link", "nonzero", "response")) show(paste("predict type", t), predict(f, newx = x[1:2, ], s = 0.1, type = t))
fb <- glmnet(x, yb, family = "binomial")
for (t in c("class", "link", "nonzero", "response")) show(paste("binomial predict type", t), predict(fb, newx = x[1:2, ], s = 0.05, type = t))
show("predict offset on a fit without", predict(f, newx = x[1:2, ], s = 0.1, newoffset = c(1, 2)))
show("coef s 2", coef(f, s = 2))
show("coef s -1", coef(f, s = -1))
foldid <- rep(1:5, length.out = n)
for (m in c("auc", "class", "deviance", "mae", "mse")) show(paste("cv gaussian", m), cv.glmnet(x, y, foldid = foldid, type.measure = m)$cvm)
for (m in c("auc", "class", "deviance", "mae", "mse")) show(paste("cv binomial", m), cv.glmnet(x, yb, foldid = foldid, family = "binomial", type.measure = m)$cvm)
show("cv grouped FALSE", cv.glmnet(x, y, foldid = foldid, grouped = FALSE)$cvm)
show("cv foldid 3 folds", cv.glmnet(x, y, foldid = rep(1:3, length.out = n))$cvm)
show("cv foldid 2 folds", cv.glmnet(x, y, foldid = rep(1:2, length.out = n))$cvm)
