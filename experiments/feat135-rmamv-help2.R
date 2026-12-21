# 1.35.0 rma.mv (experiments/feat135-rmamv-log.md): the help pages of the example datasets (printed as text; no source).
suppressPackageStartupMessages({ library(metafor) })
for (tp in c("dat.ishak2007", "dat.fine1993", "dat.maire2019", "dat.obrien2003", "dat.moura2021", "dat.lim2014")) print(help(tp, package = "metadat", help_type = "text"))
cat("sp", "sp" %in% rownames(installed.packages()), "\n")
cat("geosphere", "geosphere" %in% rownames(installed.packages()), "\n")
