suppressMessages(library(glmnet))
set.seed(4)
n <- 50
x <- matrix(round(rnorm(n*3),3), n, 3)
y <- rbinom(n, 1, plogis(x[,1]))
foldid <- c(rep(1,22), rep(2,15), rep(3,13))
w <- rep(c(1,8,2,1,3), 10)
print(as.vector(x)); print(y)
for (ww in list(rep(1,n), w)) {
  f <- cv.glmnet(x, y, family="binomial", type.measure="auc", foldid=foldid, weights=ww, lambda=c(0.1,0.03), keep=TRUE)
  print(f$cvm, digits=10); print(f$cvsd, digits=10); print(c(f$lambda.min, f$lambda.1se)); print(f$index)
}
