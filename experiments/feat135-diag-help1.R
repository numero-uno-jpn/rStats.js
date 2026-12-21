# 1.35.0 diagnosis, agreement, survival and power (experiments/feat135-diag-log.md): the help pages read (printed as
# text; no source). survival: residuals.coxph, summary.survfit (scale), print.survfit; cmprsk: crr (cengroup).
suppressPackageStartupMessages({ library(survival); library(cmprsk) })
for (tp in c("residuals.coxph", "summary.survfit", "print.survfit")) print(help(tp, package = "survival", help_type = "text"))
print(help("crr", package = "cmprsk", help_type = "text"))
