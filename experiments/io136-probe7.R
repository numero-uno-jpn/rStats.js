# io136 probe 7: what readxl 1.6.0 reads from the workbooks of oracle/io-xlsx.mjs (mounted at /out/xlsx): the
# guessed column types, the names, the values, the warnings, under the main options. Black box.
# Written for rStats.js (no ported code).
suppressMessages(library(readxl))
show <- function(tag, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR", conditionMessage(e))),
    warning = function(x) { w <<- c(w, conditionMessage(x)); invokeRestart("muffleWarning") },
    message = function(m) { w <<- c(w, paste("MSG", trimws(conditionMessage(m)))); invokeRestart("muffleMessage") })
  cat("==", tag, "\n")
  if (is.character(r) && length(r) == 1) { cat(r, "\n"); return(invisible()) }
  cat("dim", nrow(r), "x", ncol(r), " names:", paste0("[", names(r), "]", collapse = " "), "\n")
  for (n in names(r)) {
    x <- r[[n]]
    v <- if (is.list(x)) sapply(x, function(e) paste0(class(e)[1], ":", format(e))) else
      if (inherits(x, "POSIXct")) format(as.numeric(x), digits = 15) else format(x, digits = 15)
    cat(sprintf("  %-10s %-8s %s\n", n, class(x)[1], paste(v, collapse = " | ")))
  }
  if (length(w)) cat("  warnings:", paste(unique(w), collapse = " // "), "\n")
}
f <- function(n) file.path("/out/xlsx", n)
show("types", read_excel(f("types.xlsx")))
show("types col_types text", read_excel(f("types.xlsx"), col_types = "text"))
show("types col_types list", read_excel(f("types.xlsx"), col_types = "list"))
show("types col_types numeric", read_excel(f("types.xlsx"), col_types = "numeric"))
show("types col_types date", read_excel(f("types.xlsx"), col_types = "date"))
show("types col_types logical", read_excel(f("types.xlsx"), col_types = "logical"))
show("types na NA", read_excel(f("types.xlsx"), na = c("", "NA", "x")))
show("types trim_ws FALSE", read_excel(f("types.xlsx"), trim_ws = FALSE))
show("date1904", read_excel(f("date1904.xlsx")))
show("names", read_excel(f("names.xlsx")))
show("names col_names FALSE", read_excel(f("names.xlsx"), col_names = FALSE))
show("names col_names given", read_excel(f("names.xlsx"), col_names = letters[1:8]))
show("names col_names short", read_excel(f("names.xlsx"), col_names = letters[1:3]))
show("layout", read_excel(f("layout.xlsx")))
show("layout skip 3", read_excel(f("layout.xlsx"), skip = 3))
show("layout range B3:E6", read_excel(f("layout.xlsx"), range = "B3:E6"))
show("layout range A1:C4", read_excel(f("layout.xlsx"), range = "A1:C4"))
show("layout n_max 1", read_excel(f("layout.xlsx"), n_max = 1))
cat("== sheets", paste(excel_sheets(f("sheets.xlsx")), collapse = " | "), "\n")
show("sheets 2", read_excel(f("sheets.xlsx"), sheet = 2))
show("sheets name", read_excel(f("sheets.xlsx"), sheet = "日本語"))
show("sheets empty", read_excel(f("sheets.xlsx"), sheet = "empty"))
show("sheets range with sheet", read_excel(f("sheets.xlsx"), range = "second sheet!A1:B2"))
show("sheets 9", read_excel(f("sheets.xlsx"), sheet = 9))
show("guess default", { r <- read_excel(f("guess.xlsx")); r[c(1, 1201, 1202, 1500), ] })
show("guess guess_max 2000", { r <- read_excel(f("guess.xlsx"), guess_max = 2000); r[c(1, 1201, 1202), ] })
show("guess n_max 10", read_excel(f("guess.xlsx"), n_max = 10))
show("stored", read_excel(f("stored.xlsx")))
