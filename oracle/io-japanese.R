# The fixtures of the Japanese encodings of /io (1.36.0, Issue #586): files whose strings are Shift_JIS (CP932) bytes,
# written by haven 2.5.5 from strings that iconv turned into CP932 (haven writes the bytes as they are), in
# test/fixtures/io/ja/, and what haven reads from them with encoding = "CP932" (read_xpt has no encoding: its strings
# are turned back with iconv) in test/fixtures/io-japanese.json. haven is called only through its public functions.
# Run: docker run ... -v <repo>/test/fixtures:/out ... Rscript - < oracle/io-japanese.R
# oracle-platform: amd64
# Written for rStats.js (no ported code).
suppressMessages({ library(haven); library(jsonlite) })
out <- "/out/io/ja"
dir.create(out, showWarnings = FALSE)

ja <- c("日本語", "ひらがな カタカナ", "ﾊﾝｶｸｶﾅ", "全角　空白", "①②㈱№", "", "ASCII only", "髙﨑")
sj <- function(x) iconv(x, "UTF-8", "CP932")
d <- data.frame(id = seq_along(ja), stringsAsFactors = FALSE)
d$txt <- sj(ja)
d$grp <- labelled(c(1, 2, 1, 2, 1, 2, 1, 2), labels = setNames(c(1, 2), sj(c("男性", "女性"))))
attr(d$txt, "label") <- sj("自由記述")
attr(d$grp, "label") <- sj("性別")
ascii <- data.frame(id = 1:2, s = c("a", "b"), stringsAsFactors = FALSE)

files <- character(0)
put <- function(name, fn) {
  p <- file.path(out, name)
  r <- tryCatch({ suppressWarnings(fn(p)); "ok" }, error = function(e) conditionMessage(e))
  if (r == "ok") files <<- c(files, name) else cat("not written:", name, r, "\n")
}
put("sjis.sav", function(p) write_sav(d, p))
put("sjis.zsav", function(p) write_sav(d, p, compress = "zsav"))
put("sjis.sas7bdat", function(p) write_sas(d[c("id", "txt")], p))
put("sjis-v5.xpt", function(p) write_xpt(d[c("id", "txt")], p, version = 5, name = "JA"))
put("sjis-v8.xpt", function(p) write_xpt(d[c("id", "txt", "grp")], p, version = 8, name = "JA"))
put("ascii-v8.xpt", function(p) write_xpt(ascii, p, version = 8, name = "A"))

back <- function(x) if (is.character(x)) iconv(x, "CP932", "UTF-8") else x
num <- function(v) ifelse(is.na(v), NA, sprintf("%.17g", v))
column <- function(x, conv) {
  lab <- attr(x, "labels", exact = TRUE)
  f <- if (conv) back else identity
  list(values = I(if (is.character(x)) f(as.character(x)) else num(as.numeric(x))),
    label = f(attr(x, "label", exact = TRUE)),
    labels = if (is.null(lab)) NULL else list(values = I(num(unname(as.numeric(lab)))), names = I(f(names(lab)))))
}
cases <- list()
for (f in files) {
  p <- file.path(out, f)
  r <- if (grepl("sav$", f)) read_sav(p, encoding = "CP932") else if (grepl("sas7bdat$", f)) read_sas(p, encoding = "CP932") else read_xpt(p)
  conv <- grepl("xpt$", f)
  cases[[length(cases) + 1]] <- list(path = f, names = I(if (conv) back(names(r)) else names(r)), nrow = nrow(r),
    cols = lapply(r, column, conv = conv))
}
writeLines(toJSON(list(haven = as.character(packageVersion("haven")), strings = I(ja), cases = cases), auto_unbox = TRUE,
  null = "null", na = "null", digits = NA), "/out/io-japanese.json")
cat("files:", length(files), "\n")
