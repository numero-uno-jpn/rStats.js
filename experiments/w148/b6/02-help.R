library(metafor)
h <- capture.output(tools::Rd2txt(utils:::.getHelpFile(help("rma.mv")), options=list(underline_titles=FALSE)))
i <- grep("cvvc|gcd|vvc", h); print(h[sort(unique(unlist(lapply(i, function(j) (j-1):(j+4)))))])
