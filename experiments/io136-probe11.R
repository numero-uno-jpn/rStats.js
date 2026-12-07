# io136 probe 11: how read.csv and read.table count the columns: a longer line in the first five lines or after, a
# blank line among them, col.names of other lengths. Written for rStats.js (no ported code).
rd <- function(tag, text, reader = read.csv, ...) {
  p <- tempfile(); writeChar(text, p, eos = NULL, useBytes = TRUE)
  w <- character(0)
  r <- withCallingHandlers(tryCatch(reader(p, ...), error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(x) { w <<- c(w, sub(" on '.*'$", "", conditionMessage(x))); invokeRestart("muffleWarning") })
  if (is.character(r)) cat(sprintf("%-34s %s\n", tag, r)) else
    cat(sprintf("%-34s %dx%d names=[%s] rn=[%s] warn=[%s]\n", tag, nrow(r), ncol(r), paste(names(r), collapse = ","),
      if (.row_names_info(r) > 0) paste(rownames(r), collapse = ",") else "auto", paste(w, collapse = " // ")))
}
rd("line2 longer", "a,b\n1,2\n3,4,5\n")
rd("line3 longer", "a,b\n1,2\n1,2\n3,4,5\n")
rd("line2 longer blank skip F", "a,b\n1,2\n\n3,4,5\n", blank.lines.skip = FALSE)
rd("line1 shorter line2 longer", "a,b,c\n1,2\n3,4,5,6\n")
rd("table line2 longer fill", "1 2\n3 4 5\n", read.table, fill = TRUE)
rd("table line2 longer nofill", "1 2\n3 4 5\n", read.table)
rd("colnames shorter", "1,2,3\n4,5,6\n", read.csv, header = FALSE, col.names = c("p", "q"))
rd("colnames one shorter", "1,2,3\n4,5,6\n", read.csv, header = FALSE, col.names = c("p", "q"), row.names = NULL)
rd("colnames longer", "1,2\n4,5\n", read.csv, header = FALSE, col.names = c("p", "q", "r"))
rd("header+colnames", "a,b\n1,2\n", read.csv, col.names = c("p", "q", "r"))
