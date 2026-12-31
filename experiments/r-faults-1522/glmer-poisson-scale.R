# glmer (poisson) with a covariate near 2e-7 and its square (R 4.6.2, lme4)
suppressPackageStartupMessages(library(lme4))
print(packageVersion("lme4"))
d <- data.frame(
  x1 = c(3.2e-7, 2.6e-7, 1.7e-7, 2.1e-7, 2.7e-7, 1.7e-7, 1.2e-7, 1.8e-7, 2.6e-7, 3.2e-7, 1.4e-7, 1.7e-7, 2e-7, 1.5e-7, 1.3e-7, 2.1e-7, 2.1e-7, 1.5e-7, 2.3e-7, 2.3e-7, 1.7e-7, 1.3e-7, 1.3e-7, 2.8e-7, 3.1e-7, 2.7e-7, 1.6e-7, 2e-7, 2.9e-7, 1.9e-7, 2.2e-7, 2.1e-7, 2.2e-7, 2.3e-7, 1.5e-7, 1e-7, 1.8e-7, 1.8e-7, 2.2e-7, 1.9e-7, 1.7e-7, 8e-8, 1.6e-7, 2.7e-7, 2.2e-7, 1.7e-7, 1.8e-7, 2.1e-7, 2.3e-7, 1.9e-7, 6e-8, 2.5e-7, 2e-7, 1.7e-7, 1.6e-7, 1.9e-7, 1.1e-7, 1.8e-7, 2.5e-7, 2e-7, 2.5e-7, 2.3e-7, 1.7e-7, 1.3e-7, 2.2e-7, 1.5e-7, 2.4e-7, 1.9e-7, 1.1e-7, 2.2e-7, 1.9e-7, 2.9e-7),
  id = c("s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "s9", "s10", "s1", "s2"),
  y = c(3, 5, 6, 12, 2, 3, 0, 0, 0, 4, 2, 6, 5, 2, 1, 2, 2, 1, 1, 4, 4, 1, 10, 6, 0, 4, 2, 3, 2, 2, 4, 1, 10, 6, 1, 1, 1, 1, 2, 1, 2, 2, 5, 6, 4, 4, 1, 3, 1, 1, 0, 9, 5, 9, 2, 2, 0, 2, 1, 5, 3, 7, 10, 2, 1, 0, 5, 5, 2, 2, 8, 7))
show_fit <- function(label, f) { r <- tryCatch(withCallingHandlers(f(), warning = function(w) { cat("   warning:", conditionMessage(w), "\n"); invokeRestart("muffleWarning") }), error = function(e) { cat(label, ": error:", conditionMessage(e), "\n"); NULL }); if (!is.null(r)) cat(label, ": logLik", format(as.numeric(logLik(r)), digits = 10), "\n") }
show_fit("glm without id, x1", function() glm(y ~ x1 + I(x1^2), data = d, family = poisson))
show_fit("glmer, x1", function() glmer(y ~ x1 + I(x1^2) + (1 | id), data = d, family = poisson))
show_fit("glmer, x1, tolPwrss 1e-12", function() glmer(y ~ x1 + I(x1^2) + (1 | id), data = d, family = poisson, control = glmerControl(tolPwrss = 1e-12)))
d$z <- d$x1 * 1e7
show_fit("glmer, z = 1e7 x1", function() glmer(y ~ z + I(z^2) + (1 | id), data = d, family = poisson))
show_fit("glmer, z = 1e7 x1, tolPwrss 1e-12", function() glmer(y ~ z + I(z^2) + (1 | id), data = d, family = poisson, control = glmerControl(tolPwrss = 1e-12)))
