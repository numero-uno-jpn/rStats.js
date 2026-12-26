options(digits = 15)
say <- function(n, x) cat(n, ":", format(x, digits = 15), "\n")
hs <- function(D, m, name) {
  set.seed(1); base <- hclust(D, m); say(paste(name, "R"), sort(base$height))
  seen <- unique(t(replicate(400, { E <- D; E[] <- D * (1 + runif(length(D), -1, 1) * 1e-7); round(signif(sort(hclust(E, m)$height), 5), 10) })))
  cat(name, "with ties broken at random:\n"); print(seen)
}
hs(dist(cbind(c(39.5,38.1,38.3,38.2,38,38.5,38.1), c(37.6,37.4,37.1,37.5,37.8,37.1,37.8)), "maximum"), "median", "median")
hs(dist(cbind(c(18400000000,18000000000,17800000000,18200000000,17800000000), c(25,34,31,36,34))), "mcquitty", "mcquitty")
hs(dist(cbind(c(17000000000,15000000000,19000000000,15000000000), c(114,142,119,125))), "average", "average")
q <- function(y) { d <- data.frame(b = c(1,1,2,2,3,3), g = c("t1","t2","t1","t2","t1","t2"), y = y); v <- quade.test(y ~ g | b, data = d); c(v$statistic, v$parameter, v$p.value) }
say("quade 1e-4", q(c(0.0002,0.0003,0.0001,0.0002,0.0002,0.0003))); say("quade integers", q(c(2,3,1,2,2,3)))
y <- c(1,3,10,6,6,8,10,1,1,10,5,4,6,8,4,2,10,6,3,6,10,2,2,10,6,5,9,9,1,3,10,3,6,6,10,1,2,9,5,7,4,10,1,1,10,5,8,6,10,2)
h <- HoltWinters(ts(y, frequency = 7), seasonal = "multiplicative"); say("HW", c(h$alpha, h$beta, h$gamma, h$SSE)); say("HW coef", h$coefficients)
d <- data.frame(x1 = c(45.6,65.7,63.7,35.7,33.3), g = c(0,0,1,1,1), id = c(1,1,1,1,3), y = c(3.4,2.9,3,2.7,1.2))
f <- geepack::geeglm(y ~ x1 + factor(g) + factor(g):x1, data = d, id = id, corstr = "exchangeable"); print(summary(f)$coefficients); print(f$geese$vbeta)
