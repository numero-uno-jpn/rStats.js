source("/oracle/_htest.R")
suppressPackageStartupMessages(library(pROC))

# smooth(roc) (fixture smoothRoc; 1.35.0, oracle/roc-behaviour.md sections 8 and "1.35.0"): binormal and density
# smoothing.
#   Arguments: controls, cases, direction, method, n, bw (a number, or a rule's name), adjust, kernel.
#   Expected: sensitivities, specificities (the n + 2 points as pROC stores them), auc (auc() of the smoothed curve),
#   coefficients (binormal: lm's intercept and slope). Errors as {"error": message}.

set.seed(20261203)
cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
d1 <- list(controls = round(rnorm(40), 1), cases = round(rnorm(30, 1.2, 1.3), 1))
d2 <- list(controls = round(rexp(60), 2), cases = round(rexp(25, 0.4), 2))
d3 <- list(controls = c(1, 2, 2, 3, 5, 7), cases = c(2, 4, 5, 5, 8, 9, 10))
d4 <- list(controls = round(rnorm(200, 0, 2), 0), cases = round(rnorm(150, 1.5, 2), 0))     # heavy ties
for (d in list(d1, d2, d3, d4)) {
  add(controls = d$controls, cases = d$cases, method = "binormal")
  add(controls = d$controls, cases = d$cases, method = "density")
}
add(controls = -d1$controls, cases = -d1$cases, method = "binormal")                        # direction ">"
add(controls = -d1$controls, cases = -d1$cases, method = "density")
add(controls = d1$controls, cases = d1$cases, method = "binormal", direction = ">")         # AUC below 0.5
add(controls = d1$controls, cases = d1$cases, method = "density", direction = ">")
add(controls = d1$controls, cases = d1$cases, method = "binormal", n = 100)
add(controls = d1$controls, cases = d1$cases, method = "density", n = 100)
add(controls = d1$controls, cases = d1$cases, method = "density", bw = 0.3)
add(controls = d1$controls, cases = d1$cases, method = "density", bw = "nrd")
add(controls = d2$controls, cases = d2$cases, method = "density", adjust = 2)
add(controls = d2$controls, cases = d2$cases, method = "density", kernel = "epanechnikov")
add(controls = d2$controls, cases = d2$cases, method = "density", kernel = "rectangular", bw = 0.5)
add(controls = c(1, 2), cases = c(3, 4), method = "binormal")                                 # error: one point
add(controls = c(1, 2, 3), cases = c(2, 4), method = "binormal")
add(controls = c(1, 2, 3), cases = c(2, 4), method = "density")

write_htest_fixture("smoothRoc", cases, function(a) {
  r <- call_with(roc, list(controls = a$controls, cases = a$cases, direction = a$direction, quiet = TRUE))
  s <- call_with(smooth, list(roc = r, method = a$method, n = a$n, bw = a$bw, adjust = a$adjust, kernel = a$kernel))
  out <- list(sensitivities = I(num2str(s$sensitivities)), specificities = I(num2str(s$specificities)),
              auc = num2str(as.numeric(s$auc)), direction = s$direction)
  if (!is.null(s$model)) out$coefficients <- I(num2str(unname(coef(s$model))))
  out
}, warnings = TRUE)
