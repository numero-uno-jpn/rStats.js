# lmerTest::step with a factor that is a coarsening of another (region of a site): which terms are tested, and how
suppressPackageStartupMessages(library(lmerTest)); options(width = 170, digits = 10)
set.seed(4)
d <- data.frame(id = rep(paste0("s", 1:10), each = 6), x = rep(1:6, 10), site = rep(c("a", "b", "c", "d", "a", "c"), 10)[c(1:60)])
d$region <- ifelse(d$site %in% c("a", "b"), "N", "S"); d$dup <- ifelse(d$region == "N", "p", "q"); d$x2 <- 2 * d$x
d$y <- round(rnorm(10)[as.integer(factor(d$id))] + 0.05 * d$x + c(a = 0, b = 1.4, c = 0.3, d = 1)[d$site] + rnorm(60), 3)
cat("y", paste(d$y, collapse = ","), "\n")
for (rhs in c("x + region + site", "x + site + region", "region + dup", "x + x2 + region", "x + region * site", "region + site")) {
  f <- suppressMessages(lmer(as.formula(paste("y ~", rhs, "+ (1 | id)")), data = d))
  cat("==", rhs, "\n-- drop1\n"); print(as.data.frame(suppressMessages(drop1(f))))
  s <- suppressMessages(step(f, reduce.random = FALSE)); cat("-- step\n"); print(as.data.frame(s$fixed)); cat("final", format(formula(get_model(s))), "\n")
}
