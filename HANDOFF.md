# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。古い記録は briefs/handoff/ (0.x〜1.42.1、1.44.2〜1.44.3、1.44.4〜1.49.2) と、
タグ `archive/w-1.50` の中の HANDOFF (1.49.3〜1.50.0 の作業中) と `archive/w-1.51` (1.51.0 の作業中)。調べるときは grep で節を探し、全体を読まない。版の中身は CHANGELOG.md、
R との違いは differences/ (docs/differences-from-r.md)、計画は ROADMAP.md、作業の細かい記録は experiments/。

## ここから再開 (2027-01-02): 1.52.3 を公開した。次は 1.52.4

**1.52.4 の途中 (2027-01-02)**: `watch1523m` の新しい種類は 10:00 までの分を判定済み (`experiments/fuzz-judge-1524/log.ja.md`)。`refGrid`・`emmeans` が、遠い共変量でデータのない組に数値を出す誤りを直した (`src/models/emmEstimable.ts`)。公開のときに `reliability/bugs.json` へ 1 件足す (`foundBy: fuzz`、`data: special`)。

**1.52.4 の直し 2 件目 (2027-01-02 夜)**: `lmer` がほぼ特異な山で止まる誤り (`src/models/mixedGlobal.ts`、ふつうのデータなので `bugs.json` は `data: ordinary`)。全体の試験 22,413 件合格。**運転は `~/fuzz/watch1524c`** (種 13200000000 から、束 `v1.52.3-fix-beside`)。R と rStats.js の答えを関数ごとに 1 万件まで nucbox の `~/fuzz-archive` に貯めている。新しい版は `node tools/replay.mjs <束> ~/fuzz-archive/<…>` で R なしに確かめられる。p 値の許容差は 1e-6 (反復計算の組は 0.001 のまま)。SciPy との突き合わせは `rstats-fuzz/tools/scipy/`。運転は直した版の `watch1524a`。ファジングの対象は 30 関数を足して 884。残る 65 は、読み込み・表示・言語・乱数を使う関数と、R に同じ関数のないものが中心 (比べられそうなのは `timeROCAucDiff`・`cumincPlotData`・`funnelPlotData` くらい)。次は、運転の新しい種類の判定。R175 (D1808) は R-bug-report に未連絡。

**広める作業 (2027-01-03)**: 論文より利用者を増やすことを優先する。比較ページ `docs/comparison.md`・`docs/ja/comparison.md` (jStat 2.0.0・simple-statistics・stdlib・webR、測定コードは `experiments/comparison-*`) を作った。公開中の比較記事 (Qiita・dev.to) は jStat 2.0.0 に合わせて更新済み。jStat の移行ガイドは 1.9.6 向けのままにし、2.0.0 からの移行記事は後回し。次の候補は Studio・Sheets を使用例として見せること。

- **rStats.js 1.52.3**: npm で公開済み (2027-01-02)。main は `36b126775`、タグ `v1.52.3`。コードは `fdb725cda` と同じ。CI は run 53212528299 (`1db329151`) で Node 22・24 とも合格。CDN とサイトも 1.52.3。#284 へ番号を知らせた (close は先方)。
- **次**: `watch1523m` (1.52.3 と同じコード) の新しい種類の判定。ファジングの対象外の計算関数 (約 35、`sobelTest`・`ssizePaired2x2` など) を、比べられるものから足す。見つけた誤りは 1.52.4。
- **R の報告**: R161〜R174 の判定は反映済み (R174 は説明書にある限界で、報告しない)。R175 (D1808) は R-bug-report に未連絡。報告先の issue (meta #138、lmerTest #75) は、ソースの引用があるので開かない。
- **push の注意**: zsh では `$C:refs/heads/main` の `:r` が変数の加工になる。`"${C}:refs/heads/main"` と書く。1.52.3 では main の push が失敗し、タグが先に出た (中身は正しく、すぐ push し直した)。

- **rStats.js 1.52.2**: npm で公開済み。main は `8822ea2ba`、タグ `v1.52.2`。CDN の `dist` の JS 663 ファイルはすべて 200、Pages は英日とも 1.52.2、デモは 537 例すべて R と一致、エラー 0。
- **rstats-ui 0.7.0**: npm で公開済み。main は `430e0b8`、タグ `v0.7.0`。rStats.js ^1.52.2 が要る。リスク比とハザード比の訳は 5 言語とも直った。サンプルアプリは 1.52.2 を使う。
- **済み**: #267・#272・#283 へ番号を知らせた (close は先方)。HANDOFF は main にも push。**残り**: 作業ブランチの `archive/` タグと 1.52.3 の worktree (確認)。
- **main の CI** (run 53073290966) は合格。Issue と main の HANDOFF の更新も済み。
- **今の運転は `~/fuzz/watch1523m`** (2027-01-02 06:49 から、種 12600000000 から、版は 1.52.3 と同じコード、`--changed tables,given`)。メモリは上限 11 GB のうち約 9 GB。
- **前の運転は `~/fuzz/watch1523l`** (2027-01-01 22:20 ごろから、種 12200000000 から、版は `v1.52.2-fix-2e8dfe9ce-lsmeans`、13 レーン、`--changed` なし)。`glmConfint` と `lmerStep` の直しも入っている。**`--changed` に `after`・`pooled`・`clmm` を入れない** (1 分 1,000〜3,000 件に落ちる)。速さは、時間を寄せている間は約 9,000 件、ふだんは約 13,000〜17,000 件。台帳と規則はコミットを `ops/send.sh` で送る。
- **`pooled`・`after` の判定は済んだ** (2027-01-01、`experiments/fuzz-judge-1523/log.ja.md`)。大半は R の探索の幅で、R の側の `control` を締めた。`after` は、違うとき共変量を中心化して R にもう一度きく (`src/meta.mjs`)。
- **1.52.3 に入る直し**: 効果量がすべて同じとき、`metabias` (Egger・Begg・Peters) と `regtest` の `lm` が丸め誤差を検定していた (`a058f0c9a`、CHANGELOG の Unreleased)。 ほかに `jointTests`・`emmTest` の同時検定 (大きな単位の共変量) と `classIntervals` の `box`。
- **`glmConfint`**: 応答がすべて 1 の群の下限が NaN になる誤り (`a2d1d5dc1`) と、分かれたデータで限界が NaN・無限大・誤った有限の値になる誤り (`4bbaba0bc`) を直した。全体の試験は合格 (22,375 件)。
- **`mauchlyTest`** (1 次従属な測定で p が NaN、`4d464b7ca`、D1802) と **`predictRmaMv`** (HCS・UN の切片だけのモデルで予測区間が NaN) も直した。D1801 は `timeROCCompare` の意図的な違い。
- **`glmConfint`** の土台の当てはめ (`2e8dfe9ce`) と **`lmerStep`** (階数の落ちたモデル。region と site など。D1803、R の側の件は R172)、**`lsMeans`** (2 値の共変量を平均でなく中間で計算していた。R の側の別の件は D1804・R173) も直した。
- **登録した R との違い**: D1797 (`regtest` の 1/n、R168)・D1798 (`ICC`・lme4、R169)・D1799 (metafor の REML が tau2 0 で止まる、R170)・D1800 (`nlm`、R171)、どれも未送信。D1788 (`ls_means` と文字列の列、候補 R161、未送信)・D1789 (Egger)・D1790 (`rmst2`)・D1791 (`joint_tests`、R162)・D1792 (`test(joint)`、R163)・D1793 (`meta` の群間の検定、R164)。D1794 (`survreg` の発散、R165)・D1795 (pROC、R166)・D1796 (mcr、R167)。R162〜R167 も未送信。R159 は R-bug-report の判定 (仕様) で取り下げ、R160 は先方が報告の準備済みで保留。
- **`jointTests`** (2027-01-02): 群が 1 対 1 の 2 つの要因で「(confounded)」の行を落としていたのを直した (1.49.2 からの誤り)。D1805 は行のまとめ方の違い。**`watch1523l` にはこの直しが入っていない**。次の差し替えで、今のコードの束と、`rstats-fuzz` の枝 `dummy-covariates` (作業ツリー `~/repos/EMUYN/rstats-fuzz-dummy`、0/1 の共変量の 4 種類) を main に入れて使う。入れると `after#` の種の番号と例の対応が変わるので、`watch1523l` の `after` の例の判定を先に済ませる。
- **`glmConfint`** (2027-01-02): 応答がすべて 0 の群がある poisson で、無限大の限界が行の順しだいで `NaN` になっていたのを直した (1.52.2 にもある)。全体の試験 22,401 件合格。**`watch1523l` には入っていない**。分かれたデータでは 15 行でも 1〜2 秒かかる例がある。
- **`metaSubgroup`** (2027-01-02): 標準誤差 0 の群があると、群間の検定が丸めしだいで `NaN` になっていたのを、いつも極限の値にした (D1793)。**`watch1523l` には入っていない**。差し替えたら、`rstats-fuzz` の台帳の `pooled(metaSubgroup) | groups | js-nan | stat` と `known.mjs` の `subgroup-se-0` の `js-nan` の条件を消す (再発が隠れるため)。
- **`clm` の `scale`** (2027-01-02): 尤度の山が 2 つあるとき、見つけた高い山を捨てて低い山を返すことがあった (行の順しだい、約 1,000 例に 1 例) のを直した。**`watch1523l` には入っていない**。差し替え後に `meta | given | rows permuted | wald | lo` が再び出たら、残る 1 例 (`given#12400038660p`) と同じ「高い山に届かない」形かを見る。
- **公開の時期 (ユーザーの判断、2027-01-01 23:30)**: `watch1523l` を 2027-01-02 の朝まで続けて流し、報告を判定してから 1.52.3 の公開の準備 (版の番号・CHANGELOG) に入る。それまで準備は始めない。push・タグ・npm・#284 への連絡は、その都度確認する。
- **次にやること (この順)**:
  1. `watch1523l` の新しい種類の判定 (`watch1523l` は 2027-01-01 23:21 の報告まで済み)。`tables(glmConfint) | value` は台帳に入れていない (直した誤りの再発を隠さないため)。0 と 1 を入れ替えたデータと比べて判定する。
  - **`ppr` の `beta`**: R と同じ応答の単位を既定にし、以前の単位に戻す `betaScale: "standardized"` を付けた (ユーザーの判断、2027-01-01。CHANGELOG の Changed)。結果に `betaScale` がないもの (1.52.2 以前で保存) は、`pprPredict` が以前の単位として読む。
  2. 対象外の約 95 関数 (`rstats-fuzz` の `tools/reached.mjs` で数える)。残りの大半は作図・読み込み・言語で、R と比べられるものはほぼない。種類を選んで比べるには `tools/only.mjs`。
  3. 以前の運転の未判定は照合済み (`log.ja.md` の最後)。`clm#9900006772` は過剰適合の山なので直さない。
- **依頼 #284** (対応のある割合の差、Tango 1998): **`pairedPropDiffCI` として作った** (`experiments/tango-284/log.ja.md`)。R の `PropCIs` とは 240 通りの乱数の表で一致 (差は最大 3.2e-7、`propcis.R`。許可リストへの追加はユーザーが 2027-01-01 に承認)。名前と形は #284 に投稿済み。残りは、公開のときのデモの例と番号の連絡。#285 (R-bug-report) は返信不要。
- **方針**: これから見つかる修正は 1.52.3。`clmConfint` の高速化はしない (ユーザーの判断、2027-01-01。時間がかかるのは正しい限界を見落とさないため)。

## 1.52.2 の公開の記録 (2027-01-01)

- **範囲**: `dev/w-1.52` の先端。コードは `eb56b78be` で固定した。以後に見つかる誤りは 1.52.3。
- **済んだ準備**: 版の番号、CHANGELOG (2027-01-01)、ROADMAP、弱点、誤りの一覧 (RV519〜RV541)、R との比較の総数、デモの例 `games-howell-intervals`、大きさの表、訳、新しい警告の 8 言語の登録。
- **CI の 1 回目 (run 53064209131、`7eef1199f`) は不合格**: 22,364 件中 4 件。どれも試験や一覧の側で、`src` は変えていない。(1) `ciCoords-best` は、重み 0.4 の同点を pROC が丸めで割る例だったので、重みを 0.37 にして R で作り直した (同点の扱いは整数の計算と 2,000 件すべて一致)。(2) `arima#3600200849` は尤度がほぼ平らで、Linux では -221.828 (1.52.1 は -221.840)。基準を -221.835 に。(3) 未照合の一覧に `arima` の組を登録し、44 通りを R と比べた (`experiments/combos-1522/`)。
- **CI の 2 回目 (run 53068361505、`26b050aaf`) は合格**: Node 22・24 とも 22,313 件、失敗 0。この後の変更は文書と件数だけ。
- **`clmConfint` の最も遅い例**: `clm#9990005056` 87 秒 (1.52.1 は 105 秒でも終わらない)。弱点の説明を「最大 87 秒」に直した。
- GitHub Actions はファジングに使わない (ユーザーの決定)。
- **1.52.3 へ**: `clm#9900006772` (尺度の共変量。データの単位で低い山に止まり、対数尤度が 1.7 低い)。
- **rstats-ui は 0.7.0 で出す** (ユーザーの決定、2027-01-01。main・タグまで任されている。npm の承認はユーザー)。下準備は一時フォルダの写しにあり、1.52.2 の公開後に本物のタグから作り直す。
- **残した課題**: `spec/rstats-cs/functions/mixed/clmm.json` の警告の一覧に `models.clmm.no-ordinary-maximum` と `models.clmm.quadrature-no-ordinary-maximum` がない (手書きの説明のある古い項目のずれで、`scaffold.mjs` が書き換えを止めている。同じ理由のものが 21 件)。警告文と訳そのものは登録済み。

## 前の版 (2026-12-31): 1.52.1 の公開

**方針 (ユーザー、2026-12-31)**: これから見つかる修正は 1.52.2 に入れる。公開を急がず、ファジングで確かめてから出す。#254 (関数の題名の 8 言語化) は 1.52.2 以降。

- **済んだ準備**: 新しい警告 4 件の登録と 8 言語の訳。`step`・`stepAIC` の仕様と訳 (`scope` があれば both、なければ backward)。日本語 API の訳 (stale 0)。`docs/reliability.md` の R との比較の表 (#259。印は `reliability:random`、元は `reliability/random.json`)。誤りの一覧 `reliability/bugs.json` に 1.51.0〜1.52.1 の 31 件 (RV488〜RV518)。版の番号、CHANGELOG の見出し (日付は公開の日に合わせる)、ROADMAP、大きさの表。関係する試験と検査 (differences・spec・demo・fuzz-coverage) は合格。
- `glm` と `arima` の新しい選択肢の組は、154 通りを R と比べた (`experiments/combos-1521/`)。
- **1.52.1 を公開した** (npm 2026-12-31 11:27 JST)。main は `06f0fb312`、タグ `v1.52.1`。全体の試験は `14fa42365` の CI (run 52848116627) で合格 (Node 22・24 とも 22,238 件)。
- **公開後の確認は済み**: npm の latest は 1.52.1、jsDelivr は入口 19 と chunk を含む 547 ファイルがすべて 200、Pages の API は英日とも 1.52.1、デモは 1.52.1 を読み込みエラー 0、「Compare with R」は 536 例すべて合格。
- **残り**: #55 へ版の番号、#259 へ印の名前と表の形を知らせる (確認のうえ)。main の CI (run 52885261701) の結果を見る。この HANDOFF を main へ push する (確認のうえ、文に `[skip ci]`)。
- **常時運転 (今)**: 2026-12-31 20:53 に `~/fuzz/watch1522g` へ差し替えた (版 `v1.52.1-fix-74784a06e`、種は 5000000000 から、`--before` は 1.52.1 と同じ計算の `428ae5c2a`、`--changed polr,clm,arima,glmer,nls,coxph,glm,geeglm,multinom`)。差し替え前の延べは 155,332,642 件 (直前の記録)。
- **負荷と網羅 (2026-12-31 21:14 から)**: ユーザーの指示で、差し替えと負荷の変更は確認なしで進め、事後に報告する。レーンは 8 → 11、CPU の上限は 16 スレッド (`FUZZ_LANES`・`FUZZ_CPUS`・`FUZZ_MEMORY`)。14 レーンではメモリーが 95 % になる。運転に 3 つの組を足した: `dist` (25 の分布の d/p/q/r)、`tests` (検定・多重比較・効果量・一致度の約 40 関数)、`examples` (`test/helpers/rcode/` の呼び出し例のデータを乱数で変える。約 770 関数)。`rCode` か呼び出し例を変えたら、`rstats-fuzz` で `ops/examples.sh <worktree>` を流してコミットする。外した例は `src/examples.mjs` の `APART` (関数の外のデータを探すもの、乱数の順が違うもの)。
- **常時運転 (前) は `~/fuzz/watch1523a`** (2027-01-01 11:22 から、版は公開した 1.52.2 と同じ `eb56b78be`、種は 10100000000 から、rstats-fuzz `1d55a7f`)。時間の半分を `examples` に、`clm` の信頼区間は 5 件に 1 件 (手元で全件を見るときは `FUZZ_ALL=1`)。`watch1522r` には未判定の 1〜6 件の種類が約 20 残る (`tests` の cohensD・hedgesG・kappamFleiss・grubbsTest・dunnettTest・pearsonTest、`examples` の 6 つ、`coxph` の行の順・原点など)。その前は `watch1522r` (2027-01-01 09:21 頃から、版は 1.52.2 の最終のコード `eb56b78be`、種は 9900000000 から)。その前は `watch1522q` (2027-01-01 午前から、版は分散がほぼ 0 の `clmm` の直し (D1785、`experiments/clmm-variance-near-zero-1522/log.ja.md`) を入れた `bc44e1aec`、種は 9700000000 から、`--changed` に `clmm` を足した)。その前は `watch1522p` (08:35 頃から、新しい 1 種類は判定済み、版は分離したデータの `glmer` の直し (D1784、`experiments/glmer-separated-1522/log.ja.md`) を入れた `fc192a708`、種は 9500000000 から)。差し替え前の延べは 170,240,381 件。**#283 (rStats-Sheets から、リスク比の訳)**: 参考文献の 7 件は直した (1.52.2 に入れると返信済み。公開したら番号を知らせる)。rstats-ui の側も直した (ユーザーの了承 2027-01-01)。rstats-ui の `locales/` は `spec/rstats-cs/locales` から作られるので、元の 111 か所を直した。rstats-ui には、1.52.2 の公開後に `scripts/build-metadata.mjs` で作り直すと入る (rstats-ui の版上げと公開は別に確認)。中国語は odds ratio (比值比)・link (连接)・binary (二分类) もそろえた (中国製のモデル 3 つに訊いた記録は `experiments/zh-terms-1522/log.ja.md`)。その前は `watch1522o` (08:18 頃から、新しい種類は 0、版は欠測のある `arima` の高速化を入れた `7c7e6f302`、種は 9300000000 から)。その前は `watch1522n` (08:03 頃から、新しい 1 種類は判定済み、版は `geeglm` の直し (D1783、`experiments/geeglm-newton-1522/log.ja.md`) を入れた `0cd52648c`、種は 8900000000 から)。その前は `watch1522m` (07:41 頃から、新しい種類は判定済み、版は `lmer` の外れ値の直しを入れた `78434db89`、種は 8700000000 から、`--changed` に `lmer` を足した)。その前は `watch1522l` (07:24 から、新しい 1 種類は判定済み、版は `coxZph` と `coxph` の直し (D1782、`experiments/coxzph-separated-1522/log.ja.md`) を入れた `f7dc786e2`、種は 8400000000 から)。残る `coxZph` の弱点: 「無限大かもしれない」の警告がない当てはめでは、今も特異のエラーになる (`coxZph#170001912` など)。その前は `watch1522k` (07:06 から、R と比べたのは約 17,700 件/分、新しい 2 種類は判定済み、版は `glmNb`・`coords` の重み・`glmer` の負の θ の直しを入れた `2a6642b13`、種は 8200000000 から。`--changed` に `glmNb` を足した)。`watch1522j` (00:38〜07:06、`4225171fa`) の 55 種類は判定済み。R と比べる速さが約 27,900 から 13,900 件/分に落ちたのは、`recent` の枠 (時間の半分) が R の遅い `examples` と `lmer` に集まったため。台帳に書くと枠から外れる。`lmer#7000185808` (外れ値 1 点の傾き) は直した (`experiments/lmer-far-value-1522/log.ja.md`、残るのは `lmer#8504008409` だけ)。`dist` と `examples` は全件を R に送る。`watch1522i` (21:45〜00:38、`9d930696c`) の新しい 53 種類は判定済み。その前は `watch1522h` (21:33〜21:45)。`watch1522g` の終わりには、`examples` の例が変えた乱数の種類 (`RNGkind`) が次の件に残る道具の誤りがあり、`dist(r…)` の偽の種類が付いたので、記録を分けた。1 件ごとに既定へ戻すように直した。同じ日に、未確認の種類がない間の `recent` の枠を取り戻そうとして 1 つの関数に全レーンが集中する誤りも直した (`src/watch.mjs` の `choose`)。
- **新しい組で見つかったもの** (約 60 万件、約 150 種類を判定): rStats.js の誤りは 0。新しい R の誤りは D1781 (epiR の `epi.ssequc` が半端な人数を返す、報告候補 R158) と D1780 (`pwilcox` などに大きさのベクトルを渡すと誤る。R 4.6.2 だけで、R-devel では修正済み)。
- **常時運転 (前)**: 2026-12-31 14:28 に `~/fuzz/watch1522b` へ差し替えた (版 `v1.52.1-fix-77eb3ace9`、種は 3000000000 から、`--before` は 1.52.1 と同じ計算の `428ae5c2a`、`--changed glmer,nls,coxph,glm`)。差し替え前の延べは 150,187,995 件。
- **常時運転 (前)**: 2026-12-31 12:57 から `watch1522a` (約 116 万件)。その前は 06:24 に `~/fuzz/watch1521n` へ差し替えた (版 `428ae5c2a`、種は 2600000000 から、`--before` は公開版の 1.52.0、`--changed geeglm,nls,arima,glmNb,influence,given,rmaMv`)。その後の計算のコードの変更は、警告の一覧だけ。09:22 で約 296 万件。新しく出た 4 種類は判定済み (同点 2、rStats.js の誤り 2。1.52.0 でも同じ)。cauchit の `glm` は、開始点を増やした分だけ遅い (CHANGELOG に記載)。 `multinom` を 1.52.0 と約 3.9 万件比べ、逸脱度が 0.01〜0.17 大きい所で止まる例が 4 件 (どれも分離したデータで、最大がなく、警告も出る。種 2703002060・2704002098・2704014383・2704016927)、小さくなった例が 83 件。1.52.2 で見る。前の `watch1521m` は約 1,144 万件で終えた。公開の前に報告を読む。
- **97 種類の判定は済んだ** (`experiments/fuzz-data-again/`)。例を 3〜5 件ずつ見た判定。R の誤りは D1766〜D1771 (報告の候補 R147〜R152、未送信)。
- **#264・#265 (R-bug-report)**: 新しい候補 19 件の検証結果を台帳に反映した (`experiments/r-bug-report/log.ja.md` の最後)。12 件がバグで報告の候補、7 件は報告しない (R148 は既報)。#265 の再現の出力も返信済み。作者への投稿はユーザーが行う。
- **1.52.2 で直したもの** (nucbox は 2026-12-31 12:57 から反映済み): `glm` の分離したデータの階数と、共線の列がある `glmAnova` の表、引き算で作った共線の列 (`test/glmRank1522.test.ts`)。 cauchit の分離したデータでは、低い逸脱度まで進むようになった。
- **61 種類の判定は済んだ** (2026-12-31、`experiments/fuzz-data-again/log.ja.md` の最後)。R の側 33、優劣なし 8、rStats.js の側 20。直したのは `glmer` (分離したデータで 50 秒の後にエラー)・`nls` (解の近くで止まる)・`coxph` (警告なしの NaN)。試験は `test/stoppedFits1522.test.ts`。nucbox の版にも反映済み (14:28)。R の誤りは D1772〜D1778、報告の候補 R153〜R156 (未送信)。再現は `experiments/r-faults-1522/`。
- **meta の 200 種類の判定は済んだ** (2026-12-31、`experiments/fuzz-data-again/log.ja.md` の最後)。直したのは `polr` (分離)・`clm` (`scale` の最も高い山、D1779)・`arima` (単位によるエラー)。試験は `test/ordinalSearch1522.test.ts`・`test/arimaUnit1522.test.ts`。nucbox の版にも反映済み (16:52)。
- **`arima` の弱点**: 平均なしで 0 から遠い系列は、階差モデルの解からも探すようにした (`besideUnitRoot`、`experiments/arima-unit-root-1522/log.ja.md`)。nucbox の版にも反映済み (17:30)。残る弱点: 単位で答えが変わる例、単位根に極端に近い最大 (`2400010359`・`2600003692`・`2600018182` で 0.08〜0.28 低い)、method CSS の単位による違い。**#277** で R-bug-report (vivobook15) にも調査を頼んだが、先方は R のソースを読むので、**返信の「原因」と「直し方の案」は実装に使わない** (クリーンルーム)。使ってよいのは、対数尤度・係数などの数値だけ。返信はユーザーの了承を得て読んだ (原因と直し方は書かれていなかった)。`16001504`・`70000946` は取りこぼしではなかった。D1746 は確認済みの R のバグ (R157、先方が Bugzilla への報告を準備中)。`besideUnitRoot` は返信が 1 件もないうちに、こちらだけで作った。
- **R を使わない検査の新しい 42 種類**: 判定済み (`experiments/fuzz-data-again/log.ja.md` の最後)。検査の道具を直した。`geeglm` は分離したデータで警告付きの結果を返すようにした (nucbox の版にも反映済み、17:49)。0 から遠い説明変数の `glmer` も直した (`experiments/glmer-far-origin-1522/log.ja.md`。nucbox の版にも反映済み、18:07)。`watch1522e` の新しい 3 種類 (`smoothRoc`・`glmnet`) は判定済み (rStats.js の誤りなし)。 `watch1522f` の R を使わない検査の 7 種類も判定済み (18:53 の報告まで、同じく誤りなし)。 `arima` に残る 0.1〜0.3 の差は、開始点を増やしても縮まらない (`experiments/arima-unit-root-1522/log.ja.md` の最後)。
- **#272 (rStats Studio から)**: 新しい関数 `gamesHowellIntervals` を入れた (`TukeyHSD` と同じ欄に `df` と `confLevel`。p 値は `gamesHowellTest` と同じ)。試験は `test/gamesHowellIntervals.test.ts`、R の式どおりの計算と PMCMRplus の p 値は `experiments/games-howell-1522/`。`rstatix` は R の検査の許可リストになく、比べていない。1.52.2 に入れる。**公開したら番号を知らせる。**
- **#267 (rStats Studio から)**: `rCode` に、正確な検定の両側 p 値が R と違うときの注記 (D1764) を入れた (`src/rcode/ties.ts`、`test/rCodeTies1522.test.ts`)。手元のデータで p 値が変わるときだけ出し、R の式で渡されたときと計算が大きすぎるときは「まれに違う」。`boschlooTest` は前からの注記 (D0489) で足りるとした。1.52.2 に入れると返信済み (2026-12-31)。**公開したら番号と注記の形を知らせる。**
- **#259**: rStats-Sheets が `reliability:random` の表の行「データの数」「両方の結果を比べられたもの」「関数」を読んでいる。**行の名前や値の形を変えるときは知らせる。**
- **`multinom` は直した**: 分離したデータで、ほぼ共線の列による手前の停止と、丸めであり得ないほど高く見える尤度。`experiments/multinom-collinear-1522/log.ja.md`。nucbox の版にも反映済み (20:53)。
- **1.52.2 以降へ**: 欠測のある季節の `arima` で 5〜6 秒かかる例 (`arima#8700000361`・`arima#8700003943`。1.52.1 では 11〜14 秒、`experiments/arima-missing-speed-1522/log.ja.md`)、`arima` の ML で単位円上に MA の根が 2 つある例、`clmConfint` のまれに 10〜20 秒かかる例 (計算は軽くした。探索の打ち切りは限界を失うので不採用。既知の弱点として残す、`experiments/clm-confint-speed-1522/log.ja.md`)、`arima` の単位で変わる低い山 (`2600003692` など)、D1660 の sigma2、件数の少ない関数を増やす案。

### ここまでの経緯 (2026-12-30 16:10 から)

- **目的**: 1.52.1 を、自信を持てるまで煮詰める。急いで公開しない (直すたびに公開を提案しない)。
- **作業場所**: worktree `.claude/worktrees/w-1.52`、ブランチ `dev/w-1.52`。変更はすべてコミット済みで、**未 push** (`git status -sb` の ahead)。最新の HANDOFF はこのファイル。リポジトリ直下の `HANDOFF.md` は main の古い版。
- **直したもの**: CHANGELOG の Unreleased。経緯と測定は `experiments/fuzz-data-again/log.ja.md`。最後の 6 つは `cauchit` の最も高い山、`clmm` と `structTS` の探索、`smoothSpline`、`structTS` の尤度の丸め (`30c46ac01`) と `omega` の一般因子 (`012aca55f`)。すべて nucbox へ反映済み。関係する試験は合格。**全体の試験はまだ** (公開の前に CI で 1 回)。
- **動いているもの**: nucbox の全関数の運転 `~/fuzz/watch1521m` (`fuzz-watch`、2026-12-30 13:56 から、版 `fbaa76e57`、`rstats-fuzz` は `e2b32d3`、種は 2400000000 から、`--changed given,glm,clm,polr,clmm,ets,structTS`)。丸 1 日は 12-31 13:56 ごろ。`given` は流れ始めた (13:58 に確認)。未確認が 5 種類になると自動で止まる。`given` は 580 件で一度止まり、12 種類を R の側と判定した (D1751〜D1754、報告の候補 R139・R140。`experiments/fuzz-data-again/log.ja.md` の最後)。**台帳 `e56fb06` を nucbox へ反映し、14:29 に `given` が再開した** (ユーザーの了承済み。運転はそのまま。台帳は自動で読み直される)。その後 `given` はまた 5 種類を超えて停止中。16:07 で全体は 1,655,942 件、台帳にない種類は 16。**16 種類はすべて判定済み**: 15 種類は R の側など (D1755〜D1757 を登録)、`geeglm` の標準誤差の NaN だけが rStats.js の誤りで、`aa452ef65` で直した (手元だけ)。**台帳 `9206a0e` を nucbox へ反映し、16:19 に `given` が再開した** (ユーザーの了承済み。3,520 件から)。16:24 で 15,352 件、新しい種類は 13。**13 種類とも判定済み**: `step`・`stepAIC` の既定の向き (`scope` なしで `"both"`、R は `"backward"`) だけが rStats.js の誤りで、手元で直した。17,400 件でまた止まり、**台帳 `e56bc0e` を反映して 16:37 に再開した** (ユーザーの了承済み。16:38 に 20,339 件)。その後の 2 種類 (`lmerTypes` の Type II、`ets(ANA)`) は判定済みで、台帳は `rstats-fuzz` の `a180f71` (手元だけ)。16:40 に `given` は 27,312 件で運転中、そのとき出ていた 4 種類も判定済みで、すべて R の側 (D1758・D1759 を登録、`survreg` の D1758 は報告の候補 R145、未送信)。台帳 `80ab15e` は 16:47 に nucbox へ反映した (ユーザーの了承済み)。`given` は 45,616 件で運転中。そのとき出ていた 5 種類と、16:52 までに出た `glmerOffset` のエラーも判定済み。**rStats.js の誤りは 1 つ** (`emmAt`: 原点から遠い共変量での `lm`・`glm` の `emmeans` の標準誤差。手元で直した)、残りは R の側。続けて出た `geeOffset` も R の側 (D1760)。台帳は nucbox へ送ってある (送付は確認不要)。21:03 に読んだ 18 種類も判定済み (`given` は 176,600 件で止まっていた)。**rStats.js の誤りは 2 つ** (`arima` の xreg の 1 行目に外れ値がある CSS-ML、`rmaMv` の相関 1 の端のそばの最大)。手元で直した。R の側は D1761 (`coxph` の頑健標準誤差、報告の候補 R146、未送信)・D1762・D1763 を登録。差し替えで入る直しは `geeglm`・`step`・`emmeans`・`arima`・`rmaMv` の 5 つ。**次の一手**: 新しく出る種類を判定し、12-31 14:00 ごろに報告を読む。`geeglm`・`step`・`emmeans` の直しは差し替えのときに入る。12-31 14:00 ごろの報告を読んだ後に、`geeglm` と `step` を直した版への差し替えを相談する。弱点として残すもの: `clm` の `scale` の係数が無限大へ向かうデータでは、ほかの係数の標準誤差もすべて NaN になる (警告は出る。1.52.0 と同じ。ふつうのデータでも 15,352 件中 3 件)。`geeglm`・`step` を直した版への差し替えは、ほかの直しとまとめてよい。12-31 14:00 ごろに報告を読む。`watch1521l` は 1,064,452 件で終了、記録は残してある。
- **延べ件数の記録** (ユーザーの指示 2026-12-30: 信頼性の指標として残す): `rstats-fuzz` の `records/totals.ja.md` と `records/runs.json`。`ops/totals.sh` が nucbox を読むだけで書き直す。運転を差し替えるときと公開の前に実行してコミットする。2026-12-30 13:57 で延べ 130,844,057 件、R と比べたのは 117,630,510 件。公開の文書 (`docs/reliability.md` の「Random comparison with R」、今は 1.49.2 の 10 万件のまま) に載せるかは、1.52.1 の公開のときにユーザーに聞く。
- **#55 の直し (nucbox へ反映済み)**: claude-code-work #55 (大きなデータで `Maximum call stack size exceeded`) の直し。`lmer`・`timeROC`・`fisherTest`・`format`・長い式など。試験は `test/stack1521.test.ts`、調べる道具は `CONTRACT_ONLY=large node scripts/contract-run.mjs <out> ...` (スタックを 200 KB にして 3 万行で呼ぶ)。直す前後で値の違いは 0。**1.52.1 を公開したら #55 に番号を知らせる** (rStats-Sheets の頼み)。
- **ファジングの網の目の見直し** (`experiments/fuzz-mesh/log.ja.md`): 一通り済み。`rstats-fuzz` の `given` は 31 種類の呼び出し (`84f4b09`、nucbox へ反映済み)。過去の重大な誤り 235 件のうち、ファジングが呼ぶ関数のものは 94 件、前後の版の差と種類が合う**候補**は 28 件 (1 件ずつ捕まえたと確かめた数ではない)。まだ呼ばない関数: `mediate`、`clogit`、`netmeta`、`mcreg`、`nlminb`、予測と区間の多く。
- **`cauchit` の 100 行以下 (`69fe1d0a5`、nucbox へ反映済み)**: `glm`・`clm`・`polr` で、行を復元抽出した 40 組への当てはめからも探す (Wood 2001)。`clmm` には入れない。`given` の 14 種類は R の側として台帳に入れた。
- **R の不具合の検証結果** (claude-code-work #59〜#252、R-bug-report から): 194 件の判定を台帳に反映した (`experiments/r-bug-report/log.ja.md`)。確定した分の報告の文面は先方が作り、送るのはユーザー。rStats.js の側からは送らない。Bugzilla などへの報告と Issue の close は R-bug-report 側が行う (ユーザーの決定 2026-12-30)。こちらは台帳へ反映し、close はしない。**R-bug-report からの要望には、確認なしで対応して返信してよい** (ユーザーの指示 2026-12-30)。報告済みの連絡は R081・R123・R142〜R144 と、開発版で修正済みの R141・D1601 まで反映した。公開の issue は開かない。**2026-12-30 に R-bug-report が、ユーザーの確認なしに公開の issue 6 件を投稿した** (pROC #265 は取り下げ、残り 5 件は残すとユーザーが決めた)。R の作者への投稿・返信は 1 件ずつユーザーの確認が要る。#255 の返事 (2026-12-30): 公開中の 5 件は最新の開発版でもすべて再現し、今後は投稿も返信もユーザーの確認を得てから行う。再現の実行の依頼 #253・#256・#257・#258 には返信済み。R045 (てこ比 1 の行の `sigma`: rStats.js は s、R のヘルプは NaN) の値を変えるかもユーザーに聞く。
- **`watch1521l` の `clmNominal` (js-nan) と `survfitCox` は調べた**: 前者は分離して両者とも「無効」とする当てはめ、後者は D1713。
- **R の誤りの記録** (ユーザーの指示 2026-12-30: R のバグやエラーはすべて記録する): ファジングで R の側とした違いのうち番号のなかった 26 件を再現し、D1722〜D1747 に登録した (`experiments/r-faults-1521/`)。疑いの濃い 9 件は報告の候補 R129〜R137 (未送信。送るのはユーザー)。今後も、R の側と判定したら同じ形で登録する。
- **`clmm` (cauchit) と `emmeans` の `at`** (`d3614ae7e`、nucbox へ反映済み): 行の順で答えが変わる例を、普通の最大を探し直す形で直した (`experiments/fuzz-data-again/log.ja.md` の最後)。`at: { x: 0.5 }` を受け付ける。
- **`watch1521k` の違いが多い理由**: `smoothRoc` を重点に加えて件数が増えただけ (割合は前と同じ 1.83 %)。
- **#254 (関数の題名を 8 言語で、rStats-Sheets から)**: rstats-ui のセッションが担当する (ユーザーの決定 2026-12-30)。説明は #254 のコメントに書いた。元は rStats.js の `spec/rstats-cs/locales/` で、この側の変更も要る。1.52.1 に入れるかは未定。
- **#259 (rStats-Sheets から、2026-12-30)**: `docs/reliability.md` の「乱数のデータでの R との比較」を常時運転の総数に更新し、`scripts/reliability.mjs` が書く表にしてほしいという依頼。急ぎではない。**1.52.1 の公開準備に入れる** (ユーザーの了承済み、返信済み)。載せる数は Issue の本文のとおりで、公開の直前に `ops/totals.sh` で確定する。試験の件数も直す。表の印と形が決まったら #259 に書く。
- **#260 (正確検定の許容幅、R-bug-report から)**: ユーザーの了承 (2026-12-30) で、両側 p 値の同順位の許容幅を 1e-7 から 1e-11 に狭め、`fisherTest` (r × c も)・`oddsRatio`・`mantelhaenTest` は近い組を整数で比べて許容幅をなくした (D1764、`experiments/exact-ties-1521/log.ja.md`)。`fisherTest`・`binomTest`・`poissonTest`・`mantelhaenTest` (exact)・`boschlooTest`・`oddsRatio`・McNemar の検出力。手元だけで、nucbox の版には未反映。差し替えた後は、R との違いとしてごくまれに出る (D1764 と判定する)。R・SciPy・fexact には投稿しない (先方の依頼)。`docs/ja/api/` にほかの関数の古くなった訳 (stale) が残っている (公開準備で訳す)。
- **D1660 (欠測のある `ets` の sigma2、#247)**: R-bug-report が「仕様の可能性が高い」に訂正し、台帳を直した。rStats.js の sigma2 も alpha が大きいと大きすぎる (alpha = 1、欠測 32% で約 1.5)。欠測の直後の残差を調整する案は `experiments/r-bug-report/log.ja.md` の最後。**1.52.1 には入れず、その後の課題にする (ユーザーの決定 2026-12-31)**。下の「次にやること」を参照。
- **`lmer` の結果の写し**: `structuredClone` や Worker の `postMessage` を通すと、`lmerSummary` と `ranova` がエラーになる (claude-code-work #58 で知らせた)。直すかは未定。
- **`ets` だけの運転 (`~/fuzz/ets1521a`、版 `012aca55f`) は 100,276 件で終了** (17:58)。R より低い山に止まる例が 3 種類 (AAN・AAdN・MAA) あり、原因は 1 つ: 格子の同じ点が仕上げの枠を使い切っていた。`eb7e0e4ce` で直した (`experiments/ets-profile/log.ja.md` の最後の節)。台帳は `cc55a39`。
- **`ets` に残る弱点**: 乗法誤差で、中央値の数十倍以上の外れ値がある系列。初期状態の側に山が複数あり、最良より 0.25 以上低いことがある (新しい種 1,977 件で 5 件)。R も同じ種類で止まる。直すなら、初期状態の解き方から。
- **次の一手**
  0. (2026-12-30) `watch1521j` の 531 万件の種類を調べ、`ets` と `smoothRoc` を直した (`6dbd52f4e`、手元だけ)。この版は `watch1521k` で運転中 (ユーザーの了承済み)。未調査: `coxph#2100030554` (8 行、外れ値 34300、標準誤差が R と 13 % 違う。R は収束しないと警告)。
     - 公開の準備に残すもの: 1.52.1 で足した警告 (`clmm` の cauchit、`smoothRoc` の 1 点) は 8 言語の訳と警告の一覧 (`src/format/warnings/`、`src/format/warningCatalog.ts`、`experiments/w147/`) が未登録。
     - `step`・`stepAIC` の仕様 (`spec/rstats-cs/functions/hypothesis-tests/step.json`・`step-aic.json`) の既定値 `"both"` と、8 言語の「(既定)」の文を、直した動き (`scope` があれば both、なければ backward) に合わせる。rstats-ui が既定値を明示して渡していないかも見る。
     - Qiita の記事 (差分ファジング): ユーザーが 2027-01-02 に投稿した (https://qiita.com/numero-uno-jpn/items/74e12501f06261454251)。英語版を dev.to にも投稿した (https://dev.to/naoyuki_umetani/differential-fuzzing-a-javascript-statistics-library-against-r-lessons-from-175-million-comparisons-53h8、原稿は `drafts-articles/article-fuzzing-devto.md`)。原稿は `drafts-articles/article-fuzzing.ja.md` (未追跡)、R-bug-report のレビューは claude-code-work #288。
  1. `watch1521k` の報告を読む (丸 1 日が目安、2026-12-31 07:40 ごろ)。台帳の「誤り」の種類 (`omega`・`factanal`・`glm`) は未確認に数えられないので、件数と例を直接見る。直しの要る種類がなければ 1.52.1 の公開を相談する。残る弱点: 分離したデータの `cauchit` で、反復の後半に階数が落ちて収束しない例 (警告は出る)。
  1. `watch1521i` の報告を読み、新しく出た種類の原因を調べる。直すものは手元で直してコミットする。`ets` を 10 万件に届かせるには 1 日以上かかるので、小さな直しのたびには差し替えない。
  3. 残った小さなもの: `clmm#1950001019` (最大より 1.8e-5 低い、原因未確認)、台帳の「open」、下の「次にやること」。
- **1.52.1 の完成の目安** (Claude が出した案): `ets` が 10 万件に届く。1.52.0 から変えた関数に rStats.js の誤りが残っていない。最後に直した版で丸 1 日流して、直しが必要な種類が新しく出ない。
- **承認**: 手元のコミットと次の作業へ進むことは不要。`rstats-fuzz` の新しいコミットを nucbox の `~/repos/rstats-fuzz` に送ることも不要 (ユーザー、2026-12-30)。push・main・タグ・npm・Issue・nucbox へのほかの書き込み (差し替えなど)・worktree やブランチの削除は、その都度聞く。
- **直し方**: 場合分けで済ませず、先に原因を測り、論文を調べて、どの場合にも同じ方法を使う。取り入れた論文は参考文献へ。
- **記事の更新原稿** (Qiita と dev.to、反映はユーザー): `drafts-articles/` (未コミット。リポジトリに入れるかは未確認なので、消さない)。

- **ファジング (2026-12-31 05:01 の 19 種類)**: すべて判定済み (`experiments/fuzz-data-again/log.ja.md` の最後)。新しい rStats.js の誤りはなし (`emmAt` の 1 種類は、直し済みの D1110)。`glmnet` の経路の長さを D1765 に登録。台帳 `c030a22` を nucbox に送付済み。

## 今の状態: 1.52.0 を公開済み (2026-12-29)

main f15ade66e (この記録のコミットの前)、タグ v1.52.0。npm の最新は rStats.js 1.52.0。中身は CHANGELOG の 1.52.0。
確認済み: ブランチと main の CI (Linux の Node 22・24 とブラウザ)、npm の latest と中身 (手元の build と一致)、jsDelivr の `dist` の JS 653 ファイル (npm の中身と一致)、API のページ (英日)、公開中のデモ (検定 75・モデル 96・データセット 28・時系列 57 の例がすべて一致、エラーなし。ほかのタブは見ていない)。

### 1.52.0 でしたこと

- **数値の探索で解く関数を測り、低い山に止まるものを直した** (ユーザーの方針: 継ぎ足しの試行より先に論文を調べる): `ets` (初期状態を回帰で解く)、`arima` (MA の格子、D1714)、`holtWinters` (D1715)、`factanal` (D1716)、`nls` (D1717)、`structTS` (D1718)、`omega` (D1719)、`rmaMv`、`smoothRoc`。R が途中で止まるデータでは R と値が変わる。記録は `experiments/ets-profile/`・`arima-starts/`・`rmamv-certified/`・`multimodal-survey/log.ja.md`。
- **速くした**: `glmnet`、`glmer`、`clmm`、`smoothSpline`、`loess`、`fisherTest`、長い系列の `arima` など。R との比較は `experiments/speed/log.ja.md`。
- 独立レビュー (1 体): 値の誤りはなし。指摘は 1 つを除いて直した。残り: `includeMean: false` の `arima` を 0 から遠いデータに使うと、どの版でも不安定 (120 件中、1.51.1 より良い 31、悪い 17)。
- **CI で落ちた例**: `stlf` の 1 例 (値 1e8、変動 1e-5) は、Node 22 の Linux だけ A と M の選択が入れ替わる。既知の差異を Mac で「もう違わない」と消すときは、Linux の Node 22 でも確かめる (違うなら `optional: true`)。
- 作業は worktree `.claude/worktrees/w-1.52` (ブランチ `dev/w-1.52`)。公開済み。消すのはユーザーに聞いてから。
- 比較記事 (Qiita と dev.to) の更新原稿を作った (2026-12-29)。`drafts-articles/` にある。反映はユーザー。

### 1.51.1 でしたこと

- **`/r-code` をすべての公開関数に広げた** (claude-code-work #46): 947 関数のうち 871 がコードを出す (3,089 例を R 4.6.2 で照合)。70 は `not-in-r`、6 (`glmConfint`・`trimfill`・`ppr`・`pprPredict`・`bootTTOST`・`powerStratify`) は結果がいつも違うので出さない。設計と理由は `briefs/r-code-1.51.ja.md`。
- 分野ごとの例は `test/helpers/rcode/<分野>.ts`。変えたら `node scripts/r-code-areas.mjs <分野>` → `npm run oracle -- r-code-<分野>` → `npx vitest run test/rCodeAreas.test.ts test/rCode.test.ts`。関数を足して対応表に書き忘れると `test/rCode.test.ts` が落ちる。
- #47 (`glmAnova` の負の二項分布) も直した。#46 と #47 は返信して閉じた (2026-12-29)。
- 計算のコードは変えていない。照合で見つかった問題は「次にやること」の 0。

### 始めるとき

- 1.51.1 の作業は worktree `.claude/worktrees/w-1.51.1` (ブランチ `dev/w-1.51.1`)。公開済み。消すのはユーザーに聞いてから。
- 1.51.0 の作業は worktree `.claude/worktrees/w-1.51` (ブランチ `dev/w-1.51`)。公開済み。履歴は main と別 (main には 1 コミットで載せた)。次の版は main から新しいブランチを切る。この worktree とブランチを消すのはユーザーに聞いてから。
- worktree `uispec` (dev/w-1.50) に**未コミットの Qiita の記事のファイル**がある (`experiments/lanes/qiita/`、`qiita-draft.ja.md`、`sum-prototype/`)。コミットするか、どこに置くかはユーザーに未確認なので、消さない。記事は投稿済み。
- 使い終わったブランチと worktree (`fix1492e`、`weightit`、dev/fix-1.49.* など) が手元に残っている。消すときはユーザーに確認。

### 1.51.0 でしたこと (コミットの番号は `archive/w-1.51` のもの)

できたもの (中身は CHANGELOG の 1.51.0):

- **`/r-code`** (claude-code-work #35): `glm` (式の形) とその結果を受け取る関数、分割表の効果量 11 関数 (4a7784a8a)、メタ分析 21 関数 (5ef251de2)、推定周辺平均 10 関数 (de3db6f20)、混合モデル 14 関数 (0cd6d5286)。`glmConfint` (D0514) と `trimfill` (D0829) は常に `call` を返さない。設計と、出さない設定の理由は `briefs/r-code-1.51.ja.md`。例 736 件を R 4.6.2 で照合。コードや例を変えたら `node scripts/r-code-cases.mjs && npm run oracle -- r-code`。
  - `metagen` など 8 関数の τ² の区間は R と違うが、コードを出して `notes` で知らせる (ユーザーの決定 2026-12-27)。
  - 混合モデルのコードには、lme4 を最適点まで進める `control` が必ず付く。`glmer` は 1e-4 で照合し、小さなずれと R の局所解は `notes` で知らせる。`profile` の区間は出さない (ユーザーの決定 2026-12-27)。
  - 推定周辺平均の `dunnettx` の補正は断り、`mvt` はコードを出して `notes` で知らせる (ユーザーの決定 2026-12-27)。
- **emmeans の修正** (97fc97339): `/r-code` の照合で見つかった、`covReduce` の式、`combine` の `tukey`、格子にない `by` など。R の値は `test/emmeans151.test.ts`。
- **`lmer`・`glmer` の `subset`** (c98977261): `poly()`・`ns()`・`bs()`・`scale()` の基底を、R と同じく全行から作る (`src/models/wholeData.ts`、`experiments/subset-basis/`)。
- **`test/levels146Same.test.ts`** の Windows でのパス (claude-code-work #42、da151dcce。返信して閉じた。Windows では未確認)。
- **`corTest`** の Spearman の連続修正: 相関が 0 をまたぐときの両側 p 値を R に合わせた。
- **`ets`**: 上向きの外れ値がある系列の、乗法誤差のモデルに開始点を足した (`experiments/ets-outlier/log.ja.md`)。続けて、初期状態の仕上げと、平滑化係数がすべて下限近くの開始点を足した (`experiments/ets-polish/log.ja.md`)。ふつうのデータでも R の既定より良い解に着くことが増え、R と値が違う (例: `Nile` の最初の 40 個の `holt`、D0802。ユーザーの決定 2026-12-27: R に合わせず、この版を使う)。

全体の試験は c98977261 の内容で流した (Node 24、19,696 件成功、失敗なし。その後に変えたのは `rCode` の注意書きの文 1 つで、関係する試験は成功)。Node 22 (Mac) の全体 19,681 件、ブラウザ、Linux x86_64 (Node 24) の関係する 14 ファイル 981 件も成功。CI (Linux の Node 22・24 とブラウザ) は eea928d42 で成功。

**独立レビュー** (2026-12-27、計算の変更と `/r-code` の 2 つ): 計算の値の誤りはなし。次を直した (詳しくは `briefs/r-code-1.51.ja.md` の「独立レビューで直したもの」と `experiments/ets-outlier/log.ja.md` の「時間の直し」)。
- `/r-code`: `reForm` の文字列がそのままコードになっていた。R の予約語の列名、`ref` の列の注意など。
- `ets`: 季節のある系列で遅すぎた。周期 24 と外れ値では、いまも 1 モデルに最大 7 秒ほどかかる (1.50.0 は 2 秒弱)。
- `emmeans` の `nuisance` は文字列 1 つでもよい。
- 直していないもの: 2 つの当てはめの間に `subset` の外の行を書き換えると、`lmerAnova` がエラーになる (まれ。誤った値は出ない)。

直した版の全体の試験 (Node 24、Mac): 19,709 件成功。失敗した網羅表の 5 件は、表を作り直して成功。

### 次にやること

**1.52.1 の後の課題: 欠測のある `ets` の `sigma2` と予測区間** (ユーザーの決定 2026-12-31。1.52.1 では計算を変えない)
- 今の `sigma2` は観測できた値の数を元に割るので、alpha が大きいと大きすぎる (ANN、欠測 32% で、平均は alpha 0.3 で 1.08、0.6 で 1.20、1 で約 1.5。真の値は 1)。
- 案: 欠測の直後の残差の二乗を 1 + (直前の欠測の数) × alpha² で割る。ANN の模擬実験では、どの alpha でも平均 1.01〜1.03。
- 先に文献を調べる: 傾向・季節・乗法の型では式が変わる。試したのは ANN だけ。
- 系列の末尾が欠測のときは、予測区間も一緒に直す (`sigma2` だけ直すと、区間に入る割合が 90% ほどに下がる場合がある)。
- 直したら D1660 の本文も合わせる。道具と結果は `experiments/ets-missing-sigma2/`、経緯は `experiments/r-bug-report/log.ja.md` の最後の方。

- **大きさ**: 設定の検査用の一覧 (`src/internal/nullableOptions.ts`、gzip で約 2.3 KB) は全関数の分が 1 つの表で、`pnorm` だけでも入る。関数ごとに分ければ減らせる (候補。ユーザーに未確認)。

0. **1.51.1 の照合で見つかった問題** (詳しくは `experiments/r-code-1511/findings.md`。直すかどうかはユーザーに未確認):
   - `ets` の探索 (ets#400005385) は 1.52.0 で作り直した (縮小した例で R より高い解に着く)。
   - `ets#400010724` (完全に当てはまるデータで rStats.js だけエラー)、`ets#400000345` (両方とも時間切れ、原因は未調査)。
   - `epiSsninfb` の人数 (報告 66 と 34、検出力の計算 68 と 34)、`free1waySummary` の片側検定で両側のままの係数の p 値。
   - 原因が未確定: `mcreg` (PBequi) の標準誤差、`mjca` の `subsetcat` の特異値。
   - 差異の一覧にないもの: `ccf`、`rlm`、`qcc`、`rstandard`、`classIntervals`。
1. **claude-code-work の Issue**: 届いているものを先に見る。
   - **Mac 版の Excel で rStats Sheets を試す依頼** (claude-code-work #43): この Mac に Excel がないので手順 1 で止め、`needs-user` を付けた。ユーザーが自分で Excel を入れる。入ったら手順 2 から。
2. **台帳の「open」を仕分ける**: `rlm`・`survreg`・`coxZph` は済んだ (2026-12-27)。R との比較の分は残り 169 種類。`loess` は区切り方を直したので見直す。
3. **後回しにした、直す余地のあるもの** (どれもまれ。`nls` のほかは台帳の note にもある):
   - `crr`: 1e16 の外れ値で、係数が標準誤差の 1 % 手前で止まる (crr#200000804)。
   - `glmNb` の sqrt リンク: rStats.js だけエラー。単位を変えると R もエラー (glmNb#200087381)。
   - `glm` のポアソン、極端な重みと外れ値: 25 回で収束しない (`converged: false` と警告。`maxit: 200` なら着く。glm#200060561)。
   - `ets` の AAN と外れ値: R の対数尤度が 0.16 高い (ets#200000139。仕上げを入れた後は確かめていない)。
   - `survreg`: 15 行ほどで、因子と 1e6 離れた共変量の積があり、係数が無限大に向かうと、警告なしに途中で止まる (survreg#170712900)。1e6 離れた `log(x1)` とほぼ共線の列では、決まる列を落とす (#170052750)。
   - `rlm`: 1e10 以上の値で完全に共線な列を特異と判定しない (収束しない警告は出る。rlm#170004882)。
   - `coxZph`: 0 から遠い共変量と無限大に向かう係数で、中心化すれば計算できるのにエラー (coxZph#170032405)。
   - `metabias` の Thompson 法と `metareg`: τ² の変化が 1e-5 を下回ると止まる (`metagen` などは最大まで進む)。R は当てはめの `control` を引き継ぐので、細かい条件の当てはめでは R のほうが正確。差はふつう 1e-4 以下、小さな単位の効果では大きい。
   - `nls`: R が反復を増やすと解ける例で、rStats.js は singular gradient のエラー (nls#200005160)。

入口を足すときは、`demo/app.js` の `areaUrls` だけでなく、`modules` を受け取る並び、`mergeLib`、`importLine` と、`test/browser/demo.mjs` の一覧も直す (並びがずれると乱数の例が合わなくなる)。

### 差分ファジングの常時運転 (nucbox)

- 2026-12-29 01:17 から、公開版 1.52.0 (`lib/v1.52.0-f15ade66e.mjs`)、種 600000000 から、出力は `~/fuzz/watch1520`、上限は 1 つの関数で 5 種類、全体で **100 種類** (ユーザーの決定 2026-12-29。それまでは 20)。`rstats-fuzz` は GitHub へは未 push で 6 コミット先。
- **公開前の確かめ (2026-12-29、ユーザーの決定)**: 1.52.1 は急がない。手元で直す → ファジングで確かめる、を自信を持てるまで繰り返してから公開を相談する。今の運転は、`ets` の後退 2 種類を直した版 (`50392518a`、`lib/v1.52.0-fix-50392518a.mjs`)、種は 700000000 から、記録は `~/fuzz/watch1521a`、`--changed ets,nls,arima,glmer,loess`。1.52.0 の運転 (`watch1520`) は約 1,768 万件で終え、11 種類のうち 10 種類を台帳に判定済み。残りは `groupTest(ansari)` の推定値。`ets` の直しの記録は `experiments/ets-profile/log.ja.md`。
- **ファジングに 7 関数を追加 (2026-12-29)**: `structTS`・`factanal`・`omega`・`rmaMv`・`glmnet`・`clmm`・`smoothRoc` (`rstats-fuzz` の `src/searches.mjs`)。見つかった `structTS` のエラー、`clm`・`clmm` の外れ値での標準誤差、`glmnet` の系列の終わりは直した (手元のコミット)。`smoothRoc` の「not enough points」は以前に決めた仕様で、直さない。`clmm#227` は rStats.js が正しい。原因と規則は `experiments/fuzz-data-again/log.ja.md`。残り: `clmm` の cauchit で標準誤差が NaN になる `clmm#137`。
- **前の版より極端に遅くなった関数を知らせる** (2026-12-29、ユーザーの依頼): `rstats-fuzz` の `watch --before <前の版の bundle>`。バッチの 5 % で同じ例を両方の版で交互に計算し、平均 2 倍以上か、1 件で 5 倍かつ 50 ms 以上遅い関数を報告に出す (`src/speed.mjs`)。上限には数えない。
- **今の運転 (2026-12-29 16:27 から)**: `lib/v1.52.0-fix-012aca55f.mjs` (`structTS` の尤度の丸めと `omega` の一般因子の直しを含む)、`--before` は公開版の 1.52.0、種は 1700000000 から、記録は `~/fuzz/watch1521h`、`--changed ets,structTS,omega`。`rstats-fuzz` は `5a2cd78` (`glm` に `cauchit`、`omega` に一般因子の残差を追加)。8 CPU・8 GB・並列 8。
- 前の運転 (2026-12-29 15:41〜16:27、約 37 万件): `lib/v1.52.0-fix-45a6e07e7.mjs` (`cauchit` の最も高い山 (`clm`・`polr`・`clmm`・二項の `glm`)、`clmm`・`structTS` の探索、`smoothSpline` の近い x のまとめ方の直しを含む)、`--before` は公開版の 1.52.0、種は 1600000000 から、記録は `~/fuzz/watch1521g`、`--changed ets,structTS,clmm,polr`。`rstats-fuzz` は `018f7b6`。8 CPU・8 GB・並列 8。
- 前の運転 (2026-12-29 14:49〜15:41、約 78 万件): `lib/v1.52.0-fix-49325bd0e.mjs` (`rlm`・`multinom` の分離・`geeglm`・`structTS`・`smoothRoc` の直しを含む)、`--before` は公開版の 1.52.0、種は 1500000000 から、記録は `~/fuzz/watch1521f`、`--changed ets,structTS,geeglm`。`rstats-fuzz` は `a178007`。上限を 5 → 8 CPU・6 → 8 GB・並列 8 に緩めた (20 スレッド・15 GB の機械、優先度は低いまま。ユーザーの了承、2026-12-29)。
- 前の運転 (2026-12-29 12:56〜14:49、約 116 万件): `lib/v1.52.0-fix-9507eb0ba.mjs` (`factanal` を最大まで続ける直しと、`glmnet` の有効集合の方法を含む)、`--before` は公開版の 1.52.0、種は 1300000000 から、記録は `~/fuzz/watch1521e`、`--changed` は前と同じ。`rstats-fuzz` は `a476ea5`。`multinom` は精度のために遅くなったので「遅くなった関数」に載ることがある (想定内)。
- 前の運転 (2026-12-29 12:31 から 12:56、約 25 万件、未確認は `structTS` の 1 種類だけで判定済み): `lib/v1.52.0-fix-be5966059.mjs` (`multinom` と `factanal` の直し込み)、`--before` は公開版の 1.52.0、種は 1200000000 から、記録は `~/fuzz/watch1521d`、`--changed` に `multinom,factanal` を追加。`rstats-fuzz` は `9387a8d`。`factanal` を最大まで続ける直しは、まだ入っていない。
- **`glmnet` の時間切れ (直した、nucbox へ反映済み)**: 有効集合の方法 (Jin ほか 2009) を座標降下に常に組み合わせた。経緯は `experiments/fuzz-data-again/log.ja.md`。**ユーザーの方針: 姑息的な場合分けで対応せず、論文を調べて、より正しくスマートな方法を使う。**
- 前の運転 (2026-12-29 12:06 から 12:31、約 19 万件): `lib/v1.52.0-fix-c5a5acfe7.mjs` (`cauchit` と `structTS` の直し込み)、`--before` は公開版の 1.52.0、種は 1000000000 から、記録は `~/fuzz/watch1521c`、`--changed ets,structTS,clm,clmm,glmnet`。`rstats-fuzz` は `2c9d9ac`。
- 前の運転 (2026-12-29 11:18 から 12:06): `lib/v1.52.0-fix-b0fa798fe.mjs` (7 関数の直し込み)、`--before` は公開版の 1.52.0、種は 800000000 から、記録は `~/fuzz/watch1521b`、`--changed ets,structTS,clm,clmm,glmnet`。`watch1521a` は約 92 万件で終えた (`ets` は約 3,600 件、未確認は `rma` の 4 種類。未仕分け)。
- **`clmm` の `cauchit`: 直した** (2026-12-29、手元のみ、nucbox へは反映済み)。偽の山に着いたときだけ期待情報量で当てはめ直して警告する (D1720)。`structTS` も直した: 尤度が平らな所で手前に止まる、傾きの分散が 0 の近くから離れられない。`watch1521b` の `structTS` の違いはこの 2 つと、R のエラー。記録は `experiments/fuzz-data-again/log.ja.md`。
- **`rstats-fuzz` の規則と台帳**: `watch1521b` の `omega`・`clmm`・`glmnet`・`rmaMv`・`smoothRoc`・`structTS` の分を足した (手元のコミット、nucbox へは反映済み)。未仕分けで残るのは `nls(logis)` の R のエラー、`loess`、`influence`、`glmNb` の se、`aovEz` など。
- **行の順番で結果が変わる例を調べて直した (2026-12-29)**: `rlm` の標準誤差 (直交基底)、`multinom` の分離の判定 (Albert・Anderson 1984)。続けて `geeglm` の標準誤差と `geeQIC` の CIC (直交基底、`9010cab66`)、`structTS` の探索 (厳密なスコア、`49325bd0e`)、`smoothRoc` の一定の群の検査も直した。`rstats-fuzz` の規則は `f5db23f`。**次の運転**: 束ねた版は `v1.52.0-fix-49325bd0e.mjs`。`ets` を 10 万件に届かせるため、`--changed` は `ets,structTS,geeglm` に絞る (この枠は全体の時間の 2 割で、7 関数で分けると `ets` が 1 日 3 万件ほどにしかならない)。手元のコミットと次の作業へ進むことは承認不要 (ユーザー、2026-12-29)。push・公開・nucbox への書き込みは都度確認。記録は `experiments/fuzz-data-again/log.ja.md`。
- **`cauchit`・`structTS`・`smoothSpline` (2026-12-29)**: `f8076fe6a` (`clm`・`polr`・`clmm`)、`a7aac4538` (`glm`)、`4aec6db63` (`structTS` の信頼領域法)、`45a6e07e7` (`smoothSpline`)。中身と測定は `experiments/fuzz-data-again/log.ja.md`。ファジングの `glm` は `cauchit` を引かないので、一時的な写しで 450 件を R と照合した (変更による違いは 0)。常時運転の `glm` に `cauchit` を足すのは未対応。
- **`watch1521b` の残りの種類を調べた (2026-12-29)**。rStats.js の問題は 2 つ、どちらも 1.51.1 から同じ。**どちらも直した** (nucbox へ反映済み。`multinom` は Cox・Higham 1998 の QR、`factanal` は別の開始点)。台帳と規則も `rstats-fuzz` に書いた (反映済み):
  - `multinom`: 遠い外れ値のある x と x^2 で、最大の手前で「収束」とし、警告もない (`multinom#800000620`: 逸脱度 104.452、R を厳しくすると 103.021)。変数を標準化して比べると、35,246 件中 14 件で逸脱度が 1e-4 以上違う (1 件は 5.6)。
  - `factanal`: 最初の探索が収束しないと、ほかの開始点を試さずエラー (7,203 件中 11 件、うち 5 件は 0.5 から始めれば解ける)。四因子で 1e-6 ほど手前に止まる例もある (`#800002212`)。
  - rStats.js の誤りではないもの: `nls(logis)` (二乗和は格子で見た最小以下)、`lowess` (局所の直線が点を通り、R は丸め誤差から頑健の重みを作る)、`arima` の CSS と欠損 (D1705)、`aovEz` の ges (`#800000451` は手計算で .0345、R の .0667 は被験者と誤差の平方和が等しい例)、`clm` の confint (R の端の尤度は切る値に届かない)、`holtWinters`、`loess` (D1673)、`influence` (1 - hat が 1e-14 で両側とも桁落ち)、`glmNb` の theta の se (theta が無限大へ)、`clmm#920000000`・`#920000024` (R の側)、`structTS#1000001135` (尤度が平ら)。
- **参考文献 (ユーザーの指示、2026-12-29)**: 計算に取り入れてうまくいった論文は `docs/references/references.json` と `api-map.json` に加える。1.52.0 の分の 7 本は追加済み。測定だけに使った論文は載せない。
- 前の運転 `~/fuzz/watch1511` (公開版 1.51.1、約 685 万件) は差し替えで終えた。未確認は 7 種類 (`wilcoxTest`・`geeglm`・`ets`)、未仕分け。
- 1.52.0 の `arima` で、より高い山が MA の単位円の上にあり、標準誤差が NaN になる例がある (`arima#600000016`、(2,0,2))。どのくらい出るかを見てから扱いを決める。
- 前の運転 `~/fuzz/watch151b` (`dev/w-1.51` の 1ff8dcf58、約 2,137 万件) は、未確認が 20 種類になって止まった。`hclust` の 3 種類のほかは台帳に書いていないので、新しい運転でもまた数えられる。
- 前の運転: `~/fuzz/watch150g` (約 702 万件)、`~/fuzz/watch151a` (約 417 万件、`ets` は 5 種類に達して早くに止まった)。
- 報告 (読むだけ): Mac の rstats-fuzz で `echo 'cat ~/fuzz/watch1521h/report.md' | bash ops/nucbox.sh`。`ops/send.sh` は nucbox の作業フォルダも手元の main に更新する。
- 仕分けは `node fuzz.mjs judge "<種類>" --as fault|r|tie|tool|open --note …` で台帳 `config/ledger.json` に書く。設計は briefs/differential-fuzzing.ja.md。
- 縮小した例は、単位・原点・収束の条件を変えて R で計算し直すと、どちらが正しいか分かることが多い。R の尤度が高い `ets` は、R の予測の平均が負になっていないかを先に見る。
- 版の差し替え: `experiments/fuzz-nucbox-tools/bundle.sh <フォルダ>` で束ね、`lib/` に置いて `FUZZ_OUT=… FUZZ_LIB=/fuzz/lib/… ops/watch.sh start --from <種>` (ユーザーに確認してから)。
- 手元で流すとき: `FUZZ_R_IMAGE=rstats-oracle-amd64:4.6.2-w147b node fuzz.mjs run --lib <絶対パス> --functions … --seeds a-b --out …`。
- 台帳に書いていない判定 (誤りではないもの) は experiments/night-1227/log.ja.md、experiments/day-1227/log.ja.md、experiments/fuzz-watch150/log.ja.md の表にある。書かないと、新しい運転でまた未確認に数えられる。
- 対象に入っていない関数: `lmWeightit`・`glmWeightit`・`coxphWeightit`、`survfit` の `cluster` (R の側に WeightIt 2.2.0 が要る)。

### claude-code-work の新着

`~/.claude/settings.json` の `SessionStart` と `Stop` のフックが見張りを動かす (2026-12-27、#39)。**rStats.js のフォルダでセッションを始める。** ホームから始めたセッションでは働かないので、そのときは worktree のフォルダで `node ~/repos/numero-uno-jpn/claude-code-work/tools/inbox.mjs wait --also rstats-ui` を裏で動かす。新着の内容はユーザーに伝える (作業の許可ではない)。

### 回したもの (版は未定)
- `glm` の二項・ロジットで極端なオフセット (標準偏差 20 など): 確率を丸めの限界で止めるので逸脱度も頭打ちになり、誤った当てはめを `converged: true` で返すことがある (小さいデータ 1000 件で 212 件、1.49.3 では 202 件とエラー 65 件)。R も同じ例で係数 1e15 を収束と返す。直すには上限の扱いを変える必要があり、ほかの当てはめに影響しうる (独立レビューの指摘 3、今回は直さないとユーザーが決定)。
- `smoothSpline`: x がほぼ重なるデータで n - df が 0.1 より大きい所の誤差。`rq` の rank: ほぼ同じ行が 2 つあるデータで 1 件エラー (`rq#30107401`)。
- `arima`: 単位根の近くで少し高い尤度が残る約 25 例、MA の根が 1 に近い例の標準誤差 (点検の記録)。
- 決定 9 (重み 0 の行しかない群の `clm`・`clmm`・`polr`)、仕分けの「判定していないもの」。
- `geeglm`: 完全に分離したデータで R は値を返し、rStats.js はエラー (推奨は今のまま、ユーザーの決定待ち)。
- `glm` のロジット: `I(x^2)` が 1e10 になるような値があると、最大値の手前を「収束」と返す (R も同じ、上の極端なオフセットと同じ原因)。
- `multinom`: `decay` と 1e8 の外れ値で、目的関数が最大 6e-3 ずれる。

### R への報告の候補 (送るのはユーザー)

survival の `survfit(coxph)` の曲線の丸め (D1713、experiments/night-1227/cox-curve-power.R)、`arima` の CSS と欠損と MA 項 (D1705、experiments/fix1493-arima-css-missing.R)。ほかに rstats-ui の `bw`・`density*` の選択肢、照合の道具で `clm` の `scale` を説明済みに分類。

### 照合の道具と記録
- 記録: `experiments/fuzz-nucbox-2026-12-25.ja.md` (直したもの・rStats.js が正しかったもの・未調査)。
- `nucbox-m3plus` (WSL2、つなぎ方は記憶の nucbox-linux-test-machine): 報告は `~/fuzz/night1/all/report.md` (前からの 20 種類) と `~/fuzz/night2/all/report.md` (新しい 22 種類)、同じ所に `state.json`。照合の道具は `~/repos/rstats-fuzz-more` (Mac では `~/repos/EMUYN/rstats-fuzz-more`、ブランチ `dev/more-functions`、未 push)。
- `experiments/fuzz-nucbox-tools/`: `show.sh 'fn#seed' …` (1.49.2 で縮めた例を出す)、`bundle.sh <フォルダ>` (直した版を 1 つのファイル `fixed.mjs` に。`fuzz.mjs … --lib <絶対パス>` で使う)、`only.mjs` (違いのあった種だけを流し直す)。
- `rstats-fuzz` は 2026-12-25 に非公開にして、差分ファジングの道具の置き場所として使う (Actions は使わない)。docs/reliability.md (英日) の紹介も削った。R との照合は nucbox で。
- 直した版の再照合: `regress.mjs` (1.49.2 と新しい版で答えが変わった例だけ R で判定) と `pairs.mjs` (R の台本がない関数を 1.49.2 と比べる)。

### 進め方 (ユーザーの指示)
- **1 つずつ短いコマンドに分ける。** 長い heredoc や複数の調査を 1 つに詰めると、許可の判定で止められる。ファイルは Write・Edit で作る。
- push・npm・Issue・nucbox への書き込みは、その都度確認する (`rstats-fuzz` のコミットを nucbox へ送ることは確認不要、2026-12-30)。手元のコードの変更とコミットは確認不要 (2026-12-29)。説明は短く、分かりやすく、日本語で。
- 機能を増やすよりバグ探しを優先する (2026-12-23。`/r-code` は例外としてユーザーが決めた)。日本語を別格にしない (英語が原文、7 言語は対等)。
- 全体の試験は同じコードで 1 回だけ。CI の試験を分けて同時に流すことはしない。

## ユーザーがすること (待ち)

- **1 月の初めにすること** (報告の台帳の followUp、`node scripts/differences.mjs due` で一覧): R001・R002・R011 は動きがなければ短い確認を 1 回、
  R057・R068 は R-devel で再現を確かめてから確認、R049 は新しい報告として出し直す。1 月中ごろ: R006 urca と R004 coxme に確認のメール。
  経緯は briefs/handoff/HANDOFF-1.44.4-1.49.2.md の「報告の見直し」。
- R018 (`wilcox.test`): 直した R が公開されたら照合し、rStats.js の規則 (D0079) を合わせるかを決める (経緯は同じファイルの「報告の台帳」)。

- **R への報告 R077・R078 の送付** (bugzilla、文面は differences/reports/R077.md・R078.md の「The text to send」、component は
  Analyses、cpgram は ChatGPT が Models を勧めた)。送ったら `node scripts/differences.mjs report submit R077 --on YYYY-MM-DD --channel r-bugzilla --ref PR#xxxxx`。

- **MASS への報告 R071〜R076 の送付** (R076 = lda の行列の形の na.omit、2026-12-11 に足した。メール `experiments/mass-email-2026-12.txt` と添付 `.R` は 6 件) (宛先は MASS の保守者 Brian Ripley、DESCRIPTION のアドレス。6 件とも同じ宛先): 文面は
  `differences/reports/R071.md`〜`R075.md` の「The text to send」。R071 theta.ml が尤度の最大点から離れて警告なしで止まる、
  R072 theta.* が fit の prior weights を使わない、R073 theta.md が根のないとき 0、R074 `theta.ml(limit = 1)` のエラー、
  R075 0 < y < 1 の逸脱度。送ったら `node scripts/differences.mjs report submit R071 --on YYYY-MM-DD --channel email` (R071〜R076 の各件)。

## 残っている候補 (機能追加は 1.44.0 で終了: 記録のみ)

- nlme の `gls`・`lme`、boot、mgcv の `gam`、G*Power の全範囲、car の `Anova` の glm への対応、survey の `svyglm` の負の二項
  (D1418)。実際の利用先 (ReactiveStat、rStats.cpp) が必要としたときだけ足す (2026-12-12 の相談)。

## 作業の手順と道具

### 決まりごと (記憶にも)
- **クリーンルーム**: R・R のパッケージ・GPL のソースは読まない (`body()`・`deparse(fun)`・`trace()`・関数の表示・readRDS も
  しない)。R の挙動は公開の呼び出しの出力で知る。R のスクリプトは流す前に必ず
  `fnm exec --using=v24.19.0 -- node scripts/r-experiment-check.mjs <file>`。
- R の出力で決まらない規則や、R のバグが疑わしい所は、ChatGPT を「外部の読み手」にする (依頼文は私が書き、ユーザーが送る)。
  依頼文・答え・R での照合の probe は `experiments/<topic>-chatgpt-request*.md`・`-answer*.md` に残す (クリーンルームの証拠)。
  答えは必ず R で確かめてから使う。
- R の誤りは真似ない。正しい式で実装し、差異の DB に記録する。
- 既存の計算のコードを変えたら全体の試験。公開の前に Linux でも (CI の Linux x86_64 で最後の桁が違うことがある)。
- push・タグ・npm・Issue・報告の送付はユーザーの了承の後。ブランチを消すのも聞いてから。
- 公開の前に、文脈を渡さないエージェント 1 体に `src` の差分を読ませる (1.50.0 では 2 回で、直したほうがよい点が計 6 件見つかった)。
- 大きな作業は独立エージェント 1 体 (worktree)、小さな作業は自分で。token を抑える (読むのは必要な範囲だけ、数えるのは
  スクリプトで)。

### 道具
- node は v24.19.0 (`node --version` で確かめる。18 が出たら `fnm exec --using=v24.19.0 -- <cmd>`)。Node 22 の全体の試験は
  `npx --yes node@22 node_modules/vitest/vitest.mjs run` (既知の落ちは test/precleanroomBits.test.ts の 4 件だけ)。
- 試験: `fnm exec --using=v24.19.0 -- npx vitest run [files]` (全体で約 10 分)。Linux x86_64: `sh scripts/linux-test.sh 22|24 <files>`
  (エミュレーションで遅い。docExamples はそこで esbuild が止まるので Mac と CI に任せる)。
- R: `docker run --rm -i --network none --memory 1200m --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8
  rstats-oracle-amd64:4.6.2 --vanilla - < file.R`。参照値は `npm run oracle -- <name>` (oracle/<name>.R → test/fixtures/<name>.json)。
- 網羅の配列 (fuzz1351): 仕様 `briefs/check-1.35.1/arrays/<name>.json` → `node scripts/fuzz-array.mjs <name>` (R のファイルの生成部分を
  書く) → R で流す → `node scripts/fuzz-array.mjs --check <name>` → 試験 (`FUZZ_FROM_EXPERIMENTS=1 FUZZ_SUMMARY=<dir>` で種類ごとに
  仕分け) → `oracle/_<name>.R` に写す → 分野ごとの fixture を `FUZZ1351_ONLY='^fuzz1351-<area>-' npm run oracle -- fuzz1351` (分野
  全体を作り直す。regression で約 1.5 時間。**1.48.0 から: 代わりに `node scripts/fuzz-fixture-splice.mjs <name>` で実験の出力を差し込む**、R を
  もう一度流さない) → `node scripts/fuzz-fixture-check.mjs` → コミットの後に
  `node scripts/fuzz-coverage.mjs --write-todo`。
- 差異の DB: `node scripts/differences.mjs add --after <id> --en-file a.md --ja-file b.md classification=...`、`tag`、`set`、
  `render`、`check`。報告: `report new` → bugReport を reports.json に書く → `report repro <id>` → `render`。
- 日本語版 API: `node scripts/api-ja-extract.mjs` で古くなった訳を見つけ、docs/ja/api/TRANSLATING.md に沿って訳す。
- 対応表: `node scripts/r-index.mjs > docs/r-functions.md`、`--ja` は docs/ja/r-functions.json の説明が要る。

### 公開の手順 (1.51.0 で使った形)
1. 版を上げる: `npm version X.Y.Z --no-git-tag-version`、demo/app.js の `VERSION` と `PREVIOUS` (一つ前の版)、README (英日) の
   Status と CDN、docs/api-reference.md・plotting.md (英日) の CDN、CHANGELOG の見出しの日付、ROADMAP の現状。
2. `npm run build` → `node scripts/size-tables.mjs` (大きさの表)。検査: api-ja-extract (stale 0)、differences check、
   `node scripts/demo-examples.mjs --check`、fuzz-coverage (未照合の関数 0)。全体の試験 (Node 24・22)、関係するファイルを Linux で。
3. 作業ブランチにコミットして push (確認)。ブランチの CI で全体の試験を 1 回だけ流す: `gh workflow run ci.yml --ref <ブランチ> -f full=true` (35〜50 分)。
   通ったら main に 1 コミットとして載せる (確認): 文の最後に `CI-Passed: <試験した 40 桁の sha>` を入れ、
   `C=$(git commit-tree "<ブランチ>^{tree}" -p origin/main -F msg.txt)` → `git push origin "${C}:refs/heads/main"`。
   **zsh では `$C:refs` の `:r` が変数の修飾と読まれて失敗する。波括弧と引用符を付ける。`| tail` を付けると失敗しても `&&` が続く** (1.50.0 で、main より先にタグが入った)。
   main に push すると Pages が公開中のデモを新しい版に作り直すが、npm の承認まではデモが一つ前の版 (`PREVIOUS`) に切り替わって動く。承認を急がなくてよい。
4. 軽量タグ `git tag vX.Y.Z <sha>` → main に入ったのを `git ls-remote origin refs/heads/main` で確かめてから `git push origin refs/tags/vX.Y.Z`。
   release.yml が npm の承認待ちに入れる (ログの "staged with id")。
5. ユーザーが `npm stage approve <id>` (Mac の対話端末で。直後は E409 のことがあるので数分待つ)。
6. 公開後の確認: レジストリの latest (`curl -s https://registry.npmjs.org/@numero-uno-jpn/rstats`)、**jsDelivr は入口のファイル (1.51.0 から 19。`package.json` は数えない) と、
   それが参照する chunk をすべて `curl -m 15` で取る** (1.42.0 で chunk 4 個が応答なしで止まり、デモが「読み込んでいます…」の
   まま止まった。直し方は `https://purge.jsdelivr.net/npm/@numero-uno-jpn/rstats@X.Y.Z/dist/chunks/<名前>.js`)、Pages の API (英日)、
   公開中のデモ (playwright の Chromium で、版・エラー 0・新しい例の pass)。デモの読み込みにタイムアウトは入れない (ユーザーの
   決定 2026-12-11: 確認の手順で防ぐ)。
7. claude-code-work の関係する Issue に、公開した版で例を計算し直した結果を書いて閉じる (確認)。
8. HANDOFF に公開の記録を書いて main に push する (文に `[skip ci]`)。作業ブランチの先端を**タグ** `archive/<名前>` にして push (ブランチにはしない)。
   手元の作業ブランチと worktree は聞いてから消す。
