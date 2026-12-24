for (p in c("WebPower", "exact2x2", "epiR", "pROC", "mcr", "polycor", "irr", "lme4")) cat(p, requireNamespace(p, quietly = TRUE), "\n")
