# 1.35.0 mixed models (experiments/feat135-mixed-log.md): the help pages read (printed as text; no source).
# bootMer, confint.merMod (method = "boot", boot.type), simulate.merMod (newdata, newparams, allow.new.levels),
# profile.merMod (nAGQ > 1).
suppressPackageStartupMessages(library(lme4))
for (tp in c("bootMer", "confint.merMod", "simulate.merMod", "profile-methods", "lme4-package")) print(help(tp, package = "lme4", help_type = "text"))
