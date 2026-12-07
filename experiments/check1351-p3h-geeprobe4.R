# 1.35.1 P3h: which input makes geepack's geese not return (the first row of the covering array: geese with
# scale.value, Gamma, log link, a constant response, x1 near 1e300, a weight 0, maxit 2); each call in a forked child,
# not waited for after 20 s. Public calls only.
suppressPackageStartupMessages(library(geepack))
timed <- function(expr, limit = 20) {
  job <- parallel::mcparallel(expr, silent = TRUE)
  out <- parallel::mccollect(job, wait = FALSE, timeout = limit)
  if (is.null(out)) return("TIMEOUT (the child is left running)")
  out[[1]]
}
set.seed(4)
n <- 32
d <- data.frame(id = rep(1:8, each = 4), x1 = round(rnorm(n, 0, 2), 3), x2 = round(runif(n), 3))
d$y <- round(rgamma(n, 3, 3 / exp(0.5 + 0.15 * d$x1)), 3) + 0.01
w <- sample(1:5, n, TRUE); w0 <- w; w0[5] <- 0
show <- function(label, dd, ww = NULL, sv = NULL, ctrl = geese.control(maxit = 2), fam = Gamma(link = "log"), how = "geese") {
  r <- timed(tryCatch({
    g <- if (how == "geese") geese(y ~ x1 + x2, id = id, data = dd, family = fam, corstr = "ar1", weights = ww, scale.value = sv, control = ctrl)
      else geeglm(y ~ x1 + x2, id = id, data = dd, family = fam, corstr = "ar1", weights = ww, control = ctrl)
    paste(format(signif(if (how == "geese") g$beta else coef(g), 6)), collapse = " ")
  }, error = function(e) paste("ERROR:", conditionMessage(e))))
  cat(label, ":", if (is.character(r)) r else "?", "\n")
}
dc <- d; dc$y <- dc$y[1]
dh <- d; dh$x1 <- dh$x1 * 1e300
dch <- dc; dch$x1 <- dch$x1 * 1e300
show("plain", d)
show("constant y", dc)
show("x1 1e300", dh)
show("constant y, x1 1e300", dch)
show("constant y, x1 1e300, weight 0", dch, w0)
show("constant y, x1 1e300, weight 0, value 0.5", dch, w0, 0.5)
show("constant y, x1 1e300 geeglm", dch, how = "geeglm")
show("x1 1e300 geeglm", dh, how = "geeglm")
show("x1 1e300 gaussian geeglm", transform(dh, y = y + rnorm(n)), fam = gaussian(), how = "geeglm")
show("constant y gaussian geeglm", dc, fam = gaussian(), how = "geeglm")
# (added) x1 near 1e-300 and the other families
dt <- d; dt$x1 <- dt$x1 * 1e-300
show("x1 1e-300 Gamma geeglm", dt, how = "geeglm")
dp <- d; dp$y <- rpois(n, 3)
show("x1 1e300 poisson geeglm", transform(dp, x1 = x1 * 1e300), fam = poisson(), how = "geeglm")
show("x1 1e-300 poisson geeglm", transform(dp, x1 = x1 * 1e-300), fam = poisson(), how = "geeglm")
db <- d; db$y <- rbinom(n, 1, 0.5)
show("x1 1e300 binomial geeglm", transform(db, x1 = x1 * 1e300), fam = binomial(), how = "geeglm")
show("x1 1e-300 binomial geeglm", transform(db, x1 = x1 * 1e-300), fam = binomial(), how = "geeglm")
show("x1 1e-300 gaussian geeglm", transform(dt, y = y + rnorm(n)), fam = gaussian(), how = "geeglm")
