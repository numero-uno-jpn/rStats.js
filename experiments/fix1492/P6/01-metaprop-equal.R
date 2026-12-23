suppressMessages(library(meta))
f <- function(x, n) { r <- tryCatch(metaprop(x, n, method="GLMM", sm="PLOGIT"), error=function(e) conditionMessage(e)); if (is.character(r)) print(r) else print(c(r$TE.common, r$seTE.common, r$TE.random, r$seTE.random, r$tau2, r$Q, r$Q.LRT), digits=12) }
f(c(3,3,3), c(20,20,20)); f(c(3,6,9), c(20,40,60)); f(c(0,0,0), c(20,30,20)); f(c(20,30),c(20,30)); f(c(3,3,3,5), c(20,20,20,20))
m <- metaprop(c(3,3,3,5), rep(20,4), method="GLMM", sm="PLOGIT")
r <- tryCatch(metacum(m, pooled="random"), error=function(e) conditionMessage(e)); if (is.character(r)) print(r) else {print(r$TE,digits=10); print(r$seTE,digits=10); print(r$tau2)}
r <- tryCatch(metainf(m, pooled="random"), error=function(e) conditionMessage(e)); if (is.character(r)) print(r) else {print(r$TE,digits=10); print(r$seTE,digits=10); print(r$tau2)}
