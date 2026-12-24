# S7: cox.zph with transform "km" and left truncation, the first event with one subject at risk: the Kaplan-Meier curve
# is 0 from there on, so that the transform is constant at every other event. What does survival give, at several origins?
library(survival)
start <- c(0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5)
stop <- c(0.3, 2.1, 3.5, 1.9, 4.2, 5.1, 2.7, 3.9, 6.0, 4.8, 5.6, 7.2)
event <- c(1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1)
x <- c(0.5, 1.25, -0.75, 2, 0.125, -1.5, 1.75, 0.375, -0.25, 0.625, -2, 1.125)
z <- c(1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 0)
show <- function(label, e) {
  r <- tryCatch(e, error = function(err) paste("ERROR", conditionMessage(err)), warning = function(w) paste("WARNING", conditionMessage(w)))
  cat(label, "\n")
  if (is.character(r)) cat(r, "\n") else { print(r$table, digits = 10); cat("x:", format(unique(r$x), digits = 10), "\nvar:", format(as.vector(r$var), digits = 6), "\n") }
}
for (a in c(0, 60, 2000, 45000)) {
  u <- x + a
  show(paste("x, km, origin", a), cox.zph(coxph(Surv(start, stop, event) ~ u), transform = "km"))
  show(paste("x + z, km, origin", a), cox.zph(coxph(Surv(start, stop, event) ~ u + z), transform = "km"))
}
show("x + z, identity", cox.zph(coxph(Surv(start, stop, event) ~ x + z), transform = "identity"))
show("x + z, a constant transform", cox.zph(coxph(Surv(start, stop, event) ~ x + z), transform = function(t) rep(1, length(t))))
show("x + z, constant but at the first", cox.zph(coxph(Surv(start, stop, event) ~ x + z), transform = function(t) as.numeric(t > 0.3)))
