# M2, M3, M6, M8, M9: what metafor and stats give
suppressMessages(library(metafor))
try1 <- function(tag, e) cat(tag, ":", tryCatch(withCallingHandlers(paste(format(e, digits = 10), collapse = " "), warning = function(w) { cat(tag, "WARNING", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(err) paste("ERROR", conditionMessage(err))), "\n")
yi <- c(0.17023794760393351, 0.14434270274355193, -0.023182466300334503, 0.23223790260190771, -0.38653267654698487)
vi <- c(0.09072543651313722, 0.10117420469101349, 0.20761804550948662, 0.0375056460907155, 0.0008851935443619762)
r <- rma(yi, vi, method = "ML"); try1("M2 ML tau2 b ll", c(r$tau2, r$beta, logLik(r)))
r <- rma(yi, vi, method = "ML", control = list(tau2.init = 0.05)); try1("M2 ML from 0.05", c(r$tau2, r$beta, logLik(r)))
# M1
x <- c(1.2e6, 3.4e6, 5e5, 8.1e6, 6.7e7); v5 <- rep(0.1, 5)
try1("M1 raw QM", rma(yi, v5, mods = ~x)$QM); try1("M1 /1e6 QM", rma(yi, v5, mods = ~I(x / 1e6))$QM)
# M3
x <- 1:6; y6 <- c(0.2, 0.5, 0.4, 0.9, 1.1, 1); v6 <- c(0.1, 0.2, 0.1, 0.3, 0.1, 0.2); q <- c(1, 0, 2, 1, 0, 3)
r <- rma(y6, v6, mods = cbind(x, x2 = 2 * x)); try1("M3 newmods 1 value", predict(r, newmods = 5)$pred); try1("M3 newmods row of 2", predict(r, newmods = cbind(5, 10))$pred); try1("M3 newmods c(5,10)", predict(r, newmods = c(5, 10))$pred)
r <- rma(y6, v6, mods = cbind(x, x2 = 2 * x, q)); try1("M3 three, 2 values", predict(r, newmods = cbind(5, 3))$pred); try1("M3 three, row of 3", predict(r, newmods = cbind(5, 10, 3))$pred); try1("M3 names", names(coef(r)))
r <- rma(y6, v6, mods = cbind(x, q)); try1("M3 full, intercept not 1", predict(r, newmods = cbind(5, 10, 3))$pred); try1("M3 full, with 1", predict(r, newmods = cbind(1, 5, 3))$pred)
# M6
for (m in c("EE", "REML")) {
  r <- rma(y6, v6, mods = cbind(1, x, q), intercept = FALSE, method = m); try1(paste("M6 1,x,q", m), c(r$QM, r[["QMdf"]][1], r$R2, r$int.incl))
  r <- rma(y6, v6, mods = cbind(x, 1, q), intercept = FALSE, method = m); try1(paste("M6 x,1,q", m), c(r$QM, r[["QMdf"]][1], r$R2, r$int.incl))
}
# M8
r <- rma(rep(0.5, 4), rep(0.1, 4), mods = cbind(1:4), intercept = FALSE, method = "EE"); try1("M8 QE QEp", c(r$QE, r$QEp))
r <- rma(rep(0.5, 4), rep(0.01, 4), mods = cbind(1:4), intercept = FALSE, method = "DL"); try1("M8 DL tau2", r$tau2)
r <- rma(rep(0.5, 4), rep(0.01, 4), mods = cbind(1:4), intercept = FALSE, method = "PM"); try1("M8 PM tau2", r$tau2)
# M9
x <- 1:8; y <- 2 * x; y[5] <- 80; f <- lm(y ~ x); try1("M9 rstudent", rstudent(f)); try1("M9 sigma", influence(f)$sigma)
y <- 0.1 * x + 0.3; y[4] <- y[4] + 5; f <- lm(y ~ x); try1("M9b rstudent", rstudent(f)); try1("M9b sigma", influence(f)$sigma)
try1("M9b is.inf", influence.measures(f)$is.inf[4, ]); try1("M9b row", influence.measures(f)$infmat[4, ])
