# dta137 probe 3: the order of the levels that as_factor (haven 2.5.5) gives to tagged NA labels: tags in the data
# and tags only in the labels, untagged values without labels. Black box: labelled vectors built here, written with
# write_dta and read back. Written for rStats.js (no ported code).
suppressMessages(library(haven))
one <- function(tag, x) {
  f <- tempfile(fileext = ".dta"); write_dta(data.frame(xv = x), f, version = 15); y <- read_dta(f)$xv
  cat("==", tag, "\n")
  for (l in c("default", "both", "labels", "values")) {
    a <- as_factor(y, levels = l)
    cat(" ", l, ":", paste(ifelse(is.na(a), "NA", as.character(a)), collapse = ","), "| levels:", paste(levels(a), collapse = ","), "\n")
  }
}
one("tags only in labels", labelled(c(2, 1, NA), labels = c(Bm = tagged_na("b"), One = 1, Am = tagged_na("a"))))
one("one tag in data, others in labels", labelled(c(tagged_na("c"), 1), labels = c(Am = tagged_na("a"), Cm = tagged_na("c"), Bm = tagged_na("b"))))
one("unlabelled tag in data", labelled(c(tagged_na("d"), tagged_na("a"), 5), labels = c(Am = tagged_na("a"), Five = 5)))
one("every element labelled", labelled(c(1, tagged_na("a"), 1), labels = c(One = 1, Am = tagged_na("a"))))
one("no labels but tags", labelled(c(1, tagged_na("a")), labels = c(One = 1)))
