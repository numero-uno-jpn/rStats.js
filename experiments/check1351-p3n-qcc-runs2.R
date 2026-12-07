# 1.35.1 P3n: probe 2: case 665 of fuzz1351-descriptive-qcc as recorded (xbar.one, sizes 0.861, center 1.728, SD,
# newsizes 0.848 without newdata, confidence.level 0.475, k -0.192) with qcc.options(run.length = 16), and without the
# options one at a time. Run: Rscript --vanilla - < experiments/check1351-p3n-qcc-runs2.R. Public calls only.
suppressPackageStartupMessages(library(qcc))
x <- c(100000007.65700001, 99999999.813999996, 100000001.147, 99999993.623999998, 100000363.05190973, 99999998.078999996, 99999996.239999995, 99999997.590000004, 100000000.632, 99999997.671000004, 100000004.25300001, 99999998.929000005)
qcc.options(run.length = 16)
show <- function(lab, a) { q <- do.call(function(...) qcc(x, type = "xbar.one", plot = FALSE, ...), a); cat(lab, ": runs", q$violations$violating.runs, "\n") }
all <- list(sizes = 0.861, center = 1.728, std.dev = "SD", newsizes = 0.848, confidence.level = 0.475, k = -0.192)
show("all", all)
for (n in names(all)) show(paste("without", n), all[setdiff(names(all), n)])
