# 1.35.0 TOSTER の boot_t_TOST (bootTTOST): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/diag` (ブランチ dev/diag-1.35、土台 `d8b4ee60`)。
R 4.6.2、TOSTER 0.8.6。oracle は乱数の再現が要るので `rstats-oracle-amd64:4.6.2` (`--network none`)。

**クリーンルーム (読む者と実装する者を分ける形)**: 外部の読み手 (ChatGPT) が TOSTER 0.8.6 のソースを読み、手順を言葉と
数式だけで書いた答え `experiments/feat135-boottost-chatgpt-answer.md` を材料にしました。私 (実装する者) は TOSTER・boot・R の
ソースを一切読んでいません (答えに書かれた URL も開いていない)。使ったのは答え、ヘルプの本文 (diag2 の
`feat135-diag2-help3.txt`)、公開関数の出力 (diag2 10-11 節、diag3 18-21 節の実験と、今回の oracle) と論文の式 (Efron and
Tibshirani 1993 のアルゴリズム 16.2、Davison and Hinkley 1997 の式 5.8) だけです。答えの各段は R の出力と合ってから採りました。
新しい「実験」(experiments/ の R スクリプト) は流していません: 記録済みの出力 (60 種の seed の実験と diag2 の 21 ブロック) で
照合が足り、残りは oracle (`oracle/boottost.R`、2 回流した) で確かめました。oracle は `r-experiment-check.mjs` で `source` の
1 行 (oracle の共通の補助) だけが指摘され、他は通ります。記録は `experiments/feat135-boottost-log.md` (時系列)。

コンテナを止めたのは自分の oracle 1 回だけ (2 回目の途中で oracle 自身の照合用の計算の誤りに気づいて止め、直して流し直した)。
もう 1 体のエージェントの作業ツリー (wt/integ) とコンテナには触れていません。

## 1. 答えのうち R で確かめられた所・違った所

| 答えの段 | 照合 | 結果 |
|---|---|---|
| 2 標本の再標本の統計量 T* = (x̄c* − ȳc*)/sqrt(s*x²/nx + s*y²/ny)、x̄c* = x̄* − x̄ + z̄、**分散は x̄c* のまわり** (再標本自身の平均のまわりではない) | diag3 の 60 seed × 3 (eqb 1、0.3、mu 0.5) | **180/180 で一致** (p 値 3 つすべて)。Efron-Tibshirani の (自身の分散の) 統計量は 172-178/180 |
| 対応あり: M* = z̄* − z̄、分散は M* のまわり | diag3 の 59 seed | **59/59 で一致** |
| 1 標本: 再標本自身の平均のまわりの分散 | diag3 の 58 seed | **違った** (両側 24/58、限界 0-1/58)。**対応ありと同じ形 (M* のまわり) なら 58/58**。答えの 1 標本の段は誤り (受け取ったときに食い違いとして指摘済みの所) |
| p 値の不等号: 下側 #(T* > tL)/R、上側 #(T* < tU)/R、両側 2 min(#(T* ≤ t0), #(T* > t0))/R、分母 R (R + 1 でない) | 同上と diag2 の 21 ブロック | 一致 |
| 比べる t は元のデータの t_TOST の t (限界は mu でずらさない)、中心化は mu によらない | 同上 (mu 0.5、0.1 を含む) | 一致 |
| 表示の t・SE・df は t 検定のもの | diag2、oracle | 一致 |
| var.equal = TRUE でも再標本は Welch の形 (答えは var.equal に触れず Welch と書く) | oracle の n 30 と 25 | **違った**: TOSTER は var.equal で (ずらした平均のまわりの分散を) 併合する (491/499 対 Welch 形の 493/499)。x8/y9 では区別がつかなかった |
| 信頼区間 stud: Q = (θ* − θ)/se*、限界 θ − se q(1−α)、θ − se q(α)、水準 1 − 2α、分位点は (B+1)p の位置で正規スコアの上で補間、端は最小・最大 | diag2 の stud 9 ブロックと oracle | 一致 (生の差と SMD。SMD の se* は t_TOST の `"z"` の区間の SE) |
| basic | diag2 の 6 ブロック | 一致 (答えは「選べる」とだけ。同じ補間の 2θ − q) |
| perc | diag2 の 6 ブロック | 答えに手順なし。正規スコアの補間は 0/6、**R の quantile の type 7 が 12/12** (生と SMD) |
| eqb 1 つ (絶対値で対称)・2 つ (小さいほうが下限)、eqbound_type SMD (元のデータの分母で生の単位へ) | oracle | 一致 |
| 1 − 2α の水準 | oracle (alpha 0.1、0.01、0.2) | 一致 |

答えに無かったが出力から分かったこと: `boot$raw` は d* − mu、Raw の SE は sd(boot$raw)、`boot$SMD` は再標本の t_TOST の
SMD (対応ありは対を再標本、mu があると d* **+** mu の SMD = t_TOST の既知の扱い)、`glass` と `rm_correction` は boot_t_TOST
では**無視される** (ラベルも g(av)・g(z) のまま)、MET の注記は限界が 0 を含めば p 値によらず出る、boot の警告
`extreme order statistics used as endpoints` は (R + 1)α がちょうど 1 や R のとき (R = 19、α 0.05) にも出る、NA は除かれる、
R = 2・3 はこのデータでは動く (diag3 のデータでは R = 1・3 で失敗)。

## 2. TOSTER の統計量は誤り (模倣しない)

TOSTER は各再標本の分散を、その再標本の平均ではなく「帰無仮説へずらした平均」のまわりで取ります。分散に n(x̄ − z̄)²/(n − 1)
(2 標本) や n z̄²/(n − 1) (1 標本・対) が上乗せされ、**1 標本と対では位置に対して不変でない**: データと限界に c を足すと
p 値が変わる (oracle の x8、x8 + 10、x8 − 5.5)。diag2 のデータ (平均 5.5) の 1 標本で限界 5 と 6 なら、oracle の 4 つの
seed (11、6、8、12) のどれでも両方の限界の p 値が 0 になります (rStats.js は 0〜0.06) (再標本の SE が平均の大きさで膨らみ、T* がほぼ 0 に縮むため)。vignette が引く Efron and Tibshirani のアルゴリズム
16.2 は、ずらした再標本をそれ自身の SD でスチューデント化するもの (= 再標本自身の分散) です。

rStats.js は **Efron-Tibshirani の統計量** (各再標本自身の標準誤差、`varEqual` では併合 = TOSTER と同じ形) で p 値を出します。
再標本・反復値・区間・t 検定は TOSTER と同じで、違うのは p 値だけです。TOSTER の統計量は内部の関数 `bootTTOSTCore(...,
"toster")` に残し、R との照合の試験だけで使います (export しない)。

## 3. 足した関数・オプション

| 対象 | 追加 | R |
|---|---|---|
| `bootTTOST(x, y?, options)` (新規、`/tests`) | オプション: `eqb`・`lowEqbound`・`highEqbound`・`hypothesis`・`paired`・`varEqual`・`alpha`・`mu`・`eqboundType`・`biasCorrection`・`rmCorrection`・`glass` (tTOST と同じ、`smdCi` なし)、`R` (既定 1999、2 から 2^24)、`bootCi` (`"stud"` 既定・`"basic"`・`"perc"`)。結果: tTOST と同じ形 (`tTest`・`lower`・`upper` の t・se・df と bootstrap の p 値、`pValue`、`bounds`、`raw`・`smd` の推定値・bootstrap SE・区間)、`boot: { raw, smd }`、`R`、`bootCi`、`confLevel`、`method` ("Bootstrapped " + t 検定の名前)、`hypothesis`、`warnings`。型 `BootTTOSTOptions`・`BootTTOSTResult` | `TOSTER::boot_t_TOST()` |

置き場は logTOST・wilcoxTOST と同じ `src/htest/tostExtra.ts`。tTOST.ts の内部の `standardised`・`settingsOf`・`Moments`・
`Settings` を (内部用に) export して共有。再標本は R の `sample(x, n R, TRUE)` を R 行の行列に並べた順 (1・2 標本、2 標本は
x の後に y)、対応ありは反復ごとに n 個の対、同じ seed で R と同じ再標本になります (試験で R の 288 番目・97 番目の一様乱数の
位置まで確認)。各反復の平均と平方和は Welford の逐次更新で 1 回の抽出から (メモリ O(R))。

TSDoc (`@example` と「Equivalent to `TOSTER::boot_t_TOST()` in R.」)、`node scripts/option-keys.mjs --write`
(`BOOT_TTOST_KEYS`)、`test/comparisons.json`、`test/demo.test.ts` の `NOT_IN_DEMO_YET`、日本語 API
(`docs/ja/api/hypothesis-tests.json` の 48 項目)、`docs/ja/r-functions.json` と `docs/r-functions.md`・
`docs/ja/r-functions.md` の再生成。

## 4. Choices と決め方

すべて「推奨どおりに決めた (ユーザーの確認待ち)」。`oracle/methodcomparison-behaviour.md` 4.6 の Choice 6 を書き換え、
7〜11 を足しました。

- 6 (API): 上の表のとおり。名前は `bootTTOST`、TOSTER の `R` はそのまま `R`。
- 7 (p 値の統計量): (a) Efron-Tibshirani (推奨・採用)、(b) TOSTER の、(c) 両方をオプションで。R の誤りは模倣しない規則に従い (a)。
- 8 (mu): tTOST と同じく差から mu を引く (限界の検定も SMD も)。生の反復値 d* − mu は TOSTER と同じ。
- 9 (退化した再標本): 0/0 の反復は p 値から除いて警告 (分母は統計量のある反復の数)、±Inf は数える、区間の分位点と
  bootstrap SE は有限の反復値で (TOSTER では t 検定が止まる)。
- 10 (R と注記): R は 2 から 2^24、boot の警告と TOSTER の注記は warnings に、MET の注記は TOSTER と同じく限界が 0 を
  含むとき常に、NaN は除く。
- 11 (`glass`・`rmCorrection`): TOSTER の boot_t_TOST は受け取って無視する。rStats.js は tTOST と同じく SMD に適用
  (推奨)。代案は拒否。

## 5. R との照合 (fixture `bootTTOST`、53 件)

`test/bootTTOST.test.ts`:
- rStats.js の p 値 (Efron-Tibshirani) は、oracle が同じ再標本を R の自前のコードで引き直して数えた `own.et` と**全 53 件で
  一致** (p 値は 1/R の倍数なので完全一致で比較)。
- TOSTER の統計量 (内部) は TOSTER の p 値と全件一致 (mu ≠ 0 の 4 件は両側だけ。限界は TOSTER が mu でずらさないので
  比べない)。oracle の `own.toster` も TOSTER の p 値と全件一致。
- 反復値 `boot.raw` (データの尺度の 1e-13)、`boot.smd` (1e-12)、生と SMD の推定値・bootstrap SE・区間 3 種 (1e-11)、t・SE・df、
  限界、method、ラベル、注記、boot の警告: 一致。SMD は mu ≠ 0 (TOSTER は d + mu) と glass・rmCorrection の 4 件 (TOSTER が
  無視) を除いて比較。

## 6. 端のケースの点検

点検済み (`test/bootTTOSTEdge.test.ts`):
- 尺度: 2^±498 (≈ 1e±150)、2^±996 (≈ 1e±300) で 3 つの設計とも p 値が一致、推定値・SE・区間・反復値が尺度倍 (1e-12)。
  10 進の倍率 (1e150) は正確でないため、対応ありで「ほぼ同じ差だけの再標本」の SE が 0 でなく 1e-17 になり、巨大な (有限なので
  残る) pivot が stud の区間を動かす (ブートストラップ t の既知の弱さ。R でも同じ)。
- 位置: 2 標本の共通のずれ (1e3、1e8、−1e6)、対応ありのデータと限界のずれで p 値が一致 (TOSTER は 1 標本で不一致、oracle)。
- 定義: p 値が 1/R の倍数、EQU は max・MET は min、1 − 2α、t 検定は tTOST と同じ、raw.se が反復値の SD。
- 乱数の位置: R と同じ (2 標本 288 番目、1 標本 97 番目)。
- 退化: 同点の多い n = 3、0/0 の反復 ([1, 1, 3] と [0, 0, 2]、警告)、各群 n = 2、R = 2 (boot の警告)。
- NaN の除去 (2 標本・対応あり)。
- 速さ: 4000 + 4000、R = 1999 (1600 万回の抽出) で約 1.4 秒、ほとんどが添字の抽出 (rStats.js の R_unif_index)。
- オプションの検査: R が 1・非整数・2^24 超、未知の bootCi、smdCi (未知のキー)、限界なし、定数データ、選択肢の省略形。

未点検: 欠測の多い大きな n、重み (この関数にはない)、R との照合での 1e±300 (R の t_TOST 側の挙動)、MET の注記が出ない
条件の網羅 (2 件で推定)、paired の rmCorrection・glass の値そのもの (tTOST の standardised で、tTOST の試験で照合済み)。

## 7. 残ったもの

- TOSTER の統計量の誤りの報告 (TOSTER の作者へ。ユーザーが別の LLM で): 案は下の差異 DB の文。
- `boot_log_TOST` は対象外 (未着手)。
- デモの例 (統合のとき)。

## 8. 差異 DB の本文の案

英 (03-deliberate-differences、仮説検定):

- **`bootTTOST`** (TOSTER's `boot_t_TOST`) studentizes each resample by its own standard error (Efron and Tibshirani 1993,
  algorithm 16.2, which TOSTER's vignette cites). TOSTER 0.8.6 takes each resample's variance about its mean moved to the
  null (x̄* − x̄ + z̄ for two samples, x̄* − x̄ for one sample and pairs) instead of about its own mean, which adds
  n(x̄ − z̄)²/(n − 1) or n x̄²/(n − 1) to every resample's variance: its p-values depend on the location of one sample or
  of pairs (far from 0 the resampled statistic shrinks toward 0: for one sample of mean 5.5 with the bounds 5 and 6
  both bound p-values are 0 for each of the 4 seeds tried) and on the observed difference of two samples. The resamples (drawn as TOSTER, the same for the same seed), the replicates, the intervals and the t tests
  are TOSTER's; only the p-values differ. As tTOST, `mu` is subtracted from the effect everywhere (TOSTER tests the
  bounds on the difference itself and gives the SMD of the difference plus mu); `glass` and `rmCorrection` apply to the
  standardised difference (TOSTER's boot_t_TOST ignores them); a replicate with no statistic (0/0) is left out of the
  p-values with a warning (TOSTER's t test stops); R may be 2 or 3 (TOSTER fails for some data).

日:

- **`bootTTOST`** (TOSTER の `boot_t_TOST`) は、各再標本をそれ自身の標準誤差でスチューデント化します (Efron and Tibshirani
  1993 のアルゴリズム 16.2。TOSTER の vignette が引くもの)。TOSTER 0.8.6 は各再標本の分散を、その再標本の平均ではなく帰無仮説へ
  ずらした平均 (2 標本では x̄* − x̄ + z̄、1 標本と対では x̄* − x̄) のまわりで取るため、どの再標本の分散にも n(x̄ − z̄)²/(n − 1)
  または n x̄²/(n − 1) が加わります: p 値が 1 標本や対の位置に依存し (0 から遠いと再標本の統計量が 0 へ縮む: 平均 5.5 の
  1 標本で限界 5 と 6 なら、試した 4 つの seed のどれでも両方の限界の p 値が 0)、2 標本では観測の差に依存します。再標本 (TOSTER と同じ方法で抽出し、同じ seed で同じもの)、反復値、区間、t 検定は
  TOSTER と同じで、違うのは p 値だけです。tTOST と同じく `mu` はどこでも効果から引きます (TOSTER は差そのものに対して限界を
  検定し、差に mu を足したものの SMD を与えます)。`glass` と `rmCorrection` は標準化した差に適用します (TOSTER の
  boot_t_TOST は無視します)。統計量が求まらない反復 (0/0) は警告を出して p 値から除きます (TOSTER では t 検定が止まります)。
  R は 2 や 3 でもよい (TOSTER はデータによって失敗します)。

報告 (reports.json) の候補: TOSTER の作者へ「boot_t_TOST の再標本の分散の中心」(上の 1 段落目と、位置をずらすと p 値が
変わる最小の例: oracle の x8、x8 + 10、x8 − 5.5、seed 12、R = 50)。

## 9. CHANGELOG・README・ROADMAP の案

CHANGELOG (英語、1.35.0 の Added):
- `bootTTOST` (`/tests`): TOSTER's `boot_t_TOST`, the bootstrap of the t statistic for equivalence and minimal-effect
  tests (one, two and paired samples) with studentized, basic or percentile bootstrap intervals of the raw effect and the
  standardised mean difference; the resamples are R's for the same seed. Its p-values studentize each resample by its own
  standard error (Efron and Tibshirani), unlike TOSTER's (see the differences).

README の表 (TOSTER の行): `t_TOST`、`tsum_TOST`、`log_TOST`、`wilcox_TOST` に `boot_t_TOST` → `bootTTOST` を足す。
ROADMAP: 「決めて含めていないもの」から boot_t_TOST を外し、`boot_log_TOST` を残す (未着手)。

## 10. 確認

- `npx tsc --noEmit -p tsconfig.json`: エラー 0
- `npx vitest run`: 821 ファイル通過、落ちたのは demo.test の CHANGELOG の検査 1 つだけ (許容。8566 件通過、34 件 skip)。`test/bootTTOST.test.ts` (2 件) と `test/bootTTOSTEdge.test.ts` (9 件) は全部通過
- `npx --yes typedoc@0.28.20 --emit none`: 警告 0
- `node scripts/api-ja-extract.mjs`: 未訳 0・stale 0
- `node scripts/option-keys.mjs --dry-run`: 変更 0
- `node scripts/r-index.mjs` (英・日) を再生成

## 11. コミット

- `5b94ce8a` 1.35.0 boottost: bootTTOST (実装、oracle・fixture `bootTTOST`、試験 2 ファイル、挙動の文書 4.6、日本語 API、
  r-functions の再生成、記録 `experiments/feat135-boottost-log.md`。依頼文と答え `experiments/feat135-boottost-chatgpt-request.md`・
  `-answer.md` も記録として同じコミットに含めた (作業ツリーに未追跡で置かれていたもの。内容は変えていない))
- この報告 (次のコミット)
