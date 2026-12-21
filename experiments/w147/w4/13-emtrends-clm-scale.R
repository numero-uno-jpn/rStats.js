# 1.47.0 W4 probe 13: emtrends of a clm with a scale model (scale = ~ B) in each mode, against the difference quotient
# of R's own emmeans at x0 and x0 + h (at = list(x = ...)), by A * B (no averaging over B) and by A; and the variables
# and notes of the reference grids. The data of fuzz1351-gaps-emm case 361 (written by m6-probe13-writer.mjs).
# Public calls only.
suppressPackageStartupMessages({ library(emmeans); library(ordinal) })
D <- data.frame(ord = c("c1", "c2", "c3", "c4", "c4", "c4", "c1", "c3", "c2", "c2", "c1", "c3", "c4", "c2", "c3", "c1", "c4", "c2", "c1", "c4", "c2", "c4", "c2", "c4"), A = c("a1", "a2", "a3", "a1", "a2", "a3", "a1", "a1", "a1", "a3", "a1", "a2", "a1", "a2", "a2", "a1", "a2", "a2", "a1", "a1", "a1", "a3", "a1", "a2"), B = c("b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b2", "b1", "b1", "b2", "b1", "b1", "b2", "b2", "b1", "b1", "b2", "b1", "b2", "b1", "b2", "b1"), x = c(1.2150000000000001, 4.2000000000000002, 7.407, 4.6980000000000004, 6.9580000000000002, 8.4039999999999999, 7.6799999999999997, 3.403, 3.6120000000000001, 6.6680000000000001, 8.7370000000000001, 4.9199999999999999, 4.7050000000000001, 4.2400000000000002, 4.7880000000000003, 4.1600000000000001, 4.9379999999999997, 7.9160000000000004, 2.0910000000000002, 2.1549999999999998, 4.984, 9.5719999999999992, 9.7200000000000006, 6.048), stringsAsFactors = FALSE)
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
