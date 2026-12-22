# oracle-platform: amd64
source("/oracle/_anova.R")
suppressPackageStartupMessages(library(pROC))

# pROC's ci.se, ci.sp, ci.thresholds and coords(input = "specificity" / "sensitivity") (fixture rocCi; 1.48.0 B2,
# experiments/w148/b2/01 to 03). set.seed(seed) right before the ci function; `next` = runif(1) after it.
#   kind: "se", "sp", "th", "coords". Arguments: controls, cases, direction, x (the specificities, sensitivities,
#   thresholds or coords' x), input (coords), confLevel, bootN, bootStratified, bestMethod, bestWeights, seed.
#   Expected: ci (se, sp: one [lower, median, upper] per x; th: sp and se), or coords' columns; errors as {"error": message}.
set.seed(20261222)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
d1 <- list(controls = round(rnorm(40), 2), cases = round(rnorm(30, 1.2, 1.3), 2))
d2 <- list(controls = c(1, 2, 2, 3, 5, 7, 4, 3), cases = c(2, 4, 5, 5, 8, 9, 10, 6))
d3 <- list(controls = round(rnorm(25), 1), cases = round(rnorm(12, 0.8), 1))
add(kind = "se", controls = d2$controls, cases = d2$cases, x = c(0.2, 0.5, 0.8), bootN = 20, seed = 1)
add(kind = "se", controls = d2$controls, cases = d2$cases, bootN = 20, bootStratified = FALSE, seed = 3)
add(kind = "se", controls = d2$controls, cases = d2$cases, x = c(0, 0.125, 1), bootN = 15, confLevel = 0.8, seed = 2)
add(kind = "se", controls = d1$controls, cases = d1$cases, bootN = 100, seed = 4)
add(kind = "se", controls = -d1$controls, cases = -d1$cases, direction = ">", x = c(0.3, 0.6, 0.9), bootN = 60, seed = 5)
add(kind = "se", controls = d3$controls, cases = d3$cases, x = 0.95, bootN = 50, bootStratified = FALSE, seed = 6)
add(kind = "se", controls = d2$controls, cases = d2$cases, x = 2, bootN = 15, seed = 2)
add(kind = "se", controls = c(1, 2, 3), cases = c(4, 5, 6), bootN = 10, seed = 2)
add(kind = "se", controls = c(1, 2, 3), cases = c(2, 4), x = 0.5, bootN = 100, bootStratified = FALSE, seed = 15)
add(kind = "sp", controls = d2$controls, cases = d2$cases, x = c(0.2, 0.5, 0.8), bootN = 20, seed = 1)
add(kind = "sp", controls = d1$controls, cases = d1$cases, bootN = 100, seed = 4, confLevel = 0.9)
add(kind = "sp", controls = -d1$controls, cases = -d1$cases, direction = ">", x = c(0.3, 0.6), bootN = 60, seed = 5)
add(kind = "sp", controls = d3$controls, cases = d3$cases, x = c(0.5), bootN = 50, bootStratified = FALSE, seed = 6)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = c(3.5, 4.5), bootN = 20, seed = 1)
add(kind = "th", controls = d2$controls, cases = d2$cases, bootN = 20, seed = 1)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = "all", bootN = 10, seed = 1)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = "best", bootN = 15, bestMethod = "closest.topleft", seed = 1)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = "best", bootN = 15, bestWeights = c(2, 0.3), seed = 1)
add(kind = "th", controls = d1$controls, cases = d1$cases, bootN = 60, seed = 7)
add(kind = "th", controls = d1$controls, cases = d1$cases, x = "best", bootN = 60, seed = 7)
add(kind = "th", controls = -d1$controls, cases = -d1$cases, direction = ">", bootN = 60, seed = 8)
add(kind = "th", controls = -d1$controls, cases = -d1$cases, direction = ">", x = c(-1, -0.2), bootN = 60, seed = 8, bootStratified = FALSE)
add(kind = "th", controls = d3$controls, cases = d3$cases, x = c(0, 20), bootN = 30, confLevel = 0.9, seed = 9)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = c(3.5, NA), bootN = 10, seed = 1)
add(kind = "th", controls = d2$controls, cases = d2$cases, x = "foo", bootN = 10, seed = 1)
add(kind = "th", controls = c(1, 2, 3), cases = c(4, 5, 6), bootN = 10, seed = 1)
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = c(0, 0.125, 0.375, 0.5, 0.6, 0.875, 1), input = "specificity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = c(0, 0.125, 0.3, 0.375, 0.5, 0.8, 0.875, 1), input = "sensitivity")
add(kind = "coords", controls = -d2$controls, cases = -d2$cases, direction = ">", x = c(0, 0.3, 0.875, 1), input = "specificity")
add(kind = "coords", controls = -d2$controls, cases = -d2$cases, direction = ">", x = c(0, 0.3, 0.5, 1), input = "sensitivity")
add(kind = "coords", controls = d1$controls, cases = d1$cases, x = c(0.05, 0.33, 0.5, 0.91), input = "specificity")
add(kind = "coords", controls = d1$controls, cases = d1$cases, x = c(0.05, 0.33, 0.5, 0.91), input = "sensitivity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = 1.1, input = "sensitivity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = -0.1, input = "specificity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = "all", input = "specificity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = "best", input = "sensitivity")
add(kind = "coords", controls = d2$controls, cases = d2$cases, x = 0.5, input = "bad")
add(kind = "cc", controls = d2$controls, cases = d2$cases, x = c(0.3, 0.875, 1), input = "specificity", bootN = 20, seed = 1)
add(kind = "cc", controls = d1$controls, cases = d1$cases, x = c(0.3, 0.8), input = "sensitivity", ret = c("threshold", "specificity", "sensitivity", "accuracy", "npv"), bootN = 40, seed = 2)
add(kind = "cc", controls = d1$controls, cases = d1$cases, x = c(0.5), input = "specificity", ret = c("sensitivity", "youden"), bootN = 40, seed = 3, bootStratified = FALSE)
add(kind = "cc", controls = d2$controls, cases = d2$cases, x = 1.5, input = "specificity", bootN = 10, seed = 1)
p1 <- list(controls = round(rgamma(30, 3, 1), 2) + 0.1, cases = round(rgamma(25, 4.5, 1), 2) + 0.1)
k1 <- list(controls = rpois(30, 2), cases = rpois(25, 3.5))
for (dn in c("normal", "logistic", "lognormal", "exponential", "gamma", "weibull", "cauchy")) {
  add(kind = "smooth", controls = p1$controls, cases = p1$cases, n = 40, density = dn)
}
add(kind = "smooth", controls = d2$controls, cases = d2$cases, n = 6, density = "normal")
add(kind = "smooth", controls = d2$controls, cases = d2$cases, n = 512, density = "logistic")
add(kind = "smooth", controls = d1$controls, cases = d1$cases, n = 100, density = "normal")
add(kind = "smooth", controls = d1$controls, cases = d1$cases, n = 100, density = "cauchy")
add(kind = "smooth", controls = -p1$controls, cases = -p1$cases, direction = ">", n = 30, density = "normal")
add(kind = "smooth", controls = p1$controls, cases = p1$cases, n = 30, densityControls = "gamma", densityCases = "weibull")
add(kind = "smooth", controls = k1$controls, cases = k1$cases, n = 30, density = "poisson")
add(kind = "smooth", controls = k1$controls, cases = k1$cases, n = 21, density = "geometric")
add(kind = "smooth", controls = k1$controls, cases = k1$cases, n = 20, density = "normal")
add(kind = "smooth", controls = c(1, 2, 3), cases = c(2, 2, 2), n = 10, density = "normal")
add(kind = "smooth", controls = d1$controls, cases = d1$cases, n = 20, density = "lognormal")
write_htest_fixture("rocCi", cases, function(a) {
  r <- call_with(roc, list(controls = a$controls, cases = a$cases, direction = a$direction, quiet = TRUE))
  x <- if (is.character(a$x)) a$x else unclass(a$x)
  cl <- function(m) lapply(seq_len(nrow(m)), function(i) I(num2str(unname(m[i, ]))))
  if (a$kind == "coords") {
    allret <- c("threshold", "specificity", "sensitivity", "accuracy", "tn", "tp", "fn", "fp", "npv", "ppv", "fpr", "lr_pos", "lr_neg", "youden", "closest.topleft")
    cc <- coords(r, x, input = a$input, ret = allret, transpose = FALSE)
    return(lapply(as.list(cc), function(v) I(num2str(unname(v)))))
  }
  if (a$kind == "smooth") {
    s <- call_with(smooth, list(roc = r, method = "fitdistr", n = a$n, density = a$density, density.controls = a$densityControls,
                                density.cases = a$densityCases))
    return(list(se = I(num2str(s$sensitivities)), sp = I(num2str(s$specificities)), auc = num2str(as.numeric(auc(s)))))
  }
  if (a$kind == "cc") {
    set.seed(a$seed)
    ci <- call_with(ci.coords, list(roc = r, x = x, input = a$input, ret = a$ret, boot.n = a$bootN, boot.stratified = a$bootStratified))
    nxt <- runif(1)
    return(list(ret = I(names(ci)), ci = lapply(ci, function(m) lapply(seq_len(nrow(m)), function(i) I(num2str(unname(m[i, ]))))), `next` = num2str(nxt)))
  }
  set.seed(a$seed)
  ci <- switch(a$kind,
    se = call_with(ci.se, list(roc = r, specificities = x, conf.level = a$confLevel, boot.n = a$bootN, boot.stratified = a$bootStratified)),
    sp = call_with(ci.sp, list(roc = r, sensitivities = x, conf.level = a$confLevel, boot.n = a$bootN, boot.stratified = a$bootStratified)),
    th = call_with(ci.thresholds, list(roc = r, thresholds = x, best.method = a$bestMethod, best.weights = a$bestWeights,
                                       conf.level = a$confLevel, boot.n = a$bootN, boot.stratified = a$bootStratified)))
  nxt <- runif(1)
  if (a$kind == "th") {
    list(thresholds = I(num2str(as.numeric(rownames(ci$specificity)))), sp = cl(ci$specificity), se = cl(ci$sensitivity), `next` = num2str(nxt))
  } else list(ci = cl(unclass(ci)), `next` = num2str(nxt))
}, warnings = TRUE)
