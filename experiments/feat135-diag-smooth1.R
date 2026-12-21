# 1.35.0 pROC smooth (experiments/feat135-diag-log.md): the binormal and density smoothing against candidates
# written here from the help page and the papers (Hanley 1988; Zou, Hall and Shapiro 1997).
suppressPackageStartupMessages(library(pROC))
options(digits = 17)
set.seed(2)
ctrl <- round(rnorm(40), 1); cas <- round(rnorm(30, 1.2, 1.3), 1)
r <- roc(controls = ctrl, cases = cas, quiet = TRUE)
s <- smooth(r)
cat("names:", names(s), "\n"); print(coef(s$model)); cat("n points:", length(s$sensitivities), "\n")
print(head(cbind(s$sensitivities, s$specificities), 4)); print(tail(cbind(s$sensitivities, s$specificities), 4))
cat("auc:", format(as.numeric(s$auc), digits = 17), "\n")
# candidate binormal: lm over the finite points
se <- r$sensitivities; sp <- r$specificities
ok <- is.finite(qnorm(se)) & is.finite(qnorm(sp))
fit <- lm(qnorm(sp[ok]) ~ qnorm(se[ok])); a <- coef(fit)[1]; b <- coef(fit)[2]
cat("lm candidate:", a, b, "\n")
z <- qnorm(seq(0, 1, 1 / (512 - 1)))
cse <- c(0, pnorm(z), 1); csp <- c(1, pnorm(a + b * z), 0)
cat("max diff se:", max(abs(sort(cse) - sort(s$sensitivities))), " sp:", max(abs(sort(csp) - sort(s$specificities))), "\n")
trap <- function(se, sp) { o <- order(1 - sp, se); x <- (1 - sp)[o]; y <- se[o]; sum(diff(x) * (head(y, -1) + tail(y, -1)) / 2) }
cat("auc trapezoid of smoothed:", format(trap(s$sensitivities, s$specificities), digits = 17), " pnorm(-a/sqrt(1+b^2))", format(pnorm(-a / sqrt(1 + b^2)), digits = 17), format(pnorm(a / sqrt(1 + b^2)), digits = 17), "\n")
s100 <- smooth(r, n = 100); cat("n=100 points", length(s100$sensitivities), "auc", format(as.numeric(s100$auc), digits = 17), "\n")
# direction >
r2 <- roc(controls = -ctrl, cases = -cas, quiet = TRUE); s2 <- smooth(r2); cat("dir", r2$direction, "auc", format(as.numeric(s2$auc), digits = 17), coef(s2$model), "\n")
# density
sd <- smooth(r, method = "density")
cat("density names:", names(sd), " n:", length(sd$sensitivities), " auc:", format(as.numeric(sd$auc), digits = 17), "\n")
print(head(cbind(sd$sensitivities, sd$specificities), 3)); print(tail(cbind(sd$sensitivities, sd$specificities), 3))
bw <- bw.nrd0(c(ctrl, cas)); from <- min(c(ctrl, cas)) - 3 * bw; to <- max(c(ctrl, cas)) + 3 * bw
dc <- density(ctrl, bw = bw, from = from, to = to, n = 512)$y; dk <- density(cas, bw = bw, from = from, to = to, n = 512)$y
cand_sp <- cumsum(dc) / sum(dc); cand_se <- 1 - cumsum(dk) / sum(dk)
cat("density cand (sp cumsum, se 1-cumsum) max diff se:", max(abs(sort(cand_se) - sort(sd$sensitivities[seq_along(cand_se)]))), length(sd$sensitivities), "\n")
cat("sum check first/last se, sp:", sd$sensitivities[c(1, length(sd$sensitivities))], sd$specificities[c(1, length(sd$specificities))], "\n")
cat("density auc trapezoid:", format(trap(sd$sensitivities, sd$specificities), digits = 17), "\n")
# errors
print(tryCatch(smooth(roc(controls = c(1, 2), cases = c(3, 4), quiet = TRUE)), error = function(e) conditionMessage(e)))
print(tryCatch(as.numeric(smooth(roc(controls = c(1, 2, 3), cases = c(2, 4), quiet = TRUE))$auc), error = function(e) conditionMessage(e)))
print(tryCatch(smooth(r, method = "density", bw = 0.3)$auc, error = function(e) conditionMessage(e)))
print(tryCatch(smooth(r, method = "density", bw = "SJ")$auc, error = function(e) conditionMessage(e)))
print(tryCatch(smooth(r, method = "density", kernel = "epanechnikov")$auc, error = function(e) conditionMessage(e)))
