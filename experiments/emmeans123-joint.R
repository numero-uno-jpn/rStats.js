# emmeans123-joint.R: the denominator df of emmeans' joint tests for lmer fits, and Kenward-Roger for ML fits
# (1.23.0, experiment 5). Experiment 4 showed joint_tests' df2 close to the smallest df of the pairwise contrasts,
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
fits <- list(
  ri = lmer(y ~ A + t + (1 | S), data = d),
  rs = lmer(y ~ A * t + (1 + t | S), data = d)
)
cons <- list(
  pairwise = "pairwise", trt1 = "trt.vs.ctrl", trt3 = list(meth = "trt.vs.ctrl", ref = 3), consec = "consec",
  poly = "poly", given = list(meth = list(c1 = c(1, 0, -1), c2 = c(1, -2, 1))),
  given_rev = list(meth = list(c2 = c(1, -2, 1), c1 = c(1, 0, -1))),
  given_scaled = list(meth = list(c1 = c(10, 0, -10), c2 = c(1, -2, 1)))
)
for (nm in names(fits)) {
  f <- fits[[nm]]
  r <- list()
  va <- vcovAdj(f)
  r$W <- unname(as.matrix(attr(va, "W")))
  r$P <- lapply(attr(va, "P"), function(m) unname(as.matrix(m)))
  r$vcovAdj <- unname(as.matrix(va))
  for (m in c("kenward-roger", "satterthwaite")) {
    emm <- emmeans(f, ~ A, lmer.df = m)
    for (cn in names(cons)) {
      cc <- cons[[cn]]
      con <- if (is.list(cc) && !is.null(cc$ref)) contrast(emm, cc$meth, ref = cc$ref)
             else if (is.list(cc)) contrast(emm, cc$meth) else contrast(emm, cc)
      r[[paste(m, cn, sep = "_")]] <- run(list(rows = as.data.frame(summary(con, adjust = "none")),
                                                linfct = unname(con@linfct),
                                                joint = as.data.frame(test(con, joint = TRUE))))
    }
    r[[paste0("jt_", m)]] <- run(as.data.frame(joint_tests(f, lmer.df = m)))
  }
  # KRmodcomp with the pairwise rows and with an orthonormal basis of the same space
  Lp <- contrast(emmeans(f, ~ A), "pairwise")@linfct
  r$kr_pairwise <- run(as.data.frame(KRmodcomp(f, Lp[1:2, ])$test))
  r$kr_poly <- run(as.data.frame(KRmodcomp(f, contrast(emmeans(f, ~ A), "poly")@linfct)$test))
  out[[nm]] <- r
}
# ML fit and its REML refit
fml <- lmer(y ~ A + t + (1 | S), data = d, REML = FALSE)
freml <- lmer(y ~ A + t + (1 | S), data = d, REML = TRUE)
L <- emmeans(fml, ~ A)@linfct
out$ml <- list(
  vcov = unname(as.matrix(vcov(fml))), vcov_reml = unname(as.matrix(vcov(freml))),
  vcovAdj_ml = unname(as.matrix(vcovAdj(fml))), vcovAdj_reml = unname(as.matrix(vcovAdj(freml))),
  W_ml = unname(as.matrix(attr(vcovAdj(fml), "W"))), W_reml = unname(as.matrix(attr(vcovAdj(freml), "W"))),
  ddf_ml = apply(L, 1, function(l) get_Lb_ddf(fml, l)), ddf_reml = apply(L, 1, function(l) get_Lb_ddf(freml, l)),
  emm_ml_kr = as.data.frame(summary(emmeans(fml, ~ A, lmer.df = "kenward-roger"))),
  theta_ml = getME(fml, "theta"), sigma_ml = sigma(fml), theta_reml = getME(freml, "theta"),
  sigma_reml = sigma(freml))

cat(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string", pretty = TRUE))
