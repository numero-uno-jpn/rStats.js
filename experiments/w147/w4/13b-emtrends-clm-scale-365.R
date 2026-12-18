# 1.47.0 W4 probe 13: emtrends of a clm with a scale model (scale = ~ B) in each mode, against the difference quotient
# of R's own emmeans at x0 and x0 + h (at = list(x = ...)), by A * B (no averaging over B) and by A; and the variables
# and notes of the reference grids. The data of fuzz1351-gaps-emm case 365 (written by m6-probe13-writer.mjs).
# Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(ordinal) })
D <- data.frame(ord = c("c1", "c2", "c3", "c4", "c1", "c1", "c2", "c4", "c3", "c4", "c3", "c1", "c2", "c1", "c3", "c4", "c3", "c4", "c1", "c3", "c4", "c1", "c1", "c3", "c1", "c1", "c4", "c2", "c1", "c4", "c1", "c1", "c2", "c3", "c3", "c3"), A = c("a1", "a2", "a3", "a1", "a2", "a3", "a1", "a1", "a1", "a1", "a3", "a1", "a1", "a3", "a2", "a2", "a2", "a3", "a1", "a3", "a1", "a1", "a3", "a2", "a3", "a2", "a1", "a1", "a1", "a2", "a3", "a2", "a1", "a2", "a3", "a3"), B = c("b1", "b2", "b1", "b1", "b1", "b2", "b2", "b2", "b1", "b1", "b2", "b1", "b1", "b1", "b2", "b2", "b2", "b2", "b2", "b1", "b2", "b2", "b1", "b1", "b1", "b2", "b1", "b2", "b2", "b2", "b2", "b1", "b1", "b2", "b2", "b1"), x = c(3.9049999999999998, 5.194, 5.8760000000000003, 6.0670000000000002, 3.3119999999999998, 6.7119999999999997, 5.4950000000000001, 4.9610000000000003, 8, 9.8309999999999995, 4.375, 4.976, 4.4089999999999998, 6.827, 9.9009999999999998, 5.2030000000000003, 2.7930000000000001, 6.0449999999999999, 2.1800000000000002, 5.1079999999999997, 6.827, 5.766, 4.5259999999999998, 6.5579999999999998, 2.9049999999999998, 4.0380000000000003, 3.3029999999999999, 4.2210000000000001, 3.9769999999999999, 5.2460000000000004, 5.2329999999999997, 3.5659999999999998, 4.319, 7.4039999999999999, 5.3810000000000002, 5.2169999999999996), stringsAsFactors = FALSE)
D$ord <- factor(D$ord, ordered = TRUE)
fit <- clm(ord ~ A * x, scale = ~ B, data = D)
fit0 <- clm(ord ~ A * x, data = D)
x0 <- mean(D$x)
h <- 0.001 * diff(range(D$x))
cat("x0", format(x0, digits = 17), "h", format(h, digits = 17), "\n")
est <- function(g) { s <- as.data.frame(summary(g)); s[[which(names(s) %in% c("emmean", "prediction", "mean.class", "cumprob", "cum.prob", "exc.prob", "prob", "x.trend", "estimate"))[1]]] }
for (f in list(list("scaled", fit), list("plain", fit0))) for (m in c("latent", "linear.predictor", "cum.prob", "exc.prob", "prob", "mean.class")) for (sp in c("A", "A*B")) {
  ff <- f[[2]]
  specs <- if (sp == "A") ~ A else ~ A * B
  r <- tryCatch({
    et <- emtrends(ff, specs, var = "x", mode = m)
    s <- summary(et)
    e0 <- emmeans(ff, specs, mode = m, at = list(x = x0))
    e1 <- emmeans(ff, specs, mode = m, at = list(x = x0 + h))
    fd <- (est(e1) - est(e0)) / h
    cat(sprintf("%-6s %-16s %-4s trend: %s\n", f[[1]], m, sp, paste(format(s[[grep("trend", names(s))]], digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s SE:    %s\n", f[[1]], m, sp, paste(format(s$SE, digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s FD:    %s\n", f[[1]], m, sp, paste(format(fd, digits = 7), collapse = " ")))
    cat(sprintf("%-6s %-16s %-4s mesg:  %s\n", f[[1]], m, sp, paste(attr(s, "mesg"), collapse = " | ")))
    cat(sprintf("%-6s %-16s %-4s cols:  %s\n", f[[1]], m, sp, paste(names(s), collapse = " ")))
  }, error = function(e) cat(sprintf("%-6s %-16s %-4s ERROR %s\n", f[[1]], m, sp, conditionMessage(e))))
}
rg <- ref_grid(fit, mode = "mean.class")
cat("ref_grid scaled mean.class levels:\n"); print(rg@levels)
rg2 <- ref_grid(fit)
cat("ref_grid scaled latent levels:\n"); print(rg2@levels)
print(summary(rg2))
