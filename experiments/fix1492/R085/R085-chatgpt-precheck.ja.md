前の会話の記憶は使わず、この依頼だけを読んで答えてください。

R 本体 (stats パッケージ) の poisson.test() について、下の誤りを R に報告する前に、次の点を調べてください。
1. 同じ報告が、R の Bugzilla・R-devel メーリングリスト・NEWS にすでにあるか。あれば URL。
2. 最新の開発版で直っているか。直っていれば、リビジョンか日付。
3. この値が意図した仕様だと読める記述 (説明書やコメント) があるか。
4. 下の説明に誤りや、足りない点があるか。

答えは言葉と数式だけで書いてください。R のソースコードは、1 行でも貼らないでください (私たちの実装は、R のソースを見ない決まりです)。確かめられなかった点は「未確認」と書いてください。

--- 報告の文面 ---

# poisson.test(): the "expected count1" of the two-sample test is wrong when r != 1

For two counts, `poisson.test(x, T, r)` returns in `parameter` the expected count of the first sample under the null hypothesis. When `r` is not 1 and the two time bases differ, this number is not that expectation. The p-value, the confidence interval and the estimate are right.

## Reproduction

```r
x <- c(11, 23); T <- c(800, 3011); r <- 2
t <- poisson.test(x, T, r = r)
t$parameter
b <- binom.test(x[1], sum(x), p = r * T[1] / (r * T[1] + T[2]))
c(poisson.test = t$p.value, binom.test = b$p.value)
sum(x) * b$null.value
s <- poisson.test(rev(x), rev(T), r = 1 / r)
c(p1 = t$p.value, p2 = s$p.value)
c(t$parameter, s$parameter, sum = unname(t$parameter + s$parameter), total = sum(x))
R.version.string
```

Output (R version 4.6.2 (2026-10-29); the same numbers in R Under development (unstable) (2026-12-19 r91121)):

```
> x <- c(11, 23); T <- c(800, 3011); r <- 2
> t <- poisson.test(x, T, r = r)
> t$parameter
expected count1 
       7.974201 
> b <- binom.test(x[1], sum(x), p = r * T[1] / (r * T[1] + T[2]))
> c(poisson.test = t$p.value, binom.test = b$p.value)
poisson.test   binom.test 
   0.8583869    0.8583869 
> sum(x) * b$null.value
probability of success 
              11.79787 
> s <- poisson.test(rev(x), rev(T), r = 1 / r)
> c(p1 = t$p.value, p2 = s$p.value)
       p1        p2 
0.8583869 0.8583869 
> c(t$parameter, s$parameter, sum = unname(t$parameter + s$parameter), total = sum(x))
expected count1 expected count1             sum           total 
       7.974201       15.006450       22.980651       34.000000 
> R.version.string
[1] "R version 4.6.2 (2026-10-29)"
```

Expected: `parameter` 11.79787.

## Why this is wrong

Given the total n = x1 + x2, under the null hypothesis rate1 / rate2 = r the first count is binomial with

    p = r T1 / (r T1 + T2),

so its expectation is n p = 34 * 1600 / 4611 = 11.79787. The p-value uses this p: it is equal to that of `binom.test()` above. The returned `parameter` is another number, 7.974201 = n r T1 / (T1 + r T2): r multiplies the other time base in the denominator.

A second sign: with the samples exchanged and r replaced by 1/r the test is the same (the same p-value), and the two expected counts must add up to the total. They give 22.98 instead of 34.

The two formulas agree when r = 1 (the default) or T1 = T2, which is probably why this has not been noticed.

## A possible fix

Compute the expected count as n r T1 / (r T1 + T2), the total times the probability already used for the p-value.

## Environment

- x86_64 Linux (Docker image rocker/r-ver:4.6.2), R 4.6.2
- aarch64 Linux, R-devel 2026-12-19 r91121
