suppressMessages(library(quantreg))
d <- data.frame(g = c("drug3","drug","drug3","drug3","drug","drug","drug","placebo","drug2","drug2","placebo","drug2","placebo","drug"),
  y = c(28.4,29.6,33,32.1,24.2,23.5,19.6,19.5,29.9,22.2,21.8,31.1,21.3,21.7))
for (s in c(0, 100, -100)) { cat("2400000058p, y +", s, "\n"); d$z <- d$y + s; print(suppressWarnings(summary(rq(z ~ g, data = d, tau = .75), se = "rank"))$coefficients[-1, ]) }
cat("the levels in another order of the reference (drug3 first), minus drug\n"); d$h <- relevel(factor(d$g), "drug3"); print(suppressWarnings(summary(rq(y ~ h, data = d, tau = .75), se = "rank"))$coefficients)
set.seed(1); e <- data.frame(x = round(rnorm(20), 3)); e$y <- round(2 + e$x + rnorm(20), 3)
for (s in c(0, 100, -100)) { cat("y ~ x, no ties, y +", s, "\n"); e$z <- e$y + s; print(summary(rq(z ~ x, data = e, tau = .5), se = "rank")$coefficients[2, ]) }
n <- 0; m <- 0
for (i in 1:400) { k <- sample(8:40, 1); e <- data.frame(x = rnorm(k)); e$y <- e$x + rnorm(k); a <- try(suppressWarnings(summary(rq(I(y + 100) ~ x, data = e), se = "rank")$coefficients[2, 2:3]), TRUE); b <- try(suppressWarnings(summary(rq(I(y - 100) ~ x, data = e), se = "rank")$coefficients[2, 2:3]), TRUE)
  if (is.numeric(a) && is.numeric(b)) { n <- n + 1; m <- m + (max(abs(a - b)) > 1e-6 * (1 + max(abs(a)))) } }
cat("y + 100 against y - 100, tau 0.5, one x, no ties: intervals of the slope that differ", m, "of", n, "\n"); cat(R.version.string, as.character(packageVersion("quantreg")), "\n")
