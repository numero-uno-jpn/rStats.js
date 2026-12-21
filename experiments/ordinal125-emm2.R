# 1.25.0 experiment 9: emmeans on a clm fit with a location column aliased within the location design (non-estimable
# grid rows), and joint_tests of a clm fit (log 9)
suppressPackageStartupMessages({ library(ordinal); library(emmeans); library(jsonlite) })
out <- list()
tab <- function(x) { s <- as.data.frame(summary(x)); list(table = s, mesg = attr(summary(x), "mesg")) }
d <- wine; d$g <- factor(ifelse(d$temp == "cold" & d$contact == "yes", "a", "b"))
f <- clm(rating ~ temp * contact + g, data = d)
out$coef <- coef(f)
out$emm <- tab(emmeans(f, ~ temp | contact))
out$rg <- tab(ref_grid(f))
out$emmProb <- tab(emmeans(f, ~ temp, mode = "mean.class"))
out$joint <- as.data.frame(joint_tests(clm(rating ~ temp * contact, data = wine)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "string"))
