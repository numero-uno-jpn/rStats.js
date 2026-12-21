# W3 batch 3, UNRESOLVED-reg-5: confint of polr (profile) where R's lower limit of x1 is NA (fuzz1351-regression-ordinal
# cases 1501, 1607: an outlier of x1 near 248): how far MASS's profile reaches (maxsteps 10, del = zmax / 5) and the
# limits with maxsteps 200. Public calls only.
suppressPackageStartupMessages(library(MASS))
g <- function(x) paste(sprintf('%.10g', x), collapse = ' ')
show <- function(label, d, level) {
  cat(label, "\n")
  f <- polr(y ~ x1 + g, data = d, Hess = TRUE)
  se <- sqrt(diag(vcov(f)))[1:2]; b <- coef(f)[1:2]
  cat("  coef", g(b), " se", g(se), "\n")
  pr <- profile(f, which = 1:2, alpha = (1 - level) / 4)
  for (nm in names(pr)) { z <- pr[[nm]]$z; cat("   default profile", nm, "z from", g(min(z)), "to", g(max(z)), "in", length(z), "points\n") }
  ci <- tryCatch(confint(f, parm = 1:2, level = level), error = function(e) conditionMessage(e)); cat("  confint(f)", if (is.character(ci)) ci else c(g(ci[, 1]), "|", g(ci[, 2])), "\n")
  cat("   x1's profile: z", g(pr$x1$z), "\n   at", g(pr$x1$par.vals[, 1]), "\n")
  pr2 <- profile(f, which = 1, alpha = (1 - level) / 4, maxsteps = 200)
  cat("   maxsteps 200, x1's profile: z", g(pr2$x1$z), "\n   at", g(pr2$x1$par.vals[, 1]), "\n")
}
d1 <- data.frame(y = factor(c("y1","y1","y4",NA,"y4","y1","y3","y3","y4","y2","y3","y4")), x1 = c(248.26,0,0,-1,1,-2,1,0,2,1,0,2), g = c("a","a","a","b","a","c","c","c","a","a","b","a"))
show("1501 (level 0.9)", d1, 0.9)
d2 <- data.frame(y = factor(c("y1","y4","y4","y1","y3","y2","y1","y3","y3","y3","y4","y2","y2")), x1 = c(0,1,1,247.26,1,-1,-2,0,1,0,1,-1,-1), g = c("c","c","b","b","a","a","c","c","b","b","a","a","a"))
show("1607 (level 0.95)", d2, 0.95)
