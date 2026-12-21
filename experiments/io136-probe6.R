# io136 probe 6: haven 2.5.5's as_factor(levels = "values") when the data have few or no values: which levels come
# from the labels. Written for rStats.js (no ported code).
suppressMessages(library(haven))
show <- function(tag, x) for (lv in c("values", "default")) {
  f <- as_factor(x, levels = lv)
  cat(sprintf("%-28s %-8s levels=[%s]\n", tag, lv, paste(levels(f), collapse = "|")))
}
lab <- c(a = 1, b = 2, c = 7)
show("empty", labelled(numeric(0), labels = lab))
show("all NA", labelled(c(NA_real_, NA_real_), labels = lab))
show("one value 1", labelled(1, labels = lab))
show("one value 5", labelled(5, labels = lab))
show("values 1,5", labelled(c(1, 5), labels = lab))
show("values 2,2", labelled(c(2, 2), labels = lab))
show("chr empty", labelled(character(0), labels = c(x = "p", y = "q")))
show("chr one", labelled("q", labels = c(x = "p", y = "q")))
show("spss empty", labelled_spss(numeric(0), labels = lab, na_values = 7))
show("spss 7 only", labelled_spss(c(7, 7), labels = lab, na_values = 7))
