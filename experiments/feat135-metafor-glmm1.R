# 1.35.0 metafor, the rest, experiment 8: rma.glmm with the measures RR, RD, PLN and PR (the help page names only OR,
# IRR, PLO and IRLN): R's errors (log 4).
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(list(value = coef(e)), error = function(err) list(error = conditionMessage(err)))
b <- dat.bcg
for (m in c("RR", "RD")) for (md in c("UM.FS", "UM.RS", "CM.EL", "CM.AL")) out[[paste0(m, md)]] <- try1(rma.glmm(measure = m, ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, model = md))
for (m in c("PLN", "PR", "PAS", "PFT")) out[[m]] <- try1(rma.glmm(measure = m, xi = tpos, ni = tpos + tneg, data = b))
for (m in c("IRD", "IRSD")) out[[m]] <- try1(rma.glmm(measure = m, x1i = tpos, t1i = tpos + tneg, x2i = cpos, t2i = cpos + cneg, data = b))
out$IR <- try1(rma.glmm(measure = "IR", xi = tpos, ti = tpos + tneg, data = b))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
