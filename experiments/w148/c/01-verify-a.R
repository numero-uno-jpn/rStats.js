# 1.48.0 C: the claims of ChatGPT c's answer (section A), checked on emmeans 2.0.6 (image 4.6.2-emm206). Public calls only.
# D1548 (a) linear.predictor by A*B: trend * exp(zeta_b) = the difference quotient (the scale part cancels in the trend);
#       (b) latent by A*B: the same quotient at b1 and b2 (one averaged scale for the grid), trend * exp(zbar) = it;
#       (c) linear.predictor by A: the plain mean of the full grid A*B*cut (the scaled values averaged).
# D1549: ref_grid's offset (on the linear predictor, before regrid) against emmeans' offset (after regrid).
suppressPackageStartupMessages({ library(emmeans); library(ordinal) })
D <- data.frame(ord = c("c1", "c2", "c3", "c4", "c4", "c4", "c1", "c3", "c2", "c2", "c1", "c3", "c4", "c2", "c3", "c1", "c4", "c2", "c1", "c4", "c2", "c4", "c2", "c4"), A = c("a1", "a2", "a3", "a1", "a2", "a3", "a1", "a1", "a1", "a3", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a2", "a1", "a1", "a1", "a3", "a1", "a2"), B = c("b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b2", "b1", "b1", "b2", "b1", "b1", "b2", "b2", "b1", "b1", "b2", "b1", "b2", "b1", "b2", "b1"), x = c(1.2150000000000001, 4.2000000000000002, 7.407, 4.6980000000000004, 6.9580000000000002, 8.4039999999999999, 7.6799999999999997, 3.403, 3.6120000000000001, 6.6680000000000001, 8.7370000000000001, 4.9199999999999999, 4.7050000000000001, 4.2400000000000002, 4.7880000000000003, 4.1600000000000001, 4.9379999999999997, 7.9160000000000004, 2.0910000000000002, 2.1549999999999998, 4.984, 9.5719999999999992, 9.7200000000000006, 6.048), stringsAsFactors = FALSE)
D$ord <- factor(D$ord, ordered = TRUE)
fit <- clm(ord ~ A * x, scale = ~ B, data = D)
fit0 <- clm(ord ~ A * x, data = D)
x0 <- mean(D$x)
h <- 0.001 * diff(range(D$x))
cat("x0", format(x0, digits = 17), "h", format(h, digits = 17), "\n")
est <- function(g) { s <- as.data.frame(summary(g)); s[[which(names(s) %in% c("emmean", "prediction", "mean.class", "cumprob", "cum.prob", "exc.prob", "prob", "x.trend", "estimate"))[1]]] }
cat("emmeans", as.character(packageVersion("emmeans")), "\n")
options(digits = 10)
cf <- coef(fit); cat("coef names:", names(cf), "\n"); zb <- unname(cf["Bb2"]); cat("zeta Bb2", format(zb, digits = 15), "\n")
est <- function(g) { s <- as.data.frame(summary(g)); s[[which(names(s) %in% c("emmean", "x.trend"))[1]]] }
for (m in c("linear.predictor", "latent")) {
  et <- as.data.frame(summary(emtrends(fit, ~ A * B, var = "x", mode = m)))
  e0 <- as.data.frame(summary(emmeans(fit, ~ A * B, mode = m, at = list(x = x0))))
  e1 <- as.data.frame(summary(emmeans(fit, ~ A * B, mode = m, at = list(x = x0 + h))))
  key <- intersect(c("A", "B", "cut"), names(et))
  cat("==", m, "rows of the trend:", nrow(et), "key:", key, "\n")
  fd <- (e1[[grep("emmean|prediction", names(e1))[1]]] - e0[[grep("emmean|prediction", names(e0))[1]]]) / h
  tr <- et$x.trend
  scale <- ifelse(et$B == "b2", exp(zb), 1)
  print(data.frame(et[key], trend = tr, FD = fd, trend_x_exp_zb = tr * scale, trend_x_exp_half_zb = tr * exp(zb / 2), trend_div_exp_zb = tr / scale))
}
cat("== (c) linear.predictor by A against the plain mean of the full grid\n")
full <- as.data.frame(summary(emmeans(fit, ~ A * B * cut, mode = "linear.predictor")))
byA <- as.data.frame(summary(emmeans(fit, ~ A, mode = "linear.predictor")))
print(names(full)); print(byA)
cat("mean of the full grid by A:", format(tapply(full$emmean, full$A, mean), digits = 12), "\n")
byAB <- as.data.frame(summary(emmeans(fit, ~ A * B, mode = "linear.predictor")))
print(byAB)
cat("mean of the full grid by A, B:", format(tapply(full$emmean, list(full$A, full$B), mean), digits = 12), "\n")
cat("== D1549\n")
d <- data.frame(A = factor(rep(c("a1", "a2", "a3"), 4)), x = (1:12) / 2, cnt = c(2, 5, 3, 4, 7, 2, 6, 8, 5, 3, 9, 4))
pois <- glm(cnt ~ A + x, poisson, d)
show <- function(lab, v) { cat("--", lab, "\n"); print(as.data.frame(v)[, 1:3]) }
show("R0 emmeans, no offset, type response", summary(emmeans(pois, ~ A), type = "response"))
show("R1 ref_grid offset 0.5, type response", summary(ref_grid(pois, offset = 0.5), type = "response"))
show("R2 ref_grid offset 0.5, regrid response", summary(ref_grid(pois, offset = 0.5, regrid = "response")))
show("R3 emmeans of ref_grid(offset 0.5), regrid response", summary(emmeans(ref_grid(pois, offset = 0.5), ~ A, regrid = "response")))
show("R4 emmeans offset 0.5, regrid response", summary(emmeans(pois, ~ A, offset = 0.5, regrid = "response")))
show("R5 emmeans offset 0.5, type response afterwards", summary(emmeans(pois, ~ A, offset = 0.5), type = "response"))
show("R6 emmeans offset 0.5, type response in the call", summary(emmeans(pois, ~ A, offset = 0.5, type = "response")))
show("R7 emmeans of ref_grid(regrid response), offset 0.5", summary(emmeans(ref_grid(pois, regrid = "response"), ~ A, offset = 0.5)))
