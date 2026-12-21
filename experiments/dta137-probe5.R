# dta137 probe 5: haven 2.5.5's read_dta on files Stata itself wrote: the example datasets of Stata Press for Stata 7 to
# 19 (https://www.stata-press.com/data/r7/auto.dta ... r19/; formats 110, 113, 114, 117, 118), downloaded to a
# temporary folder and given in /data (not kept in the repository). The values go to /data/haven.json for the
# comparison with readDta (a scratch script); the summary is printed. Black box. Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(jsonlite) })
num <- function(v) ifelse(is.na(v), NA, sprintf("%.17g", v))
files <- c("r7-auto.dta", "r8-auto.dta", "r8-nlsw88.dta", "r9-auto.dta", "r10-auto.dta", "r10-nlsw88.dta", "r11-auto.dta",
  "r12-auto.dta", "r12-nlsw88.dta", "r13-auto.dta", "r13-nlsw88.dta", "r14-auto.dta", "r14-nlsw88.dta", "r15-auto.dta",
  "r16-auto.dta", "r17-auto.dta", "r18-auto.dta", "r18-nlsw88.dta", "r18-sp500.dta", "r18-census.dta", "r18-lifeexp.dta",
  "r19-auto.dta")
out <- list()
for (f in files) {
  d <- tryCatch(read_dta(file.path("/data", f)), error = function(e) conditionMessage(e))
  if (is.character(d)) { cat(f, "ERROR", d, "\n"); out[[f]] <- list(error = d); next }
  cols <- lapply(d, function(x) list(class = I(class(x)), format = attr(x, "format.stata"), label = attr(x, "label", exact = TRUE),
    values = I(if (is.character(x)) x else num(as.numeric(x))),
    labels = if (is.null(attr(x, "labels"))) NULL else list(values = I(num(unname(as.numeric(attr(x, "labels"))))), names = I(names(attr(x, "labels"))))))
  out[[f]] <- list(names = I(names(d)), nrow = nrow(d), label = attr(d, "label", exact = TRUE), cols = cols)
  cat(sprintf("%-18s rows %4d cols %2d label %s\n", f, nrow(d), ncol(d), format(attr(d, "label"))))
}
writeLines(toJSON(out, auto_unbox = TRUE, null = "null", na = "null", digits = NA), "/data/haven.json")
