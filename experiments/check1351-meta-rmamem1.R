# 1.35.1 P1 (third part): fuzz1351-tests-meta was killed at 1.2 GB on rma's row 10 of seed 1351001 (REML, test t,
# user weights with one weight 1e8, moderators ~ x, the scale 1e150 with variances 1e300, an outlier). Which part
# needs the memory? One case per process (CASE from the environment: the scale and the estimator). The first runs
# (1e150 alone, and with weights) were killed too; this run varies the scale and the method. Public calls only.
suppressPackageStartupMessages(library(metafor))
case <- Sys.getenv("CASE")
set.seed(3)
k <- 10
vi <- round(runif(k, 0.01, 0.2), 4); yi <- round(rnorm(k, 0.3, sqrt(vi + 0.05)), 3); x <- round(rnorm(k), 2)
w <- sample(1:20, k, TRUE); w[3] <- 1e8
sc <- as.numeric(sub("^s([^-]*).*$", "\\1", case))
if (grepl("outlier", case)) yi[2] <- yi[2] + 50
a <- list(yi = yi * sc, vi = vi * sc^2)
if (grepl("weights", case)) a$weights <- if (grepl("w1e8", case)) w else pmin(w, 20)
if (grepl("mods", case)) a$mods <- x
if (grepl("-DL", case)) a$method <- "DL"
t0 <- proc.time()[[3]]
r <- tryCatch(do.call(function(...) rma(...), a), error = function(e) conditionMessage(e))
cat(case, "seconds", proc.time()[[3]] - t0, if (is.character(r)) r else sprintf("tau2 %.6g", r$tau2), "\n")
