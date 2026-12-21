# 1.30.0 experiment 27: anova of two loess fits (F test from the RSS and the approximate deltas), and scale / shift equivariance of
# loess in one predictor (interpolate and direct)
suppressPackageStartupMessages(library(jsonlite))
num <- function(x) unname(as.vector(x))
out <- list()
cd <- data.frame(u = cars[[1]], v = cars[[2]])
fa <- loess(v ~ u, cd, span = 0.8, degree = 1); fb <- loess(v ~ u, cd, span = 0.4, degree = 2)
an <- anova(fa, fb)
rss <- c(sum(residuals(fa)^2), sum(residuals(fb)^2)); d1 <- c(fa$one.delta, fb$one.delta); d2 <- c(fa$two.delta, fb$two.delta)
out$anova <- list(ENP = an$ENP, RSS = an$RSS, F = an[[3]], P = an[[4]], rss = rss, d1 = d1, d2 = d2, enp = c(fa$enp, fb$enp), n = nrow(cd))
# candidates: numerator df = d1_a - d1_b ; denominator df = d1_b^2 / d2_b ; F = ((rss_a - rss_b) / (d1_a - d1_b)) / (rss_b / d1_b)
dfn <- d1[1] - d1[2]
Fc <- ((rss[1] - rss[2]) / dfn) / (rss[2] / d1[2])
out$cand <- list(F = Fc, dfn = dfn, dfd = d1[2]^2 / d2[2], p_a = pf(Fc, dfn^2 / (d2[1] - d2[2]), d1[2]^2 / d2[2], lower.tail = FALSE),
  p_b = pf(Fc, dfn, d1[2]^2 / d2[2], lower.tail = FALSE), p_c = pf(Fc, (d1[1] - d1[2])^2 / (d2[1] - d2[2]), d1[2]^2 / d2[2], lower.tail = FALSE),
  dfn_a = dfn^2 / (d2[1] - d2[2]))
out$anova_attrs <- list(names = names(attributes(an)))
# equivariance
x <- cars[[1]]; y <- cars[[2]]
base_i <- num(fitted(loess(y ~ x, data.frame(x = x, y = y))))
base_d <- num(fitted(loess(y ~ x, data.frame(x = x, y = y), control = loess.control(surface = "direct"))))
chk <- function(nm, xx, yy) {
  fi <- tryCatch(num(fitted(loess(y ~ x, data.frame(x = xx, y = yy)))), error = function(e) conditionMessage(e))
  fd <- tryCatch(num(fitted(loess(y ~ x, data.frame(x = xx, y = yy), control = loess.control(surface = "direct")))), error = function(e) conditionMessage(e))
  s <- if (is.numeric(yy) && all(yy == y * 1e8)) 1e8 else if (is.numeric(yy) && all(yy == y * 1e-8)) 1e-8 else 1
  out[[nm]] <<- list(interp = if (is.numeric(fi)) max(abs(fi / s - base_i)) else fi, direct = if (is.numeric(fd)) max(abs(fd / s - base_d)) else fd)
}
chk("x_1e8", x * 1e8, y); chk("x_1e-8", x * 1e-8, y); chk("x_shift1e8", x + 1e8, y); chk("x_shift1e12", x + 1e12, y)
chk("y_1e8", x, y * 1e8); chk("y_1e-8", x, y * 1e-8); chk("y_shift1e8", x, y + 1e8)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
