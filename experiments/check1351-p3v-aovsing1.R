# 1.35.1 P3v: when does aov(y ~ a * W + Error(id/W)) warn "Error() model is singular"? Designs with missing responses
# (experiments/check1351-p3v-log.md). Run: Rscript --vanilla - < experiments/check1351-p3v-aovsing1.R
suppressPackageStartupMessages(library(jsonlite))
set.seed(1)
base <- function(nid = 4, nW = 3, rep = 1) {
  d <- expand.grid(r = seq_len(rep), W = paste0("w", seq_len(nW)), id = sprintf("s%02d", seq_len(nid)), stringsAsFactors = FALSE)
  d$a <- ifelse(match(d$id, unique(d$id)) <= nid / 2, "a1", "a2")
  d$y <- round(rnorm(nrow(d), 10), 3)
  d[, c("y", "a", "W", "id")]
}
warns <- function(d, f, ftext) {
  w <- character(0)
  fit <- withCallingHandlers(aov(f, data = d), warning = function(e) { w <<- c(w, conditionMessage(e)); invokeRestart("muffleWarning") })
  s <- withCallingHandlers(summary(fit), warning = function(e) { w <<- c(w, paste("summary:", conditionMessage(e))); invokeRestart("muffleWarning") })
  list(data = d, formula = ftext, warnings = I(unique(w)), strata = I(names(s)))
}
out <- list()
d <- base(); out$A_balanced <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[5] <- NA; out$B_one_na <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[c(2, 9)] <- NA; out$C_two_na <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[5] <- NA; out$D_errid_one_na <- warns(d, y ~ a * W + Error(id), "y ~ a * W + Error(id)")
d <- base(); d$id[d$id == "s03"] <- "s01"; out$E_not_nested <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(rep = 2); d$y[5] <- NA; out$F_rep_one_na <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[c(4, 5)] <- NA; out$G_id_with_one <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[4:6] <- NA; out$H_id_missing <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
d <- base(); d$y[5] <- NA; out$I_W_only <- warns(d, y ~ W + Error(id / W), "y ~ W + Error(id/W)")
d <- base(nid = 6); d$y[c(5, 14)] <- NA; out$J_two_na_6 <- warns(d, y ~ a * W + Error(id / W), "y ~ a * W + Error(id/W)")
cat(toJSON(out, auto_unbox = TRUE, digits = NA))
