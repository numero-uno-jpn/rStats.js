suppressPackageStartupMessages(library(survival))
ov <- ovarian
set.seed(1); ov$w <- round(runif(nrow(ov), .5, 2), 2)
show <- function(nm, a, b) cat(nm, "max abs diff", max(abs(as.matrix(a) - as.matrix(b))), "\n")
f <- coxph(Surv(futime, fustat) ~ age + ecog.ps, data = ov)
nd <- sum(ov$fustat)
s <- residuals(f, type = "schoenfeld"); sc <- residuals(f, type = "scaledsch")
show("unweighted: s V nd + b", sc, s %*% f$var * nd + rep(coef(f), each = nrow(s)))
cat(coef(f), "\n"); b <- matrix(coef(f), nrow(s), 2, byrow = TRUE)
show("unweighted (matrix beta)", sc, s %*% f$var * nd + b)
g <- coxph(Surv(futime, fustat) ~ age + ecog.ps, data = ov, weights = w)
bg <- matrix(coef(g), nrow(s), 2, byrow = TRUE)
sg <- residuals(g, type = "schoenfeld"); scg <- residuals(g, type = "scaledsch")
wd <- ov$w[ov$fustat == 1][order(ov$futime[ov$fustat == 1])]
ndw <- sum(ov$w[ov$fustat == 1])
for (nm in c("nd", "ndw")) { n_ <- if (nm == "nd") nd else ndw
  show(paste("w g: s V", nm), scg, sg %*% g$var * n_ + bg)
  show(paste("w g: s*w V", nm), scg, (sg * wd) %*% g$var * n_ + bg) }
cat("sc ratio to unscaled-by-V:\n"); print(head((scg - bg) / (sg %*% g$var), 3))
print(head((scg - bg), 3)); print(head(sg %*% g$var, 3)); print(g$var); print(g$naive.var)
# robust unweighted
h <- coxph(Surv(futime, fustat) ~ age + ecog.ps, data = ov, robust = TRUE)
sh <- residuals(h, type = "scaledsch"); s0 <- residuals(h, type = "schoenfeld")
bh <- matrix(coef(h), nrow(s0), 2, byrow = TRUE)
print(head((sh - bh)/nd, 2)); print(head(s0, 2)); print(h$naive.var); print(h$var)
M <- solve(s0[1:2,]); print(M %*% ((sh - bh)/nd)[1:2,])
