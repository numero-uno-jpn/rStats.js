# 1.35.0 pROC smooth, second probe (experiments/feat135-diag-log.md): the density smoothing's sensitivities and
# specificities against candidate cumulations of the two kernel densities on a common grid.
suppressPackageStartupMessages(library(pROC))
options(digits = 17)
set.seed(2)
ctrl <- round(rnorm(40), 1); cas <- round(rnorm(30, 1.2, 1.3), 1)
r <- roc(controls = ctrl, cases = cas, quiet = TRUE)
sd <- smooth(r, method = "density")
SE <- sd$sensitivities; SP <- sd$specificities
cat("first/last 4 se:", head(SE, 4), "|", tail(SE, 4), "\n"); cat("first/last 4 sp:", head(SP, 4), "|", tail(SP, 4), "\n")
x <- c(ctrl, cas)
for (bwk in c("all", "sep")) for (rng in c("3bw", "cut3each", "default")) {
  bw <- bw.nrd0(x)
  from <- min(x) - 3 * bw; to <- max(x) + 3 * bw
  dens <- function(v) if (rng == "default") density(v, bw = bw, n = 512, from = from, to = to) else density(v, bw = bw, from = from, to = to, n = 512)
  dc <- dens(ctrl); dk <- dens(cas)
  dx <- diff(dc$x[1:2])
  cands <- list(
    riemann = list(sp = cumsum(dc$y) * dx, se = 1 - cumsum(dk$y) * dx),
    norm = list(sp = cumsum(dc$y) / sum(dc$y), se = 1 - cumsum(dk$y) / sum(dk$y)),
    normExcl = list(sp = (cumsum(dc$y) - dc$y) / sum(dc$y), se = 1 - (cumsum(dk$y) - dk$y) / sum(dk$y)),
    revnorm = list(sp = 1 - rev(cumsum(rev(dc$y))) / sum(dc$y), se = rev(cumsum(rev(dk$y))) / sum(dk$y)))
  for (nm in names(cands)) {
    cse <- cands[[nm]]$se; csp <- cands[[nm]]$sp
    d <- max(abs(c(cse, csp) - c(SE[2:513], SP[2:513])))
    d2 <- max(abs(c(rev(cse), rev(csp)) - c(SE[2:513], SP[2:513])))
    cat(bwk, rng, nm, "max diff", d, "reversed", d2, "\n")
  }
  break
}
bw <- bw.nrd0(x); cat("bw", bw, "range", min(x) - 3 * bw, max(x) + 3 * bw, "\n")
