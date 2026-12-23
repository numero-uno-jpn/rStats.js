g <- list(c(29, 30, 25, 26, 32), c(38, 27, 40, 24), c(28, 34, 37, 22, 20)); x <- unlist(g); f <- factor(rep(seq_along(g), lengths(g)))
k <- kruskal.test(g); fl <- fligner.test(g); o <- oneway.test(x ~ f)
print(sprintf("%.17g", c(k$statistic, k$p.value, fl$statistic, fl$p.value, o$statistic, o$p.value)))
