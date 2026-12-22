library(metafor)
d <- dat.bcg
es <- escalc(measure="RR", ai=tpos, bi=tneg, ci=cpos, di=cneg, data=d)
for (m in c("DL","REML","HE")) {
  r <- rma(yi, vi, data=es, method=m)
  cat("method", m, "\n"); print(confint(r, type="HT")$random); print(r$tau2); print(r$QE); print(r$k)
}
r <- rma(yi, vi, data=es, method="REML", level=90)
print(confint(r, type="HT")$random)
es2 <- es[1:4,]
r <- rma(yi, vi, data=es2, method="DL"); print(r$QE); print(confint(r, type="HT")$random)
# Q small (< k)
r <- rma(c(0.1,0.12,0.09,0.11,0.1), c(.01,.01,.012,.011,.01), method="DL"); print(r$QE); print(confint(r, type="HT")$random)
r <- rma(yi, vi, data=es, method="EE"); print(confint(r, type="HT")$random)
