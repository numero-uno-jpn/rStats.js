# 1.35.0 rma.mv's R, spatial, CAR, GEN structures and sparse (experiments/feat135-rmamv-log.md): the help pages read
# (printed as text; no source).
suppressPackageStartupMessages({ library(metafor) })
for (tp in c("rma.mv", "misc-options", "dat.konstantopoulos2011", "dat.moura2021", "dat.besson2016", "dat.crede2010", "dat.berkey1998")) {
  h <- tryCatch(help(tp, package = c("metafor", "metadat"), help_type = "text"), error = function(e) NULL)
  print(h)
}
cat("metafor", format(packageVersion("metafor")), "\n")
cat("ape", "ape" %in% rownames(installed.packages()), "\n")
cat("Matrix", "Matrix" %in% rownames(installed.packages()), "\n")
