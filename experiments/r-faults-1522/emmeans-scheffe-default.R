# The rank of emmeans' Scheffe method with an interaction, at the default digits (reported by R-bug-report, #282)
cat("emmeans", as.character(packageVersion("emmeans")), "\n")
f <- lm(breaks ~ wool * tension, warpbreaks)
e <- suppressMessages(emmeans::contrast(emmeans::emmeans(f, ~ tension), "eff", adjust = "scheffe"))
s <- summary(e); print(as.data.frame(s), digits = 7); cat(attr(s, "mesg"), sep = "\n")
cat("rank 2 given:", format(summary(e, scheffe.rank = 2)$p.value, digits = 7), "\n")
t <- as.data.frame(e)$t.ratio
cat("from the F distribution, rank 2:", format(pf(t^2 / 2, 2, 48, lower.tail = FALSE), digits = 7), ", rank 3:", format(pf(t^2 / 3, 3, 48, lower.tail = FALSE), digits = 7), "\n")
