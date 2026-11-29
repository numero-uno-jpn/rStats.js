# 1.28.0 experiment 4: shirleyWilliamsTest's method = "boot": candidate permutation schemes written here and compared
# with its p-values at the same seed; the first comparison's p-value (log 4)
suppressPackageStartupMessages({ library(PMCMRplus); library(jsonlite) })
out <- list()
x1 <- c(2.9, 3.0, 2.5, 2.6, 3.2, 3.8, 2.7, 4.0, 2.4, 2.8, 3.4, 3.7, 2.2, 2.0, 1.1, 0.5, 4.4)
g1 <- factor(rep(c("a", "b", "c", "d"), c(5, 4, 5, 3)))
stat <- function(x, g, i) { # Shirley-Williams statistic of dose i (groups 0..i re-ranked), increasing
  keep <- as.integer(g) <= i + 1; xs <- x[keep]; gq <- droplevels(g[keep]); r <- rank(xs); n <- as.vector(table(gq)); R <- as.vector(tapply(r, gq, mean))
  N <- length(xs); tt <- table(xs); v <- N * (N + 1) / 12 - sum(tt^3 - tt) / (12 * (N - 1))
  best <- max(sapply(1:i, function(u) sum(n[(u:i) + 1] * R[(u:i) + 1]) / sum(n[(u:i) + 1])))
  (best - R[1]) / sqrt(v * (1 / n[i + 1] + 1 / n[1])) }
obs <- sapply(1:3, function(i) stat(x1, g1, i))
out$obs <- obs
B <- 200
for (s in c(7, 11)) {
  set.seed(s); r <- suppressMessages(shirleyWilliamsTest(x1, g1, method = "boot", nperm = B)); out[[paste0("R", s)]] <- as.vector(r$p.value)
  # (a) per dose i ascending, permute the subset 0..i
  set.seed(s); pa <- sapply(2:3, function(i) { keep <- as.integer(g1) <= i + 1; xs <- x1[keep]; gq <- droplevels(g1[keep]); tb <- replicate(B, stat(sample(xs), gq, i)); c(ge = mean(abs(tb) >= abs(obs[i])), ge1 = mean(tb >= obs[i])) })
  out[[paste0("a", s)]] <- pa
  # (b) per dose i descending
  set.seed(s); pb <- sapply(3:2, function(i) { keep <- as.integer(g1) <= i + 1; xs <- x1[keep]; gq <- droplevels(g1[keep]); tb <- replicate(B, stat(sample(xs), gq, i)); c(ge = mean(abs(tb) >= abs(obs[i])), ge1 = mean(tb >= obs[i])) })
  out[[paste0("b", s)]] <- pb
  # (c) one permutation of all data per replicate, every dose
  set.seed(s); tb <- replicate(B, { xp <- sample(x1); sapply(1:3, function(i) stat(xp, g1, i)) })
  out[[paste0("c", s)]] <- rbind(ge = rowMeans(abs(tb) >= abs(obs)), ge1 = rowMeans(tb >= obs))
}
out$p1normal <- 2 * pnorm(abs(obs[1]), lower.tail = FALSE)
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
