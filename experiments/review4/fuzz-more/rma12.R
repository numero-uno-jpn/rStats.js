# confint.rma.uni of rstats-fuzz rma#12 in other units; the search for the limits has an absolute tolerance
suppressMessages(library(metafor))
yi <- c(-1.3e-7,0.00000185); vi <- c(2.802e-11,1.119e-11)
for (k in c(1, 1e3, 1e5, 2^30)) print(confint(rma(yi * k, vi * k^2, method = "DL")), digits = 8)
