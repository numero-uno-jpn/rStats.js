# 1.35.0 pROC (experiments/feat135-diag-log.md): the help pages of smooth, multiclass.roc, ci.coords, ci.thresholds
# (printed as text; no source).
suppressPackageStartupMessages(library(pROC))
for (tp in c("smooth", "multiclass.roc", "ci.coords", "ci.thresholds")) print(help(tp, package = "pROC", help_type = "text"))
