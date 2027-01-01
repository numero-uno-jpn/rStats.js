# 1.52.2 の公開後のファジング (2027-01-01)

## 判定
- `watch1522r` の未判定の種類を判定した。rStats.js の誤りは 0 (`clm#9900006772` は前に分かっていた弱点)。R の側の新しい違いは D1786 (`anova.loess` が F の符号を落とす、候補 R159) と D1787 (定数データの `grubbs.test` の p が 0、候補 R160)。D0126 (effectsize の限界) はまれに 3 % ずれると書き足した (`cohens-d-limits.*`: 定義の積分で確率 0.025)。

- **`pooled` と `after`** (2027-01-01 午後): 報告の例 62 件と新しい 102 件を見た。
  - 大半は R の探索の幅。`rma` の既定は 1e-5、`PM` は `uniroot` の `tol`、`lme4` は最大の少し手前で止まる。R の側の `control` を締めると消えた。`metacum`・`metainf` は当てはめの `control` を引き継ぐが、`metabias` は引き継がず、`metareg` には渡す必要がある (`tau2-control.R`)。
  - **rStats.js の誤り 1 つ**: 効果量がすべて同じ研究で、`metabias` (Egger・Begg・Peters) と `regtest` の `lm` が丸め誤差を検定していた (5.3 が 8 つで p = 0.003)。`NaN` に直した (`test/equalEffects1523.test.ts`、R も丸めを検定する: D1789)。
  - R の側: `ls_means` は文字列の列で止まる (D1788、候補 R161、`ls-means-character.R`)。`contest` の階数 (D1644)、応答の単位による自由度 (D0182)、推定できない平均 (D1743)、0 から遠い共変量の `ls_means` (D1579)、`lmer` の手前の停止 (D0181)。どれも単位か原点を直すと R が rStats.js の値になる (`chained-units*.R`)。
  - 縮小前から対数尤度が違って見えた `after#10500000023` は、中心化した R が -109.947775331 で rStats.js と同じ。予測の 0.6 の差は R の既定の探索が -110.43 で止まるため。

  - 差し替えた後の 13 種類も R の側か丸め。`glmer` の標準誤差は、ふつうのデータでも共変量が 0 から離れていると R が 3 % ずれ、中心化すると rStats.js の値になる (`after#11100000763p`、`chained-units-4.R`)。
- **`rmst2`**: 片方の群に `tau` までの事象がないと、R は RMTL の比に反復の止まった所 (6.9e-9、p = 0) を返す (D1790、`rmst2-no-events.R`)。

## 速さ
- **R は 1 つの親から分ける** (`--r-fork`、`src/engines.mjs` の `ForkedREngine`)。答えは前の形と同じ (930 件で違いは 4、乱数の p 値など 3 と時間切れ 1)。分身は 100 件で作り直す: R のメモリーの整理で共有が約 40 秒で失われるため。
- **乱数の状態が壊れて、R の起動し直しまで後の件がすべて比較不能になる誤り**を直した (`.Random.seed`)。`examples` の比較不能は 10.6 % から 1.7 % に。
- **R の遅い 23 関数** (netmeta の仲間、qmvt など) は 765 関数の時間の 79 % を使っていたので、5 分の 1 に減らした。前の例の番号を再現するときは `FUZZ_ALL=1`。
- 1 分に R と比べる件数は約 12,200 (`watch1523a`) から約 19,000 (`watch1523b`、150 秒の測定) に。`examples` だけなら約 6,000 から約 13,600。

## 道具 (`tools/`)
環境変数 `F` (rstats-fuzz)、`T` (作業用のフォルダ。`next.mjs` に版の束)、`FUZZ_R_IMAGE` が要る。`compare-groups.mjs <秒> <種>` は `pooled` と `after` を R と比べる。`see.mjs <番号...>` は例の違いを表示する。手元の Docker のメモリーは 4 GB なので、R は 3〜4 つまで。
`see-again.mjs <並列> <番号...>` は複数の例を並列で R と比べ、違えば条件を変えてきき直す。`calls.mjs <番号...>` は呼び出しを表示する。`speed.sh` は今の運転の 1 分あたりの件数 (`rstats-fuzz/ops/nucbox.sh` に渡す)。
