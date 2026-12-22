# A1 item 7 (R018): R-devel's NEWS entries about wilcox.test (documentation only: utils::news, which the request allows)
options(width = 110)
db <- utils::news()
hit <- db[grepl("wilcox", db$Text, ignore.case = TRUE), ]
for (i in seq_len(nrow(hit))) cat("==", hit$Version[i], "|", hit$Category[i], "\n", strwrap(hit$Text[i], 105), sep = "\n")
