# lmerTest's drop1 of a factor beside its coarsening, by the order of the terms; lm's drop1, and the models compared, for reference
suppressPackageStartupMessages(library(lmerTest)); options(width = 170, digits = 10)
set.seed(4)
d <- data.frame(id = rep(paste0("s", 1:10), each = 6), site = rep(c("a", "b", "c", "d", "a", "c"), 10))
d$region <- ifelse(d$site %in% c("a", "b"), "N", "S")
d$y <- round(rnorm(10)[as.integer(factor(d$id))] + c(a = 0, b = 1.4, c = 0.3, d = 1)[d$site] + rnorm(60), 3)
q <- function(e) suppressMessages(e)
for (rhs in c("region + site", "site + region")) {
  cat("==", rhs, "\n"); f <- q(lmer(as.formula(paste("y ~", rhs, "+ (1 | id)")), data = d))
  print(as.data.frame(q(drop1(f)))["site", ]); print(as.data.frame(drop1(lm(as.formula(paste("y ~", rhs)), data = d), test = "F"))["site", ])
  f0 <- q(lmer(y ~ region + (1 | id), data = d)); cat("parameters with and without site:", length(lme4::fixef(f)), length(lme4::fixef(f0)), "\n")
}
