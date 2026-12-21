# check134-meta3.R: follow-up of check134-meta2 (1.34.0). The plural of metareg's note on studies left out, and which of
# metabias's methods note the studies left out (metabin with a double-zero study, metacont with an sd of 0).
library(jsonlite)
suppressPackageStartupMessages({ library(meta) })
out <- list(R = R.version.string, meta = as.character(packageVersion("meta")))
grab <- function(expr) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message = function(c) { w <<- c(w, paste0("MESSAGE: ", conditionMessage(c))); invokeRestart("muffleMessage") }),
                error = function(e) list(error = conditionMessage(e)))
  if (!is.list(r)) r <- list(value = r)
  r$warnings <- I(w)
  r
}
n1 <- c(20, 30, 25, 3, 40); m1 <- c(5, 6, 5.5, 7, 6.2); s1 <- c(1, 1.5, 1.2, 0.8, 1.3)
n2 <- c(20, 30, 25, 3, 40); m2 <- c(4.5, 5, 5.4, 6, 5.1); s2 <- c(1.1, 1.4, 1, 0.9, 1.2)
res <- list()
two <- suppressWarnings(metacont(n1, m1, replace(replace(s1, 2, 0), 4, 0), n2, m2, s2))
mid <- suppressWarnings(metacont(n1, m1, replace(s1, 3, 0), n2, m2, s2))
res$metareg_two <- grab({ r <- metareg(two, ~ c(1, 2, 3, 4, 5)); list(k = r$k, beta = as.vector(r$beta)) })
res$metareg_none <- grab({ r <- metareg(metacont(n1, m1, s1, n2, m2, s2), ~ c(1, 2, 3, 4, 5)); list(k = r$k) })
for (mb in c("Egger", "Begg", "Thompson")) res[[paste0("bias_cont_", mb)]] <- grab({ b <- metabias(mid, k.min = 3, method.bias = mb); list(stat = unname(b$statistic)) })
e1 <- c(5, 0, 3, 10, 2); en1 <- c(50, 40, 30, 60, 20); e2 <- c(8, 0, 1, 15, 4); en2 <- c(50, 40, 30, 60, 20)
bz <- metabin(e1, en1, e2, en2, sm = "OR")
for (mb in c("Egger", "Begg", "Thompson", "Harbord", "Peters")) res[[paste0("bias_bin_", mb)]] <- grab({ b <- metabias(bz, k.min = 3, method.bias = mb); list(stat = unname(b$statistic)) })
out$res <- res
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE, null = "null", na = "string"))
