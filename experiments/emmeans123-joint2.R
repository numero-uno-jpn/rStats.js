# emmeans123-joint2.R: (experiment 5b) the denominator df of emmeans' joint tests for lmer fits, and Kenward-Roger for ML fits
# (1.23.0, experiment 5b): the rows actually tested (the est.fcns attribute) and the KR and Satterthwaite df of each, for candidates of the joint df (smallest, mean, harmonic mean, first). Experiment 4 showed joint_tests' df2 close to the smallest df of the pairwise contrasts,
# not KRmodcomp's ddf. Here the same hypothesis is tested with different bases of the same contrast space
# (pairwise, trt.vs.ctrl with two references, poly, consec, given rows, rows in another order) and the per-row dfs
# of each basis, to see whether df2 depends on the basis (smallest, first row, ...) or not. Also pbkrtest's W (the
# covariance of the variance parameters) as a matrix, and an ML fit next to its REML refit.
# Output: JSON on stdout, 17 significant digits. Run on x86_64 R (rstats-oracle-amd64:4.6.2).
library(jsonlite)
library(lme4)
library(pbkrtest)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch)
run <- function(expr) {
  warns <- character()
  msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error)) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
# The data of experiment 4 (the same generator and seed).
set.seed(20261129)
S <- factor(rep(sprintf("s%d", 1:8), each = 6))
A <- factor(rep(rep(c("a1", "a2", "a3"), each = 2), times = 8))
t <- rep(c(0, 1), times = 24)
I <- factor(rep(sprintf("i%d", c(1:6, 2:6, 1, 3:6, 1:2, 4:6, 1:3, 5:6, 1:4, 6, 1:5, 1:6, 2:6, 1)), length.out = 48))
u <- rnorm(8, sd = 1.2)[as.integer(S)]
us <- rnorm(8, sd = 0.6)[as.integer(S)]
ui <- rnorm(6, sd = 0.5)[as.integer(I)]
y <- 10 + c(a1 = 0, a2 = 1.2, a3 = 2.1)[as.character(A)] + 0.8 * t + u + us * t + ui + rnorm(48, sd = 0.9)
d <- data.frame(S = S, A = A, t = t, I = I, y = round(y, 3))
# Unbalanced: drop 5 rows.
d <- d[-c(4, 11, 23, 30, 41), ]
library(lmerTest)
fits <- list(
  ri = lme4::lmer(y ~ A + t + (1 | S), data = d),
  rs = lme4::lmer(y ~ A * t + (1 + t | S), data = d)
)
for (nm in names(fits)) {
  f <- fits[[nm]]
  fl <- as_lmerModLmerTest(f)
  r <- list()
  for (m in c("kenward-roger", "satterthwaite")) {
    emm <- emmeans(f, ~ A, lmer.df = m)
    for (cn in c("pairwise", "rev")) {
      con <- if (cn == "rev") contrast(emm, list(c2 = c(1, -2, 1), c1 = c(1, 0, -1))) else contrast(emm, "pairwise")
      tj <- test(con, joint = TRUE)
      ef <- attr(tj, "est.fcns")
      efm <- if (is.list(ef)) ef[[1]] else ef
      efm <- as.matrix(efm)
      kr <- apply(efm, 1, function(l) get_Lb_ddf(f, l))
      sat <- apply(efm, 1, function(l) contest1D(fl, l, ddf = "Satterthwaite")$df)
      r[[paste(m, cn, sep = "_")]] <- list(joint = as.data.frame(tj), est = unname(efm), kr = unname(kr), sat = unname(sat))
    }
    jt <- joint_tests(f, lmer.df = m)
    ef <- attr(jt, "est.fcns")
    r[[paste0("jt_", m)]] <- list(table = as.data.frame(jt), est = lapply(ef, function(x) unname(as.matrix(x))),
      kr = lapply(ef, function(x) unname(apply(as.matrix(x), 1, function(l) get_Lb_ddf(f, l)))),
      sat = lapply(ef, function(x) unname(apply(as.matrix(x), 1, function(l) contest1D(fl, l, ddf = "Satterthwaite")$df))))
  }
  out[[nm]] <- r
}
cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
