# 1.34.0 X3 (experiments/check134-X3-log.md): descriptive statistics on degenerate data: one value, two values, all
# values equal, an empty vector, weights all 0, a 0 in a geometric mean, a constant column, constant groups of a
# control chart. Each call records R's value, its warnings, or its error (time limit 60 s). One JSON document on stdout.
suppressPackageStartupMessages({ library(jsonlite); library(DescTools); library(qcc) })
num <- function(x) I(vapply(as.numeric(x), function(v) {
  if (is.nan(v)) "NaN" else if (is.na(v)) "NA" else if (is.infinite(v)) (if (v > 0) "Inf" else "-Inf") else sprintf("%.17g", v)
}, ""))
enc <- function(v) if (is.null(v)) NULL else if (is.list(v)) lapply(v, enc) else if (is.numeric(v)) num(v) else v
run <- function(expr) {
  w <- character(0)
  setTimeLimit(elapsed = 60, transient = TRUE)
  on.exit(setTimeLimit(elapsed = Inf))
  # what the functions print (process.capability's report) goes to stderr, so that stdout is the JSON only
  printed <- capture.output(v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "x3err")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") }))
  if (length(printed) > 0) message(paste(printed, collapse = "\n"))
  if (inherits(v, "x3err")) list(error = v[[1]], warnings = I(unique(w))) else list(value = enc(v), warnings = I(unique(w)))
}
data <- list(one = 4.2, two = c(4.2, 5.1), const = rep(3, 6), empty = numeric(0))
out <- list(version = R.version.string)
for (nm in names(data)) {
  x <- data[[nm]]
  out[[nm]] <- list(
    mean = run(mean(x)), median = run(median(x)), sd = run(sd(x)), var = run(var(x)),
    mad = run(mad(x)), iqr = run(IQR(x)), fivenum = run(fivenum(x)), quantile = run(unname(quantile(x, c(0.1, 0.5, 0.9)))),
    quantile6 = run(unname(quantile(x, c(0.1, 0.5, 0.9), type = 6))),
    skew = run(Skew(x, method = 3)), kurt = run(Kurt(x, method = 3)), skew1 = run(Skew(x, method = 1)),
    cv = run(CoefVar(x)), meanad = run(MeanAD(x)), gmean = run(Gmean(x)),
    bwnrd0 = run(bw.nrd0(x)), bwnrd = run(bw.nrd(x)),
    density = run({ d <- density(x, n = 8); list(x = d$x, y = d$y, bw = d$bw) }),
    hist = run({ h <- hist(x, plot = FALSE); list(breaks = h$breaks, counts = h$counts) }),
    boxplot = run({ b <- boxplot.stats(x); list(stats = b$stats, n = b$n, conf = b$conf, out = b$out) }),
    ecdf = run(if (length(x) > 0) ecdf(x)(c(3, 4.2, 5)) else stop("'x' must have 1 or more non-missing values")),
    scale = run({ s <- scale(cbind(x, seq_along(x))); list(scaled = as.vector(s), center = attr(s, "scaled:center"), scale = attr(s, "scaled:scale")) }),
    cor = run(cor(x, seq_along(x))), cov = run(cov(x, seq_along(x))),
    spearman = run(cor(x, seq_along(x), method = "spearman")), kendall = run(cor(x, seq_along(x), method = "kendall")))
}
out$weights0 <- run(weighted.mean(c(1, 2, 3), c(0, 0, 0)))
out$gmean0 <- run(Gmean(c(0, 2, 3)))
out$gmeanneg <- run(Gmean(c(-1, 2, 3)))
out$cv_mean0 <- run(CoefVar(c(-1, 1)))
# control charts with no spread
qv <- function(q) list(center = q$center, std.dev = q$std.dev, lcl = unname(q$limits[, 1]), ucl = unname(q$limits[, 2]), statistics = unname(q$statistics))
gconst <- matrix(rep(c(5, 5, 5), 5), ncol = 3, byrow = TRUE)
gwithin <- matrix(rep(c(4, 5, 6, 7, 8), each = 3), ncol = 3, byrow = TRUE)
out$qcc <- list(
  xbar_const = run(qv(qcc(gconst, type = "xbar", plot = FALSE))),
  xbar_within = run(qv(qcc(gwithin, type = "xbar", plot = FALSE))),
  R_const = run(qv(qcc(gconst, type = "R", plot = FALSE))),
  S_within = run(qv(qcc(gwithin, type = "S", plot = FALSE))),
  one_const = run(qv(qcc(rep(5, 10), type = "xbar.one", plot = FALSE))),
  p_zero = run(qv(qcc(rep(0, 6), sizes = 20, type = "p", plot = FALSE))),
  c_zero = run(qv(qcc(rep(0, 6), type = "c", plot = FALSE))),
  cusum_const = run({ q <- cusum(rep(5, 10), plot = FALSE); list(pos = q$pos, neg = q$neg, std.dev = q$std.dev) }),
  ewma_const = run({ q <- ewma(rep(5, 10), plot = FALSE); list(y = q$y, std.dev = q$std.dev, lcl = unname(q$limits[, 1])) }),
  capability_const = run({ q <- qcc(gconst, type = "xbar", plot = FALSE); p <- process.capability(q, spec.limits = c(3, 7)); list(indices = unname(p$indices[, 1])) }))
cat(toJSON(out, auto_unbox = TRUE, null = "null", digits = NA), "\n")
