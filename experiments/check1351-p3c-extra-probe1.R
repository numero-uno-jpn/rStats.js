# 1.35.1 P3 (p3c): probe 1 of fuzz1351-distributions-extra (experiments/check1351-p3a-log.md section 4). Run:
# Rscript --vanilla - < experiments/check1351-p3c-extra-probe1.R. Public calls only.
suppressPackageStartupMessages(library(extraDistr))
p <- function(label, v) cat(label, ":", sprintf("%.17g", v), "\n")
# dpareto at x = b with a huge shape
p("dpareto(0.726, a, 0.726) for a = 2, 1e10, 1e15, 1e16, 1e20, 7.08e54", dpareto(0.726, c(2, 1e10, 1e15, 1e16, 1e20, 7.0829914636372177e+54), 0.726))
p("dpareto(0.726 * (1 + 1e-15), 7.08e54, 0.726)", dpareto(0.726 * (1 + 1e-15), 7.0829914636372177e+54, 0.726))
p("dpareto(1, 1e16, 1, log)", dpareto(1, 1e16, 1, log = TRUE))
# dkumar at 0 and 1 where a b overflows
p("dkumar(c(0, 0.5, 1), 2.59e290, 1.28e131)", suppressWarnings(dkumar(c(0, 0.5, 1), 2.5889309599055277e+290, 1.2787106934607373e+131)))
p("dkumar(c(0, 0.5), 2, 3)", dkumar(c(0, 0.5), 2, 3))
# qinvgamma's cap
p("qinvgamma(c(0.9999993, 1 - 4.4e-16), 0.00148, 1.08e-212)", qinvgamma(c(0.99999930165404827, 0.99999999999999956), 0.0014818718290995029, 1.0839521963128287e-212))
p("qgamma(c(7e-7, 4.4e-16), 0.00148, lower = TRUE)", qgamma(c(1 - 0.99999930165404827, 1 - 0.99999999999999956), 0.0014818718290995029))
