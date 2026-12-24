library(survival)
T <- c(3,8,5,12,9,14,2,7,11,6,4,10,13,15,16,18,17,19,20,21,22,23,25,24)
E <- c(1,1,0,1,1,0,1,0,1,1,1,0,1,1,0,1,0,1,1,1,0,1,1,0)
C <- ((0:23)*7) %% 11 + T/10
g <- factor(rep(c("a","b","c","d"), 6))
w <- rep(1, 24); w[2] <- 0
for (f in c("Surv(T,E) ~ C", "Surv(T,E) ~ C + frailty(g)", "Surv(T,E) ~ C + frailty(g, sparse=FALSE)", "Surv(T,E) ~ C + frailty(g, distribution='gaussian')")) {
  r <- tryCatch({ fit <- coxph(as.formula(f), weights = w); paste("fit, n", fit$n) }, error = function(e) conditionMessage(e))
  cat(f, ":", r, "\n")
}
