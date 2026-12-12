# R018 (PR#19404): draft of the reply to Torsten Hothorn (1.44.2, not sent; the user sends it after the check below)

Thank you for the explanation: the achieved level is measured under the null distribution given by the pattern of ties
of the original data, and in my example c(1, 2, 3) vs c(3, 4, 5) the tail beyond -4 has probability 0 under that
distribution, so 1 is right there. I agree with that, and I withdraw the example.

With the same principle, though, here is a case where the reported level still seems too high:

```r
x <- c(1, 2, 2, 4); y <- c(2, 3, 5, 5)
wilcox.test(x, y, conf.int = TRUE, exact = TRUE, conf.level = 0.95)$conf.int
# [1] -4  2
# attr(,"conf.level")
# [1] 1
```

Both ends are the smallest and the largest difference (sort(outer(x, y, "-")) runs from -4 to 2). The pooled midranks
of the original data are 1, 3, 3, 3, 5, 6, 7.5, 7.5, and under the null distribution with these scores the largest
statistic, W = 16 (x on the scores 7.5, 7.5, 6, 5), has probability 1/70; likewise W = 0. Data with the same pattern of
ties show it directly:

```r
wilcox.test(c(3, 4, 5, 5), c(1, 2, 2, 2), alternative = "greater", exact = TRUE)$p.value
# [1] 0.01428571   (= 1/70; rank(c(3, 4, 5, 5, 1, 2, 2, 2)) is 5, 6, 7.5, 7.5, 1, 3, 3, 3)
```

So under the original data's distribution the mass beyond the two ends is 2/70, and the achieved level would be
1 - 2/70 = 0.9714 rather than 1. In 72 designed two-sample cases (8 data sets with ties, the three alternatives, levels
0.8, 0.9 and 0.95) the reported level always agreed with: the tail at the last rejected shift under the shifted data's
own distribution, except that an end at the first or last difference contributes 0. That last rule gives the right
answer for c(1, 2, 3) vs c(3, 4, 5) (where the original distribution cannot reach W = 9) but not here.

Is the level of 1 intended in this case? (R version 4.6.2 (2026-10-29), x86_64 Linux.)
