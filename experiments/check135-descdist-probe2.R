# 1.35.0 descdist probe 2 (experiments/check135-descdist-log.md): probe 1's mixture for dchisq(27709.43, 30, ncp = 1e4)
# did not reach the terms that matter there (j near (x - df) / 2); here the sum runs over every j that can matter. And
# the central qt with df = 0.1 far in the upper tail: R's pt (central) at R's and at rStats.js's quantiles. Public
# functions only. One JSON document on stdout.
suppressPackageStartupMessages(library(jsonlite))
num <- function(v) I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", v)))))
lse <- function(l) { m <- max(l); if (!is.finite(m)) return(m); m + log(sum(exp(l - m))) }
out <- list()
x <- 27709.42944606249; df <- 30; ncp <- 10000
j <- 0:40000
w <- dpois(j, ncp / 2, log = TRUE)
lt <- w + dchisq(x, df + 2 * j, log = TRUE)
out$dchisq <- list(x = num(x), df = num(df), ncp = num(ncp), logd = num(lse(lt)), jmax = num(j[which.max(lt)]),
  logupper = num(lse(w + pchisq(x, df + 2 * j, lower.tail = FALSE, log.p = TRUE))),
  R = num(c(dchisq(x, df, ncp = ncp, log = TRUE), pchisq(x, df, ncp = ncp, lower.tail = FALSE, log.p = TRUE))))
# qt(-1.000000082790371e-10, 0.1, log.p = TRUE) (the lower tail at 1 - 1e-10): R's answer and rStats.js's
q2 <- c(R = 1.6044377377360633e+96, js = 1.6044243781593734e+96)
out$qt <- list(q = num(q2), Rq = num(qt(-1.000000082790371e-10, 0.1, log.p = TRUE)),
  upper = num(pt(q2, 0.1, lower.tail = FALSE)), logupper = num(pt(q2, 0.1, lower.tail = FALSE, log.p = TRUE)),
  target = num(-expm1(-1.000000082790371e-10)))
cat(toJSON(list(R = R.version.string, probe = out), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
