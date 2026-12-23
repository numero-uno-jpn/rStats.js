# OUT-1: the side of the filled studies, in the words of meta and metafor
suppressPackageStartupMessages({ library(meta); library(metafor) }); cat("meta", as.character(packageVersion("meta")), "metafor", as.character(packageVersion("metafor")), "\n")
y <- c(.10, .15, .12, .20, .30, .45, .60, .80, .95); s <- c(.05, .06, .07, .10, .15, .20, .25, .30, .35)
one <- function(tag, y, ...) { m <- meta::trimfill(metagen(y, s), ...); f <- m$TE[-seq_along(y)]; cat(tag, "| k0", m$k0, "left", m$left, "| filled at", round(f, 3), "| observed", range(y), "| pooled", m$TE.random, "\n") }
one("meta, small studies large", y); one("meta, mirrored", -y); one("meta left = TRUE", y, left = TRUE); one("meta left = FALSE", y, left = FALSE)
r <- metafor::trimfill(rma(y, s^2)); cat("metafor side", r$side, "k0", r$k0, "filled at", round(r$yi.f[r$fill], 3), "\n")
