# 1.42.0 (glm.nb), probe 4: responses growing along x with a few counts far above small means. rStats.js (after the
# rewrite of the search for theta, experiments/glmnb142-edge5.ts) returned the Poisson limit from its default start
# although a start at a finite theta reaches a higher likelihood: what does R's glm.nb return from its default start,
# and from init.theta? Public calls only.
suppressMessages(library(MASS))
options(digits = 12, width = 200)
tryw <- function(label, expr) {
  ws <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) { cat(label, "ERROR:", conditionMessage(e), "\n"); NULL }),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  for (w in unique(ws)) cat(label, "WARNING:", w, "\n")
  r
}
show <- function(label, f) if (!is.null(f)) cat(label, ": theta", format(f$theta, digits = 12), "SE", format(f$SE.theta, digits = 6), "2ll", format(f$twologlik, digits = 12),
                                             "coef", format(unname(coef(f)), digits = 8), "iter", f$iter, "\n")
cases <- list(
  a = list(y = c(0, 1, 1, 0, 13), x = c(-2.5, -1.5, -0.5, 0.5, 1.5), init = 2.25),
  b = list(y = c(1, 1, 3, 1, 0, 1, 2, 4, 13, 31, 81, 214), x = -6:5, init = 2.93),
  c = list(y = c(0, 0, 0, 0, 1, 0, 1, 9, 10, 66, 289, 922), x = -6:5, init = 563),
  d = list(y = c(0, 1, 0, 1, 0, 8), x = -3:2, init = 2.92),
  e = list(y = c(3, 0, 2, 0, 0, 1, 4, 9, 29, 80, 242), x = seq(-5.5, 4.5), init = 1),
  f = list(y = c(3, 0, 0, 0, 3, 1, 2, 4, 12, 31, 83, 223), x = -6:5, init = 2.4),
  g = list(y = c(2, 3, 0, 0, 1, 3, 6, 15, 35), x = seq(-4.5, 3.5), init = 4.49),
  h = list(y = c(3, 0, 0, 0, 3, 1, 2, 5, 16, 48, 149, 458), x = -6:5, init = 1.38),
  # the likelihood of theta at the Poisson fit's means has an inner maximum (edge4)
  i = list(y = c(0, 0, 0, 1, 2, 1, 6, 4, 47, 128), x = -5:4, init = 6.25),
  j = list(y = c(0, 0, 0, 2, 0, 16), x = -3:2, init = 1.28),
  k = list(y = c(0, 0, 0, 0, 0, 1, 2, 6, 3, 8, 52, 217), x = -6:5, init = 300))
tight <- glm.control(epsilon = 1e-13, maxit = 500)
for (nm in names(cases)) {
  cs <- cases[[nm]]; dat <- data.frame(y = cs$y, x = cs$x)
  cat("==", nm, "==\n")
  p <- glm(y ~ x, family = poisson, data = dat, control = tight)
  cat(nm, "poisson : 2ll", format(2 * as.numeric(logLik(p)), digits = 12), "coef", format(unname(coef(p)), digits = 8), " S", format(sum((dat$y - fitted(p))^2 - dat$y), digits = 6), "\n")
  show(paste(nm, "default"), tryw(paste(nm, "default"), glm.nb(y ~ x, data = dat)))
  show(paste(nm, "tight  "), tryw(paste(nm, "tight"), glm.nb(y ~ x, data = dat, control = tight)))
  show(paste(nm, "init   "), tryw(paste(nm, "init"), glm.nb(y ~ x, data = dat, init.theta = cs$init, control = tight)))
  t0 <- tryw(paste(nm, "theta.ml at the Poisson means"), theta.ml(dat$y, fitted(p), limit = 100))
  if (!is.null(t0)) cat(nm, "theta.ml at the Poisson means:", format(as.numeric(t0), digits = 12), "\n")
}
