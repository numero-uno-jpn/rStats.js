# 1.35.0 mcrfix (experiments/feat135-mcrfix-log.md): x shifted by constants c on dyadic data (exact differences), to
# separate the parts of the intercept's SE: if SE(b)^2 = A + sm^2 (xw + c)^2, three shifts give xw and A. Also the
# reported @xmean under the shifts. Only mcreg's output is used (no package code).
suppressPackageStartupMessages(library(mcr))
suppressPackageStartupMessages(library(jsonlite))
d <- list()
set.seed(2)
for (n in c(10, 13, 20, 31)) {
  x <- round(runif(n, 1, 60) * 8) / 8
  y <- round((1.2 * x + 3 + rnorm(n, 0, 1 + 0.05 * x)) * 8) / 8
  d[[paste0("s", n)]] <- list(x = x, y = y)
}
cs <- c(-16, -8, 0, 8, 16, 64)
out <- list()
for (nm in names(d)) for (m in c("PBequi", "TS")) for (cc in cs) {
  r <- tryCatch(mcreg(d[[nm]]$x + cc, d[[nm]]$y, method.reg = m, method.ci = "analytical"),
    error = function(e) conditionMessage(e))
  key <- paste(nm, m, cc)
  if (is.character(r)) out[[key]] <- list(error = r) else
    out[[key]] <- list(data = nm, method = m, shift = cc, para = as.vector(r@para), xmean = r@xmean)
}
cat(toJSON(list(data = d, fits = out), digits = NA, auto_unbox = TRUE, na = "string"))
