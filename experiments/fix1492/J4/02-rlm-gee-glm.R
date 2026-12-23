# R5: rlm wt.method "inv" with rows of weight 0; R6: anova of a geeglm fit with std.err "jack" / "j1s" / "fij";
# R4: predict.glm of a fit whose offset was a vector
options(warn = 1)
show <- function(tag, e) { r <- tryCatch(e, error = function(x) paste("ERROR", conditionMessage(x))); cat("##", tag, "\n"); print(r, digits = 10) }
library(MASS)
x <- 1:10; y <- c(2.1,3.9,6.3,7.8,10.4,11.9,14.6,15.7,18.2,25)
xx <- c(x, 3,5,7,8,2,4); yy <- c(y, 50,0,1,2,3,4); w <- rep(c(1, 0), c(10, 6))
f <- function(...) { r <- rlm(...); list(coef = summary(r)$coefficients, s = r$s, sigma = summary(r)$sigma, stddev = summary(r)$stddev, w = r$w, df = summary(r)$df) }
show("ten rows", f(y ~ x))
show("inv, 6 rows of weight 0", f(yy ~ xx, weights = w))
show("case, 6 rows of weight 0", f(yy ~ xx, weights = w, wt.method = "case"))
show("inv proposal 2, ten rows", f(y ~ x, scale.est = "proposal 2"))
show("inv proposal 2, 6 rows of weight 0", f(yy ~ xx, weights = w, scale.est = "proposal 2"))
show("MM ten rows", { set.seed(1); f(y ~ x, method = "MM") })
show("MM 6 rows of weight 0", { set.seed(1); f(yy ~ xx, weights = w, method = "MM") })
library(geepack)
set.seed(3); id <- rep(1:12, each = 4); X <- round(rnorm(48), 2); Z <- round(rnorm(48), 2); Y <- round(1 + .4 * X + .3 * Z + rep(rnorm(12), each = 4) + rnorm(48), 2)
cat("GEE", paste(X, collapse = ","), "|", paste(Z, collapse = ","), "|", paste(Y, collapse = ","), "\n")
for (s in c("san.se", "jack", "j1s", "fij")) {
  a <- geeglm(Y ~ X + Z, id = id, corstr = "exchangeable", std.err = s); b <- geeglm(Y ~ X, id = id, corstr = "exchangeable", std.err = s)
  show(paste(s, "anova full"), anova(a))
  show(paste(s, "anova smaller"), anova(b))
  show(paste(s, "anova two"), anova(a, b))
  show(paste(s, "Wald"), summary(a)$coefficients)
  show(paste(s, "Wald smaller"), summary(b)$coefficients)
}
t <- c(5,2,3,4,6,2,1,8); u <- c(1,2,3,4,5,6,7,8); k <- c(10,4,5,9,8,2,1,9)
g <- glm(k ~ u, family = poisson, offset = log(t))
show("fitted", fitted(g))
show("same number of rows", predict(g, newdata = data.frame(u = u), type = "response"))
show("fewer rows", predict(g, newdata = data.frame(u = 1:3), type = "response"))
show("t in newdata", predict(g, newdata = data.frame(u = 1:3, t = c(1, 1, 1)), type = "response"))
