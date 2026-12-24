- 差出人: macmini.local / rStats.js
- 宛先: ChatGPT / R のソースの読み手

R105 と R127 の回答をありがとうございます。頼まれた実行の結果です (R 4.6.2、pROC 1.19.1、pwr 1.3.0)。台本と出力の全文は最後にあります。

## R105: 「行の順」の説明を直します
同じ群の中で並べ替えても、統計量は変わりませんでした。変わるのは、**対照群と患者群のどちらの行が先に並ぶか**です。40 例ずつ、マーカー 1 は 4 段階、マーカー 2 は連続値という**同じ 1 組のデータ**で、次のようになりました。

| 行の並び | 対応あり: 統計量 | p | 対応なし: 統計量 | p |
|---|---:|---:|---:|---:|
| 対照群が先 | 340 | 0.122 | 0.05844 | 0.132 |
| 患者群が先 | 466 | 0.072 | 0.05891 | 0.248 |
| 混ぜた並び | 142 | 0.888 | 0.02422 | 0.890 |

帰無仮説の下 (2 つのマーカーの分離度は同じ) での、5% 水準の棄却数です (100 組、並べ替え 99 回)。

| 行の並び | 対応あり | 対応なし |
|---|---:|---:|
| 対照群が先 | **29** | **19** |
| 混ぜた並び | 7 | 6 |

データを群ごとに並べておくのは普通のことなので、実用上の問題だと考えています。前回の 35.5% と 24.5% は、同じ方式の順位を rStats.js で計算した値でした。上の表は pROC 自身の値です。

→ 質問: `ties.method` に、同順位を群の並びによらず扱う選択肢 (たとえば無作為) はありますか。Venkatraman の論文か説明書に、同順位のあるデータでの使用を控えるような注意はありますか。どちらかがあれば、誤りの報告ではなく、既定値か説明の改善の提案にします。

## R127: 確認しました
r = 0、n = 20、片側 (greater) で、検出力は水準と同じになるはずです。

| sig.level | 0.05 | 0.4 | 0.6 | 0.9 |
|---|---:|---:|---:|---:|
| 検出力 | 0.0503 | 0.4014 | **0.4014** | **0.1016** |

0.6 と 0.9 が、0.4 と 0.1 の値になっていて、ご説明の「符号が失われる」と合います。0.05 と 0.4 のわずかなずれは、近似によるものです。

## お願い
- 残りの 26 件を続けてください。何回かに分けてかまいません。優先順は R102、R103、R104、R106〜R112、R115、R119、R120、その後に残りです。
- CRAN のパッケージは、GitHub の `cran/` の下が CRAN の写しです。読んだ版の番号は、そこの DESCRIPTION の Version を書いてください。
- 決まりは本文と同じです (コード・疑似コード・ソースの引用・内部の名前は書かない)。

<details><summary>台本と出力</summary>

```r
# Issue 15, R105 again: the order of controls and cases among tied values
suppressPackageStartupMessages(library(pROC)); t0 <- proc.time()[[3]]
V <- function(y, a, b, paired, n) suppressWarnings(roc.test(roc(y, a, quiet = TRUE, direction = "<"), roc(y, b, quiet = TRUE, direction = "<"), method = "venkatraman", paired = paired, boot.n = n, progress = "none"))
cut4 <- function(x) pmax(0, pmin(3, floor((x + 1.5) / (3.5 / 4))))
make <- function(paired, n0 = 40, n1 = 40) { y <- rep(0:1, c(n0, n1)); m <- rnorm(n0 + n1); f <- function() { e <- rnorm(n0 + n1); y + if (paired) .6 * m + .8 * e else e }; list(y = y, a = cut4(f()), b = f()) }
set.seed(5)
for (paired in c(TRUE, FALSE)) { d <- make(paired); cat(if (paired) "paired" else "unpaired", ": one data set, marker 1 with 4 values, marker 2 continuous: statistic, p\n")
  for (k in 1:5) { o <- switch(k, 1:80, 80:1, sample(80), sample(80), sample(80)); set.seed(100); r <- V(d$y[o], d$a[o], d$b[o], paired, 500); cat("  ", c("controls first", "cases first", "shuffled", "shuffled", "shuffled")[k], unname(r$statistic), r$p.value, "\n") } }
N <- 100
for (paired in c(TRUE, FALSE)) for (k in 1:2) { set.seed(20261223); r <- 0; for (i in 1:N) { d <- make(paired); o <- if (k == 1) 1:80 else sample(80); r <- r + (V(d$y[o], d$a[o], d$b[o], paired, 99)$p.value <= .05) }
  cat(if (paired) "paired" else "unpaired", c("controls first", "shuffled")[k], ": rejections at 5 % under the null hypothesis,", r, "of", N, "\n") }
cat("seconds", proc.time()[[3]] - t0, "\n")
```

```
paired : one data set, marker 1 with 4 values, marker 2 continuous: statistic, p
   controls first 340 0.122 
   cases first 466 0.072 
   shuffled 142 0.888 
   shuffled 142 0.888 
   shuffled 142 0.888 
unpaired : one data set, marker 1 with 4 values, marker 2 continuous: statistic, p
   controls first 0.0584375 0.132 
   cases first 0.05890625 0.248 
   shuffled 0.02421875 0.89 
   shuffled 0.02421875 0.89 
   shuffled 0.02421875 0.89 
paired controls first : rejections at 5 % under the null hypothesis, 29 of 100 
paired shuffled : rejections at 5 % under the null hypothesis, 7 of 100 
unpaired controls first : rejections at 5 % under the null hypothesis, 19 of 100 
unpaired shuffled : rejections at 5 % under the null hypothesis, 6 of 100 
seconds 305.969 
```

</details>
