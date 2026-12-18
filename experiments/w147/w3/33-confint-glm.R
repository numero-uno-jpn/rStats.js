# W3 batch 3, UNRESOLVED-models-1: confint of a glm where R's limit is NA (fuzz135-models cases 1868, 1875, 1893): how
# far R's profile reaches (its default maxsteps 10 and del zmax/5), the limits with maxsteps 100, and the same fits on
# rescaled data. Public calls only.
g <- function(x) paste(sprintf('%.10g', x), collapse = ' ')
w <- function(expr) withCallingHandlers(tryCatch(expr, error = function(e) { cat('  error:', conditionMessage(e), '\n'); NULL }), warning = function(w) { cat('  warning:', conditionMessage(w), '\n'); invokeRestart('muffleWarning') })
reach <- function(pr) for (nm in names(pr)) { z <- pr[[nm]]$z; cat("   ", nm, "z from", g(min(z)), "to", g(max(z)), "in", length(z), "points\n") }
show <- function(label, fit, level) {
  cat(label, "\n")
  cat("  coef", g(coef(fit)), " se", g(sqrt(diag(vcov(fit)))), "\n")
  pr <- w(profile(fit, alpha = (1 - level) / 4)); if (!is.null(pr)) { cat("  default profile:\n"); reach(pr) }
  ci <- w(confint(fit, level = level)); if (!is.null(ci)) cat("  confint lower", g(ci[, 1]), "| upper", g(ci[, 2]), "\n")
  pr2 <- w(profile(fit, alpha = (1 - level) / 4, maxsteps = 200)); if (!is.null(pr2)) { cat("  maxsteps 200:\n"); reach(pr2)
    ci2 <- w(confint(pr2, level = level)); if (!is.null(ci2)) cat("  confint lower", g(ci2[, 1]), "| upper", g(ci2[, 2]), "\n")
    cat("  z of the limits:", g((ci2[, 1] - coef(fit)) / sqrt(diag(vcov(fit)))), "|", g((ci2[, 2] - coef(fit)) / sqrt(diag(vcov(fit)))), "\n") }
}
d1 <- data.frame(s = c(0, 4, 0, 4, 4), f = c(1, 4, 1, 1, 4), x1 = c(-4.97, 0.057, -0.834, 0.787, -3.766), x2 = c(-1.884, -1.116, 0.257, -0.901, 0.12))
show("1868 cauchit", w(glm(cbind(s, f) ~ x1 + x2, family = binomial(link = "cauchit"), data = d1, control = glm.control(epsilon = 1e-10, maxit = 25))), 0.99)
d3 <- data.frame(y = c(1, 0, 0, 0, 1, 0, 1, 0), x1 = c(1.107e-08, 8.45e-09, -7.25e-09, -6.18e-09, 4.71e-09, -8.39e-09, 1.462e-08, -9.19e-09))
show("1893 logit", w(glm(y ~ x1 + I(x1^2), family = binomial, data = d3, control = glm.control(maxit = 50))), 0.95)
d3s <- transform(d3, x1 = x1 * 1e8)
show("1893 logit, x1 times 1e8", w(glm(y ~ x1 + I(x1^2), family = binomial, data = d3s, control = glm.control(maxit = 50))), 0.95)
y <- c(482200000, 272500000, 372800000, 153800000, 28199999.999999996, 34200000, 59400000, 56399999.999999993, 145000000, 731100000, 119400000, 34900000, 147300000, 326500000, 42600000, 93100000, 941499999.99999988, 157000000, 201900000, 268700000, 105000000, 174200000, 118800000, 278700000, 121000000, 146200000, 302600000, 35400000, 169100000, 253100000, 83300000, 306100000, 26900000, 131000000, 244899999.99999997, 354400000, 23900000, 140800000, 94100000, 167900000)
gg <- c("b","b","b","a","a","b","a","a","a","b","a","a","b","a","a","b","b","b","a","a","b","a","b","a","a","a","b","a","a","a","a","a","a","b","a","a","b","a","a","b")
hh <- c("p","p","q","q","p","q","p","p","p","q","p","p","p","q","q","q","q","q","q","p","q","p","q","q","q","p","q","q","q","q","p","q","p","q","q","q","q","p","p","q")
d2 <- data.frame(y = y, g = gg, h = hh)
show("1875 inverse.gaussian log", w(glm(y ~ g * h, family = inverse.gaussian(link = "log"), data = d2, control = glm.control(epsilon = 1e-8))), 0.95)
show("1875 inverse.gaussian log, y / 1e8", w(glm(y / 1e8 ~ g * h, family = inverse.gaussian(link = "log"), data = d2, control = glm.control(epsilon = 1e-8))), 0.95)
