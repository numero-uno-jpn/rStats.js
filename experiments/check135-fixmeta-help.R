# 1.34.1 fix of the meta-analysis errors (experiments/check135-fixmeta-log.md): the help pages read for the fixes
# (printed as text; no source). rma.uni (Fisher scoring, SJ, knha), confint.rma (the empty Q-profile set),
# metabias (Harbord, Thompson), metabin (Q.Cochrane), metaprop (null.effect), escalc (Inf recoded), rma.mh.
suppressPackageStartupMessages({ library(metafor); library(meta) })
for (tp in c("rma.uni", "confint.rma", "escalc", "rma.mh", "rma.peto", "regtest", "predict.rma")) print(help(tp, package = "metafor", help_type = "text"))
for (tp in c("metabias", "metabin", "metaprop", "meta-package")) print(help(tp, package = "meta", help_type = "text"))
