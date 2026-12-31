# given#2400000018 (glmer) and given#2400000534 (polr)
d <- data.frame(
  x1 = c(6700000, 6300000, 9900000, 5200000, 3300000, 7000000, 8000000, 7300000, 8300000, 6900000, 8000000, 6500000, 7600000, 8000000, 8500000, 6000000, 9300000, 8600000, 10100000, 9700000, 8300000, 11700000, 6000000, 7800000),
  x2 = c(31.7, 46.6, 62.8, 40.5, 25.5, 55.4, 36.5, 50.9, 58.3, 48.9, 59.8, 54.8, 44.9, 49.2, 56.4, 47.7, 53.7, 51.3, 64.6, 68.5, 61.5, 63.6, 41.4, 46.9),
  g = c("low", "control", "mid", "control", "control", "high", "high", "control", "high", "mid", "low", "control", "mid", "low", "mid", "high", "low", "high", "control", "low", "mid", "high", "mid", "high"),
  h = c("A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "A", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"),
  id = c("s10", "s10", "s10", "s11", "s11", "s11", "s12", "s12", "s12", "s13", "s13", "s13", "s14", "s14", "s14", "s15", "s15", "s15", "s16", "s16", "s16", "s17", "s17", "s17"),
  o = c(0.18, 0.31, 0.04, -0.11, -0.8, 0.77, 0.02, -0.34, 0.65, -0.04, 0.21, -0.64, -0.43, -0.07, 0.29, 0.15, -0.04, -0.49, -0.39, 0.1, -0.15, -0.62, -0.17, -0.78),
  w = c(2, 2, 3, 3, 2, 2, 1, 3, 2, 2, 1, 2, 2, 1, 2, 3, 2, 1, 1, 1, 3, 1, 3, 1),
  y = c(3, 2, 5, 1, 1, 7, 0, 2, 3, 1, 6, 0, 7, 5, 5, 2, 1, 2, 2, 2, 4, 5, 5, 2))
lap <- function(p,sd){ # Laplace, log lik of poisson random intercept, parameters on the z scale
 eta0 <- p[1]+p[2]*d$z+d$o; tot <- 0
 for(k in split(seq_len(nrow(d)),d$id)){ y<-d$y[k]; e<-eta0[k]; u<-0
  h <- function(u) sum(dpois(y,exp(e+sd*u),log=TRUE))-u^2/2
  for(i in 1:200){m<-exp(e+sd*u); g<-sd*sum(y-m)-u; H<-sd^2*sum(m)+1; s<-g/H; while(h(u+s)<h(u)-1e-13)s<-s/2; u<-u+s; if(abs(s)<1e-13)break}
  tot <- tot+h(u)-0.5*log(sd^2*sum(exp(e+sd*u))+1)}
 tot}

suppressMessages(library(lme4))
T <- function(n, e) { cat("\n###", n, "\n"); tryCatch(print(e, digits = 9), error = function(e) cat("ERROR", conditionMessage(e), "\n")) }
T("glmer", coef(summary(glmer(y ~ x1 + (1 | id), unserialize(serialize(d, NULL)), family = poisson, offset = o))))
# above on a copy: a glmer that stops overwrites the offset column (given-glmer-offset.R)
d$z <- (d$x1 - 7e6) / 1e6
f <- glmer(y ~ z + (1 | id), d, family = poisson, offset = o, control = glmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-9)))
T("glmer, z = (x1 - 7e6) / 1e6, bobyqa", coef(summary(f))[, 1:2]); T("its logLik", as.numeric(logLik(f)))
n <- function(q) -lap(q[1:2], abs(q[3])); b <- nlminb(c(1, 0.1, 0.3), n, control = list(rel.tol = 1e-14, x.tol = 1e-12, eval.max = 5000, iter.max = 2000))
T("the Laplace approximation written out: logLik, estimates, sd", c(-b$objective, b$par)); V <- solve(optimHess(b$par, n, control = list(ndeps = rep(1e-4, 3)))); T("its standard errors (z)", sqrt(diag(V))[1:2])
d <- data.frame(
  x1 = c(36.7, 7.56, 10.8, 4250, 15.5, 4.28, 2.11, 3.9, 0.892, 97.1, 9.18, 8.87, 5.25, 4.39, 4.1, 32.7, 3.41, 3.42, 5.83, 9.37, 9.95, 27, 12.7, 20.7, 10.1, 8.02, 18.9, 6.78, 3.22, 3.39, 18.5, 11.9, 22.7, 2.03, 2.28, 6.06, 17.9, 47.4, 1.99, 2.7, 9.66, 2.77, 52.3, 7.33, 3.43, 1.1, 5.57, 18.4, 43, 2.67, 5.53, 2.18, 33, 7.94, 14.6, 1.38, 24.2, 5.05, 8.03, 5.32, 13.4, 27.4, 8.3, 22.5, 3, 12, 3.41, 12.8, 15.6, 35.9, 7.84, 10.9, 0.95, 10.3, 4.98, 3.33),
  x2 = c(6, 5, 2, 6, 4, 3, 4, 3, 2, 7, 3, 5, 2, 3, 2, 6, 2, 1, 5, 3, 4, 6, 4, 4, 4, 4, 4, 4, 2, 2, 4, 5, 5, 4, 1, 4, 5, 7, 2, 2, 4, 1, 5, 4, 3, 1, 3, 4, 6, 1, 4, 1, 6, 3, 6, 2, 6, 3, 5, 4, 5, 4, 3, 5, 3, 2, 2, 4, 5, 6, 4, 5, 1, 3, 1, 2),
  g = c("control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low"),
  h = c("drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "drug", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo", "placebo"),
  id = c("s10", "s10", "s10", "s10", "s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15", "s15", "s15", "s15", "s15", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s16", "s17", "s17", "s17", "s17", "s17", "s17", "s17", "s18", "s18", "s18", "s18", "s18", "s18", "s18", "s18", "s19", "s19", "s19", "s19", "s19", "s19", "s19"),
  o = c(-0.05, 0.46, -0.43, 1.15, 0, -0.19, -0.41, 0.53, -0.31, -0.15, 0.31, 0.43, 0.5, -0.17, -0.88, 0.16, -0.01, -0.43, 0.73, -0.46, 0.77, -0.42, 0.17, 1.09, -0.3, -0.44, -0.32, 0.73, -0.1, -0.59, -0.56, -0.3, -0.33, 0.99, -0.31, 1.07, 0.05, 1.31, -0.02, -0.54, -0.32, 0.49, -0.18, -0.57, -0.79, 0.11, -0.44, 0.59, -0.33, -0.2, 0.32, -0.48, 0.2, -0.32, -0.31, -0.6, -0.03, -0.29, -0.31, 0.12, -0.07, 0.26, 0.12, 0.77, -0.19, 0.58, -0.94, 0.01, 0.24, 0.27, -0.03, -0.11, 0.5, 0.15, 0.08, 0.31),
  w = c(1, 1, 1, 3, 3, 2, 1, 2, 3, 1, 2, 3, 3, 1, 3, 3, 1, 1, 2, 3, 1, 2, 3, 2, 1, 3, 3, 3, 3, 3, 3, 2, 2, 1, 3, 3, 3, 2, 2, 1, 2, 2, 3, 1, 3, 2, 2, 2, 1, 3, 2, 2, 2, 1, 2, 1, 3, 2, 1, 1, 3, 3, 1, 3, 3, 3, 2, 3, 1, 3, 3, 2, 1, 3, 2, 1),
  y = c("3", "1", "3", "3", "2", "3", "1", "2", "3", "1", "1", "2", "1", "1", "1", "1", "3", "1", "3", "2", "2", "3", "1", "1", "1", "1", "2", "1", "3", "1", "1", "3", "1", "1", "3", "2", "2", "2", "2", "3", "3", "3", "3", "3", "3", "1", "2", "3", "3", "1", "2", "1", "1", "1", "3", "1", "1", "2", "3", "3", "2", "1", "3", "2", "2", "3", "2", "2", "2", "1", "2", "1", "2", "3", "3", "1"))
P <- function(a) coef(summary(MASS::polr(factor(y) ~ x1 + offset(o), a, Hess = TRUE, control = list(reltol = 1e-14, maxit = 2000))))[, 1:2]
T("polr", P(d)); e <- d; e$x1 <- d$x1 / 100; T("polr, x1 / 100", P(e))
b <- P(e)[, 1]; n <- function(q) { u <- c(-Inf, q[2:3], Inf); y <- as.integer(factor(d$y)); m <- q[1] * e$x1 + d$o; -sum(log(plogis(u[y + 1] - m) - plogis(u[y] - m))) }
T("the Hessian of the likelihood written out (x1 / 100)", sqrt(diag(solve(optimHess(b, n, control = list(ndeps = rep(1e-4, 3)))))))
