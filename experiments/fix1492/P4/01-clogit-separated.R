suppressMessages(library(survival))
show <- function(label, expr) {
  w <- character()
  f <- withCallingHandlers(expr, warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(label, "| coef", format(coef(f), digits = 6), "| loglik", format(f$loglik, digits = 10), "| iter", f$iter, "| warnings:", if (length(w)) w else "none", "\n")
}
y <- rep(c(1, 0, 0), 8); g <- rep(1:8, each = 3)
z <- rep(c(1, 0, 0), 8)                       # complete separation
z2 <- c(1,0,0, 1,0,1, 1,1,0, 1,0,0, 1,0,0, 1,0,1, 1,1,1, 1,0,0)  # quasi-complete
x <- c(3,1,4, 1,5,9, 2,6,5, 3,5,8, 9,7,9, 3,2,3, 8,4,6, 2,6,4)
for (it in c(20, 100)) for (o in c(0, 2000)) {
  xx <- x + o
  show(paste("z", it, o), clogit(y ~ z + xx + strata(g), method = "exact", control = coxph.control(iter.max = it)))
  show(paste("z2", it, o), clogit(y ~ z2 + xx + strata(g), method = "exact", control = coxph.control(iter.max = it)))
  show(paste("x", it, o), clogit(y ~ xx + strata(g), method = "exact", control = coxph.control(iter.max = it)))
  show(paste("z2 efron", it, o), coxph(Surv(rep(1, 24), y) ~ z2 + xx + strata(g), control = coxph.control(iter.max = it)))
}
