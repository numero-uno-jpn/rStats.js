# 1.35.0 metafor, the rest (experiments/feat135-metafor-log.md): the help pages read (printed as text; no source).
# rma.uni (PMM, GENQ, GENQM), rma.mv (R, spatial, CAR, GEN, sparse), robust (clubSandwich), vcalc (time2, rvars),
# rma.glmm (RR, RD, PLN, PR), misc-models.
suppressPackageStartupMessages({ library(metafor) })
for (tp in c("rma.uni", "rma.mv", "robust", "vcalc", "rma.glmm", "misc-models", "misc-options", "confint.rma", "predict.rma", "weights.rma")) print(help(tp, package = "metafor", help_type = "text"))
cat("clubSandwich installed:", "clubSandwich" %in% rownames(installed.packages()), "\n")
cat("metafor", format(packageVersion("metafor")), "\n")
