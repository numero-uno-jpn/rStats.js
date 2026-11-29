# 1.28.0 experiment 7: pROC's partial-AUC intervals and tests (bootstrap), var and cov (delong, bootstrap,
# obuchowski), roc.test's specificity and sensitivity methods, with candidates written here from the help pages:
# the same resampling with sample() as the full AUC, the partial AUC (or the coordinate) of each resampled curve (log 7)
suppressPackageStartupMessages({ library(pROC); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0); ms <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) { ms <<- c(ms, conditionMessage(m)); invokeRestart("muffleMessage") }), error = function(err) list(error = conditionMessage(err)))
  if (length(ws) || length(ms)) r <- list(value = r, warnings = ws, messages = ms)
  r }
ht <- function(t) list(statistic = unname(t$statistic), p = t$p.value, est = unname(t$estimate), par = unname(t$parameter), method = t$method, ci = as.vector(t$conf.int), alt = t$alternative)
cia <- function(ci) list(v = as.vector(ci), method = attr(ci, "method"), bootn = attr(ci, "boot.n"))
set.seed(42)
ctrl <- round(rnorm(30, 0, 1), 2); cas <- round(rnorm(25, 1, 1.3), 2)
ctrl2 <- round(ctrl * 0.6 + rnorm(30, 0, 0.8), 2); cas2 <- round(cas * 0.6 + rnorm(25, 0.6, 0.8), 2)
out$d <- list(ctrl = ctrl, cas = cas, ctrl2 = ctrl2, cas2 = cas2)
resp <- c(rep(0, 30), rep(1, 25))
r1 <- roc(resp, c(ctrl, cas), quiet = TRUE); r2 <- roc(resp, c(ctrl2, cas2), quiet = TRUE)
specs <- list(sp = list(c(1, 0.8), "specificity", FALSE), spc = list(c(1, 0.8), "specificity", TRUE), se = list(c(0.9, 1), "sensitivity", FALSE), sec = list(c(0.9, 0.7), "sensitivity", TRUE))
for (nm in names(specs)) {
  s <- specs[[nm]]
  p1 <- roc(resp, c(ctrl, cas), quiet = TRUE, partial.auc = s[[1]], partial.auc.focus = s[[2]], partial.auc.correct = s[[3]])
  p2 <- roc(resp, c(ctrl2, cas2), quiet = TRUE, partial.auc = s[[1]], partial.auc.focus = s[[2]], partial.auc.correct = s[[3]])
  out[[paste0("pauc_", nm)]] <- c(as.numeric(p1$auc), as.numeric(p2$auc))
  set.seed(1); out[[paste0("ci_", nm)]] <- try1(cia(ci.auc(p1, boot.n = 300)))
  set.seed(1); out[[paste0("ciB_", nm)]] <- try1(cia(ci.auc(p1, method = "bootstrap", boot.n = 300, conf.level = 0.9)))
  set.seed(1); out[[paste0("ciNS_", nm)]] <- try1(cia(ci.auc(p1, method = "bootstrap", boot.n = 300, boot.stratified = FALSE)))
  set.seed(1); out[[paste0("test_", nm)]] <- try1(ht(roc.test(p1, p2, boot.n = 300)))
  set.seed(1); out[[paste0("testU_", nm)]] <- try1(ht(roc.test(p1, p2, boot.n = 300, paired = FALSE)))
  set.seed(1); out[[paste0("var_", nm)]] <- try1(var(p1, boot.n = 300))
  set.seed(1); out[[paste0("cov_", nm)]] <- try1(cov(p1, p2, boot.n = 300))
  # candidate: stratified, controls then cases, the partial AUC of each resample, type-7 quantiles
  set.seed(1); a <- replicate(300, { rc <- sample(ctrl, replace = TRUE); rk <- sample(cas, replace = TRUE)
    as.numeric(auc(roc(controls = rc, cases = rk, direction = "<", quiet = TRUE), partial.auc = s[[1]], partial.auc.focus = s[[2]], partial.auc.correct = s[[3]])) })
  out[[paste0("cand_", nm)]] <- list(q = unname(quantile(a, c(0.025, 0.975), na.rm = TRUE)), var = var(a, na.rm = TRUE), nNA = sum(is.na(a)), aNA = head(which(is.na(a))))
}
# var and cov of the full AUC
out$varD <- try1(var(r1)); out$varO <- try1(var(r1, method = "obuchowski"))
set.seed(1); out$varB <- try1(var(r1, method = "bootstrap", boot.n = 300))
set.seed(1); out$varBNS <- try1(var(r1, method = "bootstrap", boot.n = 300, boot.stratified = FALSE))
out$covD <- try1(cov(r1, r2)); out$covO <- try1(cov(r1, r2, method = "obuchowski"))
set.seed(1); out$covB <- try1(cov(r1, r2, method = "bootstrap", boot.n = 300))
out$varO2 <- try1(var(r2, method = "obuchowski"))
r3 <- roc(controls = ctrl[1:20], cases = cas[1:15], quiet = TRUE)
out$covUnp <- try1(cov(r1, r3))
r1g <- roc(resp, c(ctrl, cas), quiet = TRUE, direction = ">")
out$varDgt <- try1(var(r1g)); out$varOgt <- try1(var(r1g, method = "obuchowski"))
# candidates for obuchowski: binormal A and B from the means and sds of the cases and controls
ob <- function(x, y) { A <- (mean(y) - mean(x)) / sd(y); B <- sd(x) / sd(y); m <- length(y); n <- length(x); R <- n / m
  e <- exp(-A^2 / (2 * (1 + B^2))); f <- e / sqrt(2 * pi * (1 + B^2)); g <- -A * B * e / sqrt(2 * pi * (1 + B^2)^3)
  vA <- (1 + B^2 / R + A^2 / 2) / m; vB <- B^2 * (1 + R) / (2 * R * m); cAB <- A * B / (2 * m)
  c(A = A, B = B, auc = pnorm(A / sqrt(1 + B^2)), var = f^2 * vA + g^2 * vB + 2 * f * g * cAB) }
out$candO1 <- ob(ctrl, cas); out$candO2 <- ob(ctrl2, cas2)
# specificity and sensitivity methods
for (sp in c(0.9, 0.75, 0.5)) {
  set.seed(1); out[[paste0("tsp_", sp)]] <- try1(ht(roc.test(r1, r2, method = "specificity", specificity = sp, boot.n = 300)))
  set.seed(1); out[[paste0("tse_", sp)]] <- try1(ht(roc.test(r1, r2, method = "sensitivity", sensitivity = sp, boot.n = 300)))
  out[[paste0("coSp_", sp)]] <- list(c(coords(r1, sp, input = "specificity", ret = "sensitivity", transpose = FALSE)[[1]], coords(r2, sp, input = "specificity", ret = "sensitivity", transpose = FALSE)[[1]]))
  out[[paste0("coSe_", sp)]] <- list(c(coords(r1, sp, input = "sensitivity", ret = "specificity", transpose = FALSE)[[1]], coords(r2, sp, input = "sensitivity", ret = "specificity", transpose = FALSE)[[1]]))
}
set.seed(1); out$tspU <- try1(ht(roc.test(r1, r2, method = "specificity", specificity = 0.8, boot.n = 300, paired = FALSE)))
set.seed(1); out$tspNS <- try1(ht(roc.test(r1, r2, method = "specificity", specificity = 0.8, boot.n = 300, boot.stratified = FALSE)))
set.seed(1); out$tspL <- try1(ht(roc.test(r1, r2, method = "specificity", specificity = 0.8, boot.n = 300, alternative = "less")))
out$tspNoValue <- try1(ht(roc.test(r1, r2, method = "specificity")))
set.seed(1); out$tspBad <- try1(ht(roc.test(r1, r2, method = "specificity", specificity = 1.5)))
# candidate for the specificity method (paired, stratified): the same index draws for both curves
set.seed(1); dd <- replicate(300, { ic <- sample(30, replace = TRUE); ik <- sample(25, replace = TRUE)
  a1 <- roc(controls = ctrl[ic], cases = cas[ik], direction = "<", quiet = TRUE); a2 <- roc(controls = ctrl2[ic], cases = cas2[ik], direction = "<", quiet = TRUE)
  coords(a1, 0.75, input = "specificity", ret = "sensitivity", transpose = FALSE)[[1]] - coords(a2, 0.75, input = "specificity", ret = "sensitivity", transpose = FALSE)[[1]] })
out$candSp075 <- list(sd = sd(dd), D = (out$coSp_0.75[[1]][1] - out$coSp_0.75[[1]][2]) / sd(dd))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
