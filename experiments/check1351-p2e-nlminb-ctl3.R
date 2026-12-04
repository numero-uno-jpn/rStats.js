# 1.35.1 P2e (NEW-num-13): the lower bound of scale.init that R accepts, and -Inf in the message; public calls only
f <- function(x) (x[1] - 1) * (x[1] - 1) + (x[2] - 2) * (x[2] - 2) + 3
msg <- function(k, v) { ctl <- list(); ctl[[k]] <- v; nlminb(c(0.5, 0.5), f, control = ctl)$message }
for (v in c(-1, -1.5, -2, -3, -5, -10, -100, -1e3, -1e5, -1e9, -1e10)) cat("scale.init", v, ":", msg("scale.init", v), "\n")
lo <- -1e10; hi <- -1
for (i in 1:80) { m <- -sqrt(lo * hi); if (grepl("out of range", msg("scale.init", m))) lo <- m else hi <- m }
cat("scale.init bound between", sprintf("%.17g", lo), "and", sprintf("%.17g", hi), "\n")
for (k in c("abs.tol", "x.tol", "step.min", "scale.init", "diff.g")) cat(k, "-Inf :", msg(k, -Inf), "\n")
