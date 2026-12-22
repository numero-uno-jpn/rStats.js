# oracle-platform: amd64
# 1.48.0 B7: geeglm std.err = "jack", "j1s" and "fij". Only documented public calls.
suppressMessages(library(geepack))
library(jsonlite)
ctl <- geese.control(epsilon = 1e-10, maxit = 100)
mk <- function(K, m, seed) {
  set.seed(seed)
  d <- data.frame(id = rep(1:K, each = m), t = rep(1:m, K))
  d$x <- round(rnorm(nrow(d)), 3)
  u <- rep(rnorm(K, sd = 0.7), each = m)
  d$y <- round(1 + 0.5 * d$x + u + rnorm(nrow(d)), 3)
  d$b <- rbinom(nrow(d), 1, plogis(0.3 * d$x + u))
  d$cnt <- rpois(nrow(d), exp(0.2 + 0.3 * d$x + u / 2))
  d$w <- round(runif(nrow(d), 0.5, 2), 3)
  d
}
d1 <- mk(12, 4, 3)
d2 <- mk(15, 3, 8)
# unequal cluster sizes: drop some rows
d3 <- d2[-c(2, 8, 20, 31), ]
cases <- list(
  list("a", d1, y ~ x, gaussian, "exchangeable", list()),
  list("b", d1, y ~ x, gaussian, "independence", list()),
  list("c", d1, y ~ x, gaussian, "ar1", list()),
  list("d", d1, y ~ x, gaussian, "unstructured", list()),
  list("e", d1, b ~ x, binomial, "exchangeable", list()),
  list("f", d2, cnt ~ x, poisson, "exchangeable", list()),
  list("g", d3, y ~ x, gaussian, "exchangeable", list()),
  list("h", d1, cnt ~ x, poisson, "independence", list()),
  list("i", d2, y ~ x, gaussian, "exchangeable", list(weights = "w")),
  list("j", d1, cnt ~ x, poisson, "ar1", list())
)
out <- list()
for (cs in cases) {
  key <- cs[[1]]; d <- cs[[2]]
  res <- list(data = d)
  for (se in c("san.se", "jack", "j1s", "fij")) {
    f <- if (!is.null(cs[[6]]$weights)) geeglm(cs[[3]], id = id, data = d, family = cs[[4]], corstr = cs[[5]], std.err = se, control = ctl, weights = w)
         else geeglm(cs[[3]], id = id, data = d, family = cs[[4]], corstr = cs[[5]], std.err = se, control = ctl)
    res[[se]] <- list(coef = unname(coef(f)), vcov = unname(vcov(f)), alpha = unname(f$geese$alpha), scale = as.numeric(f$geese$gamma))
  }
  out[[key]] <- res
}
# default control (loose epsilon) for fij
f <- geeglm(y ~ x, id = id, data = d1, family = gaussian, corstr = "exchangeable", std.err = "fij")
out$defaultControl <- list(coef = unname(coef(f)), vcov = unname(vcov(f)))
f <- geeglm(y ~ x, id = id, data = d1, family = gaussian, corstr = "exchangeable", std.err = "jack")
out$defaultControlJack <- list(coef = unname(coef(f)), vcov = unname(vcov(f)))
writeLines(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"), file.path("/out", "w148b7gee.json"))
