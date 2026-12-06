# 1.35.1 P4 coxme probe 2 (NEW-mcoxme-3): what coxme returns where the partial likelihood is monotone in a fixed
# effect (a coefficient tends to infinity). (1) a binary x whose x = 1 subjects all fail before every x = 0 subject,
# ordinary units; (2) the same with x times 1e-300 and 1e300; (3) the same with a continuous x2 besides. coxph on
# the same data for comparison. Public calls only.
suppressPackageStartupMessages({ library(coxme); library(survival) })
n <- 24
D <- data.frame(time = 1:n, status = as.numeric((1:n) %% 5 != 0), x = as.numeric(1:n <= 8), S = rep(c("a", "b", "c", "d"), length.out = n))
D$x2 <- c(0.3, -1.2, 0.8, 1.5, -0.4, 0.1, -0.9, 2.1, 0.6, -0.2, 1.1, -1.6, 0.4, 0.9, -0.7, 0.2, 1.3, -0.5, 0.7, -1.1, 0.05, 1.8, -0.3, 0.5)
show <- function(label, expr) {
  r <- tryCatch(withCallingHandlers({
    f <- expr
    if (inherits(f, "coxme")) {
      cat(label, ": beta", sprintf("%.10g", fixef(f)), " vcov", sprintf("%.10g", as.matrix(vcov(f))), " var", sprintf("%.10g", unlist(VarCorr(f))),
          " loglik", sprintf("%.10g", f$loglik), " iter", f$iter, "\n")
    } else {
      cat(label, ": beta", sprintf("%.10g", coef(f)), " vcov", sprintf("%.10g", vcov(f)), " loglik", sprintf("%.10g", f$loglik), " iter", f$iter, "\n")
    }
  }, warning = function(w) { cat("   warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) cat(label, ": error:", conditionMessage(e), "\n"))
}
show("coxme x", coxme(Surv(time, status) ~ x + (1 | S), data = D))
show("coxph x", coxph(Surv(time, status) ~ x, data = D))
for (s in c(1e-300, 1e300)) { E <- D; E$x <- D$x * s; show(paste("coxme x *", s), coxme(Surv(time, status) ~ x + (1 | S), data = E)) }
show("coxme x + x2", coxme(Surv(time, status) ~ x + x2 + (1 | S), data = D))
show("coxph x + x2", coxph(Surv(time, status) ~ x + x2, data = D))
show("coxme x vfixed 0.5", coxme(Surv(time, status) ~ x + (1 | S), data = D, vfixed = 0.5))
show("coxme x iter.max 5", coxme(Surv(time, status) ~ x + (1 | S), data = D, control = coxme.control(iter.max = 5)))
show("coxme x iter.max 50", coxme(Surv(time, status) ~ x + (1 | S), data = D, control = coxme.control(iter.max = 50)))
