# 1.35.1 P1 (third part): which inputs make pROC's ci.coords run out of memory (killed at 1.2 GB in P1)? One case per
# process (CASE from the environment): a constant predictor at a given threshold and at the best one, data that an
# offset of 1e8 and the scale 1e-300 make constant, and a small sample with ties and NA (not constant). Public calls.
suppressPackageStartupMessages(library(pROC))
case <- Sys.getenv("CASE")
set.seed(1)
co <- switch(case,
  constGiven = list(controls = rep(0.3, 6), cases = rep(0.3, 5), x = 0.5, policy = "stop"),
  constBest = list(controls = rep(0.3, 6), cases = rep(0.3, 5), x = "best", policy = "stop"),
  constBestRandom = list(controls = rep(0.3, 6), cases = rep(0.3, 5), x = "best", policy = "random"),
  offsetTiny = list(controls = c(0.1, 0.2, 0.3) * 1e-300 + 1e8, cases = c(0.4, 0.5) * 1e-300 + 1e8, x = "best", policy = "stop"),
  smallTiesNA = list(controls = c(0.2, 0.2, NA, 0.6), cases = c(0.6, 1, 1.2), x = "best", policy = "stop"),
  twoValues = list(controls = c(1, 1, 2), cases = c(2, 2), x = "best", policy = "stop"))
r <- roc(controls = co$controls, cases = co$cases, quiet = TRUE)
cat(case, "curve thresholds", length(r$thresholds), "\n")
t0 <- proc.time()[[3]]
res <- tryCatch(ci.coords(r, x = co$x, input = "threshold", best.policy = co$policy, boot.n = 200), error = function(e) conditionMessage(e))
cat(case, "seconds", proc.time()[[3]] - t0, "\n")
print(res)
