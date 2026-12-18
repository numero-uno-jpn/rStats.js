# 1.47.0 W4 probe 10: which contrast methods of emmeans take reverse = TRUE (through contrast()'s ...), and what it does:
# the contrasts' names and estimates of each method with and without reverse on four means (y ~ A, means 1, 2, 4, 8
# exactly), and with ref = 2; interaction contrasts with reverse. Public calls only.
suppressPackageStartupMessages(library(emmeans))
d <- data.frame(A = rep(c("a1", "a2", "a3", "a4"), each = 3), y = rep(c(1, 2, 4, 8), each = 3) + rep(c(-0.1, 0, 0.1), 4))
fit <- lm(y ~ A, data = d)
e <- emmeans(fit, "A")
show <- function(lab, g) { s <- as.data.frame(summary(g)); cat(sprintf("%-28s %s\n", lab, paste(sprintf("%s=%g", s$contrast, round(s$estimate, 6)), collapse = "; "))) }
for (m in c("pairwise", "revpairwise", "tukey", "trt.vs.ctrl", "trt.vs.ctrl1", "trt.vs.ctrlk", "dunnett", "consec", "mean_chg", "eff", "del.eff", "poly", "identity")) {
  show(m, contrast(e, method = m))
  show(paste(m, "reverse"), contrast(e, method = m, reverse = TRUE))
}
show("trt.vs.ctrl ref 2 reverse", contrast(e, method = "trt.vs.ctrl", ref = 2, reverse = TRUE))
show("dunnett ref 2 reverse", contrast(e, method = "dunnett", ref = 2, reverse = TRUE))
show("pairs reverse", pairs(e, reverse = TRUE))
d2 <- expand.grid(A = c("a1", "a2", "a3"), B = c("b1", "b2"), r = 1:2)
d2$y <- as.numeric(d2$A) * 2 + as.numeric(d2$B) * as.numeric(d2$A) + d2$r / 10
e2 <- emmeans(lm(y ~ A * B, data = d2), ~ A * B)
for (m in c("pairwise", "consec", "trt.vs.ctrl", "mean_chg")) {
  g <- contrast(e2, interaction = m, reverse = TRUE)
  s <- as.data.frame(summary(g))
  cat(sprintf("interaction %-12s reverse: %s\n", m, paste(sprintf("%s/%s=%g", s[[1]], s[[2]], round(s$estimate, 6)), collapse = "; ")))
}
