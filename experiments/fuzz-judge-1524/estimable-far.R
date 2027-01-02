# Which cells of a design with empty ones emmeans calls non-estimable, a covariate at the data and far from them. Numbers of R only.
d <- data.frame(g = c("A","A","C","A","A","C","A","C","A","C"), h = c("A","A","B","B","B","B","A","B","B","B"),
  y = c(3, 4, 6, 5, 7, 8, 4, 6, 6, 9), x = c(3, 12, 7, 19, 1, 11, 8, 16, 5, 14))
for (o in c(0, 2000)) for (f in c("y ~ g * h + x", "y ~ g * h * x")) {
  e <- d; e$x <- d$x + o
  m <- lm(as.formula(f), data = e)
  for (k in c(0, 4, 8, 10, 12)) {
    s <- suppressMessages(as.data.frame(summary(emmeans::ref_grid(m, at = list(x = o + 10^k)))))
    cat(f, "| origin", o, "| at 1e", k, " | ", ifelse(is.na(s$prediction), "NA", "value"), "\n", sep = " ")
  }
}
