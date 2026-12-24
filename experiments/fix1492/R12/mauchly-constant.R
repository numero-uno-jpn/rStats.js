y <- c(3.1,2.4,1.9,2.8,3.6,2.2,4.1,3.9,2.7,4.8,5.2,3.3); g <- gl(2,6)
f <- free1way(y ~ g)
print(confint(f), digits=8)
for (t in c("Permutation","Wald","LRT","Rao")) cat(t, tryCatch(format(confint(f, test=t), digits=8), error=function(e) conditionMessage(e)), "\n")
s <- c(5.1,0.3,7.7,2.2,9.4); m <- outer(s, c(0.3,1.9,2.4), "+")
for (u in c(1, 0.1, 3, 1/3)) { r <- mauchly.test(lm(m*u ~ 1)); cat("noX", u, r$statistic, r$p.value, "\n"); r <- tryCatch(mauchly.test(lm(m*u ~ 1), X = ~1), error=function(e) list(statistic=conditionMessage(e), p.value=NA)); cat("X1", u, r$statistic, r$p.value, "\n") }
