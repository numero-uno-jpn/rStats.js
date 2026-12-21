# W3 batch 4, mv-2: the ca package's help of mjca (subsetcat, lambda; documentation only)
options(help_type = "text", pager = "cat", width = 120)
suppressPackageStartupMessages(library(ca))
print(help("mjca", package = "ca"))
