# The limits of effectsize's eta/omega/epsilon squared against the root of the noncentral F distribution
data <- data.frame(y = c(10.1, 9.8, 11.2, 10.5, 9.9, 11.5, 12.1, 11.8, 10.9, 12.6, 12.9, 13.4, 12.2, 13.8, 14.1),
  g = rep(c("a", "b", "c"), each = 5), h = rep(c("p", "q"), length.out = 15))
fit <- aov(y ~ g * h, data = data)
for (f in c("eta_squared", "omega_squared", "epsilon_squared")) for (ci in c(0.8, 0.9, 0.95, 0.99)) for (partial in c(TRUE, FALSE)) {
  e <- as.data.frame(getExportedValue("effectsize", f)(fit, partial = partial, ci = ci, verbose = FALSE))
  es <- e[[2]]; df1 <- c(2, 1, 2); df2 <- 9
  # effectsize turns the effect into F, F into limits of the noncentrality, and back
  F <- (es / df1) / ((1 - es) / df2)
  low <- mapply(function(F, df1) if (pf(F, df1, df2) < ci) 0 else { ncp <- uniroot(function(l) pf(F, df1, df2, ncp = l) - ci, c(0, 1000), tol = 1e-12)$root; ncp / (ncp + df2) }, F, df1)
  cat(sprintf("%-16s ci %.2f partial %-5s R %s | root %s\n", f, ci, partial, paste(sprintf("%.8f", e$CI_low), collapse = " "), paste(sprintf("%.8f", low), collapse = " ")))
}
