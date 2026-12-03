source("/oracle/_htest.R")
suppressPackageStartupMessages(library(epiR))

# epiR's epi.sssimpleestb and epi.sssimpleestc (fixture epiSimpleest; 1.35.0, oracle/samplesize-behaviour.md section
# "1.35.0: epiR's simple estimation"): the sample size to estimate a proportion (with sensitivity and specificity) or a
# mean by simple random sampling.
#   Arguments: fn, N (absent: NA), Py or xbar and sigma, epsilon, error, se, sp, nfractional, conf.level.
#   Expected: value.

cases <- list()
add <- function(...) cases[[length(cases) + 1]] <<- list(...)
for (nf in c(FALSE, TRUE)) {
  add(fn = "b", Py = 0.15, epsilon = 0.20, error = "relative", se = 1, sp = 1, nfractional = nf, conf.level = 0.95)
  add(fn = "b", Py = 0.15, epsilon = 0.03, error = "absolute", se = 1, sp = 1, nfractional = nf, conf.level = 0.95)
  add(fn = "b", Py = 0.15, epsilon = 0.20, error = "relative", se = 0.94, sp = 0.88, nfractional = nf, conf.level = 0.95)
  add(fn = "b", N = 1000, Py = 0.15, epsilon = 0.20, error = "relative", se = 0.94, sp = 0.88, nfractional = nf, conf.level = 0.95)
  add(fn = "b", N = 1000, Py = 0.3, epsilon = 0.05, error = "absolute", se = 0.9, sp = 0.95, nfractional = nf, conf.level = 0.9)
  add(fn = "b", Py = 0.5, epsilon = 0.1, error = "relative", se = 0.8, sp = 0.99, nfractional = nf, conf.level = 0.99)
  add(fn = "b", N = 50, Py = 0.02, epsilon = 0.01, error = "absolute", se = 0.99, sp = 0.97, nfractional = nf, conf.level = 0.95)
  add(fn = "b", Py = 0, epsilon = 0.01, error = "absolute", se = 0.9, sp = 0.95, nfractional = nf, conf.level = 0.95)
  add(fn = "c", N = 20, xbar = 75, sigma = 15, epsilon = 0.20, error = "relative", nfractional = nf, conf.level = 0.95)
  add(fn = "c", N = 278, xbar = 200, sigma = 30, epsilon = 10, error = "absolute", nfractional = nf, conf.level = 0.95)
  add(fn = "c", xbar = 200, sigma = 30, epsilon = 10, error = "absolute", nfractional = nf, conf.level = 0.95)
  add(fn = "c", xbar = 200, sigma = 30, epsilon = 0.05, error = "relative", nfractional = nf, conf.level = 0.9)
  add(fn = "c", N = 1, xbar = 5, sigma = 2, epsilon = 0.1, error = "relative", nfractional = nf, conf.level = 0.95)
  add(fn = "c", N = 100000, xbar = -5, sigma = 2, epsilon = 0.1, error = "relative", nfractional = nf, conf.level = 0.8)
}

write_htest_fixture("epiSimpleest", cases, function(a) {
  N <- if (is.null(a$N)) NA else a$N
  r <- if (a$fn == "b") epi.sssimpleestb(N = N, Py = a$Py, epsilon = a$epsilon, error = a$error, se = a$se, sp = a$sp,
                                        nfractional = a$nfractional, conf.level = a$conf.level)
       else epi.sssimpleestc(N = N, xbar = a$xbar, sigma = a$sigma, epsilon = a$epsilon, error = a$error,
                             nfractional = a$nfractional, conf.level = a$conf.level)
  list(value = num2str(r))
})
