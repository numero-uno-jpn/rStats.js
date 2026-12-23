suppressMessages(library(mediation))
n <- 40
i <- 0:(n-1)
X <- as.numeric(i %% 2); W <- sin(i*1.3); M <- 1 + 1.5*X + 0.5*W + sin(i*2.1); Y <- 1 + 0.5*X + 0.3*M + 0.6*M^2 + W + cos(i*3.7)
d <- data.frame(X=X, W=W, M=M, Y=Y, M2=M^2)
m <- lm(M ~ X + W, d)
run <- function(y) { set.seed(1); r <- mediate(m, y, treat="X", mediator="M", sims=2000); print(c(d0=r$d0, d1=r$d1, z0=r$z0, tau=r$tau.coef)) }
run(lm(Y ~ X + M + I(M^2) + W, d))
run(lm(Y ~ X + M + M2 + W, d))
b <- coef(lm(Y ~ X + M + I(M^2) + W, d)); a <- coef(m)
M0 <- a[1] + a[3]*W; M1 <- M0 + a[2]
print(mean(b["M"]*(M1-M0) + b["I(M^2)"]*(M1^2 - M0^2)))
