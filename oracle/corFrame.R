# oracle-platform: amd64
# cor, cov, cov.wt and cov2cor of data frames, for test/fixtures/corFrame.json (1.48.0 B9, rStats Studio's feedback on
# 1.47.0; the experiments experiments/w148/b9/02-cor-dataframe.R and 02b): the values with 17 digits and the dimnames,
# the errors of columns that are not numbers. test/corFrame.test.ts checks rStats.js against them.
suppressPackageStartupMessages(library(jsonlite))
cap <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  if (is.matrix(v)) v <- list(rowNames = rownames(v), colNames = colnames(v), values = lapply(seq_len(nrow(v)), function(i) sprintf("%.17g", v[i, ])))
  else if (is.list(v) && !is.null(v$cov)) {
    m <- function(x) list(rowNames = rownames(x), colNames = colnames(x), values = lapply(seq_len(nrow(x)), function(i) sprintf("%.17g", x[i, ])))
    v <- list(cov = m(v$cov), center = sprintf("%.17g", v$center), nObs = v$n.obs,
              wt = if (is.null(v$wt)) NULL else sprintf("%.17g", v$wt), cor = if (is.null(v$cor)) NULL else m(v$cor))
  }
  list(value = v, warnings = w)
}
d <- data.frame(a = c(1, 2, 3, 4, 5), b = c(2, 1, 4, 3, 6), c = c(3, 5, 4, 8, 7))
d2 <- data.frame(u = c(5, 3, 4, 1, 2), v = c(1, 1, 2, 3, 5))
dn <- data.frame(a = c(1, 2, NA, 4, 5, 6), b = c(2, 1, 4, NA, 6, 5), c = c(3, 5, 4, 8, 7, NA))
dl <- data.frame(a = c(1, 2, 3, 4), l = c(TRUE, FALSE, TRUE, TRUE))
dc <- data.frame(a = c(1, 2, 3), s = c("x", "y", "z"))
dk <- data.frame(`x 1` = c(1, 2, 3, 4), `2y` = c(4, 3, 3, 1), check.names = FALSE)
wt <- c(1, 2, 1, 2, 4)
out <- list(
  cor = cap(cor(d)), cov = cap(cov(d)), cor_d_d2 = cap(cor(d, d2)), cov_d_d2 = cap(cov(d, d2)), cor_d2_d = cap(cor(d2, d)),
  cor_spearman = cap(cor(d, method = "spearman")), cor_kendall = cap(cor(d, method = "kendall")),
  cov_spearman = cap(cov(d, method = "spearman")), cov_kendall = cap(cov(d, method = "kendall")),
  cor_d_d2_kendall = cap(cor(d, d2, method = "kendall")),
  cor_one = cap(cor(d["a"])), cor_logical = cap(cor(dl)), cov_logical = cap(cov(dl)),
  cor_names = cap(cor(dk)),
  cor_na_pairwise = cap(cor(dn, use = "pairwise.complete.obs")), cor_na_complete = cap(cor(dn, use = "complete.obs")),
  cor_na_or_complete = cap(cor(dn, use = "na.or.complete")), cov_na_pairwise = cap(cov(dn, use = "pairwise.complete.obs")),
  cor_na_spearman_pairwise = cap(cor(dn, method = "spearman", use = "pairwise.complete.obs")),
  cor_na_all_obs = cap(cor(dn, use = "all.obs")),
  cor_character = cap(cor(dc)), cov_character = cap(cov(dc)), cor_character_y = cap(cor(d[1:3, ], dc)),
  cov_character_y = cap(cov(d[1:3, ], dc)), cor_rows = cap(cor(d, d[1:2, ])),
  cov_pairwise_kendall = cap(cov(d, method = "kendall", use = "pairwise.complete.obs")),
  covwt = cap(cov.wt(d)), covwt_wt_cor = cap(cov.wt(d, wt = wt, cor = TRUE)), covwt_ml = cap(cov.wt(d, method = "ML")),
  covwt_center_false = cap(cov.wt(d, center = FALSE)), covwt_center = cap(cov.wt(d, center = c(1, 2, 3))),
  covwt_logical = cap(cov.wt(dl)), covwt_character = cap(cov.wt(dc)), covwt_na = cap(cov.wt(dn)),
  covwt_wt0 = cap(cov.wt(d[1:3, ], wt = c(0, 1, 1), cor = TRUE)),
  cov2cor = cap(cov2cor(cov(d))), cov2cor_wt = cap(cov2cor(cov.wt(d, wt = wt)$cov))
)
writeLines(toJSON(out, auto_unbox = TRUE, digits = NA, null = "null"), file.path("/out", "corFrame.json"))
