# oracle-memory: 1g
source("/oracle/_htest.R")

# Regression-based and repeated-measures limits of agreement (fixture loaMore, 1.35.0): no R package of the reference
# image implements them, so the expected values are the papers' formulas evaluated with R's lm and aov (Bland and
# Altman 1999, section 3.2 and section 5; Bland and Altman 2007). See oracle/methodcomparison-behaviour.md, section
# 1.3 (1.35.0).
#
# Arguments: fn ("regression", "repeated"), x, y, and where given subject, ySubject, trueValue, two, mode.
# Expected:
#   regression  bias [b0, b1] (lm(D ~ A)), absResidual [c0, c1] (lm(abs(residuals) ~ A)), lower and upper limits at
#               the pairs' means (b0 + b1 A -+ two sqrt(pi/2)(c0 + c1 A)), n
#   repeated    varying: meanDiff (mean of the pairs' differences), between (MSB - MSW)/m0 from aov(d ~ subject) (not
#               truncated), within (MSW), m0, sd (with between truncated at 0), limits, subjects, n; also lme4's REML
#               components of lmer(d ~ 1 + (1 | subject)) for comparison (equal to the ANOVA ones for balanced data
#               with a positive between variance)
#               constant: meanDiff (mean of the subjects' differences of means), meanDiffs (their variance),
#               withinX, withinY (aov residual mean squares), the factors 1 - mean(1/m), sd, limits

suppressPackageStartupMessages(library(lme4))

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)

# regression-based limits
x1 <- c(10.2, 12.9, 15.1, 20.4, 22.8, 30.1, 35.5, 41.0, 48.3, 55.2)
y1 <- c(10.0, 13.5, 14.2, 21.9, 21.0, 32.6, 33.0, 44.8, 44.9, 60.1)
tru <- exp(runif(40, 1, 4)); x2 <- round(tru * exp(rnorm(40, 0, 0.05)), 2); y2 <- round(1.05 * tru * exp(rnorm(40, 0, 0.08)), 2)
add(fn = "regression", x = x1, y = y1)
add(fn = "regression", x = x1, y = y1, mode = 2)
add(fn = "regression", x = x1, y = y1, two = 2)
add(fn = "regression", x = x2, y = y2)
add(fn = "regression", x = c(x1, NA), y = c(y1, 3))
add(fn = "regression", x = c(1, 2, 3), y = c(1.1, 1.9, 3.3))
# repeated measurements, true value varying (pairs)
subj <- c(1, 1, 1, 2, 2, 3, 3, 3, 4, 4)
xa <- c(5.2, 5.6, 5.1, 7.9, 8.4, 6.1, 6.5, 6.0, 9.2, 9.0); ya <- c(5.0, 5.9, 5.4, 7.2, 7.8, 6.3, 6.1, 5.6, 8.8, 9.1)
s20 <- rep(1:20, times = sample(1:5, 20, replace = TRUE)); lev <- rnorm(20, 50, 10)[s20] + rnorm(length(s20), 0, 3)
xb <- round(lev + rnorm(20, 0, 1)[s20] + rnorm(length(s20), 0, 1.5), 1); yb <- round(lev + rnorm(length(s20), 0.5, 1.5), 1)
bal <- rep(1:8, each = 3); levb <- rnorm(8, 20, 4)[bal]
xc <- round(levb + rnorm(8, 0, 0.8)[bal] + rnorm(24, 0, 0.5), 2); yc <- round(levb + rnorm(24, 0, 0.5), 2)
xn <- c(1.0, 1.4, 2.0, 2.6, 3.0, 3.1); yn <- c(1.2, 1.1, 2.3, 2.2, 2.7, 3.5); sn <- c(1, 1, 2, 2, 3, 3)   # MSB < MSW
add(fn = "repeated", x = xa, y = ya, subject = subj)
add(fn = "repeated", x = xa, y = ya, subject = subj, mode = 2, two = 2)
add(fn = "repeated", x = xb, y = yb, subject = s20)
add(fn = "repeated", x = xc, y = yc, subject = bal)
add(fn = "repeated", x = xn, y = yn, subject = sn)
add(fn = "repeated", x = c(xa, NA), y = c(ya, 4), subject = c(subj, 4))
# true value constant (replicates not paired; numbers may differ)
sx <- rep(1:12, times = sample(2:4, 12, replace = TRUE)); sy <- rep(1:12, times = sample(1:3, 12, replace = TRUE))
lv <- rnorm(12, 100, 15)
xd <- round(lv[sx] + rnorm(length(sx), 0, 4), 1); yd <- round(lv[sy] + 2 + rnorm(length(sy), 0, 6), 1)
add(fn = "repeated", trueValue = "constant", x = xd, y = yd, subject = sx, ySubject = sy)
add(fn = "repeated", trueValue = "constant", x = xd, y = yd, subject = sx, ySubject = sy, mode = 2)
add(fn = "repeated", trueValue = "constant", x = xc, y = yc, subject = bal)
add(fn = "repeated", trueValue = "constant", x = xd, y = round(lv + 1 + rnorm(12, 0, 5), 1), subject = sx, ySubject = 1:12)

regression <- function(a) {
  two <- if (is.null(a$two)) 1.96 else a$two; mode <- if (is.null(a$mode)) 1 else a$mode
  ok <- !is.na(a$x) & !is.na(a$y)
  x <- a$x[ok]; y <- a$y[ok]
  A <- (x + y) / 2; D <- if (mode == 1) x - y else y - x
  f1 <- lm(D ~ A); b <- unname(coef(f1))
  f2 <- lm(abs(residuals(f1)) ~ A); cc <- unname(coef(f2))
  s <- sqrt(pi / 2) * (cc[1] + cc[2] * A)
  list(bias = I(num2str(b)), absResidual = I(num2str(cc)), lowerLimit = I(num2str(b[1] + b[2] * A - two * s)),
       upperLimit = I(num2str(b[1] + b[2] * A + two * s)), n = num2str(length(A)))
}

repeated <- function(a) {
  two <- if (is.null(a$two)) 1.96 else a$two; mode <- if (is.null(a$mode)) 1 else a$mode
  sg <- if (mode == 1) 1 else -1
  tv <- if (is.null(a$trueValue)) "varying" else a$trueValue
  if (tv == "varying") {
    ok <- !is.na(a$x) & !is.na(a$y)
    d <- sg * (a$x[ok] - a$y[ok]); s <- factor(a$subject[ok], levels = unique(a$subject[ok]))
    tab <- summary(aov(d ~ s))[[1]]
    msb <- tab[1, "Mean Sq"]; msw <- tab[2, "Mean Sq"]
    m <- as.vector(table(s)); N <- sum(m); n <- length(m)
    m0 <- (N^2 - sum(m^2)) / ((n - 1) * N)
    between <- (msb - msw) / m0
    sdv <- sqrt(max(between, 0) + msw); md <- mean(d)
    fit <- suppressMessages(lmer(d ~ 1 + (1 | s), REML = TRUE))
    vc <- as.data.frame(VarCorr(fit))$vcov
    return(list(meanDiff = num2str(md), between = num2str(between), within = num2str(msw), m0 = num2str(m0),
                sd = num2str(sdv), lowerLimit = num2str(md - two * sdv), upperLimit = num2str(md + two * sdv),
                subjects = num2str(n), n = num2str(N), lme4 = I(num2str(vc))))
  }
  ys <- if (is.null(a$ySubject)) a$subject else a$ySubject
  sx <- factor(a$subject, levels = unique(a$subject)); sy <- factor(ys, levels = levels(sx))
  mx <- tapply(a$x, sx, mean); my <- tapply(a$y, sy, mean)
  dbar <- sg * (mx - my)
  wmx <- if (length(a$x) > nlevels(sx)) summary(aov(a$x ~ sx))[[1]][2, "Mean Sq"] else 0
  wmy <- if (length(a$y) > nlevels(sy)) summary(aov(a$y ~ sy))[[1]][2, "Mean Sq"] else 0
  fx <- 1 - mean(1 / as.vector(table(sx))); fy <- 1 - mean(1 / as.vector(table(sy)))
  sdv <- sqrt(var(dbar) + fx * wmx + fy * wmy); md <- mean(dbar)
  list(meanDiff = num2str(md), meanDiffs = num2str(var(dbar)), withinX = num2str(wmx), withinY = num2str(wmy),
       fx = num2str(fx), fy = num2str(fy), sd = num2str(sdv), lowerLimit = num2str(md - two * sdv),
       upperLimit = num2str(md + two * sdv), subjects = num2str(nlevels(sx)))
}

write_htest_fixture("loaMore", cases, function(a) if (a$fn == "regression") regression(a) else repeated(a))
