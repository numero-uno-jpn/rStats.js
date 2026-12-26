# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態: 1.49.3 (誤りの直し) を公開済み (2026-12-25)

**1.49.3 の作業ブランチは `dev/fix-1.49.3` (worktree `.claude/worktrees/uispec`)。この HANDOFF と照合の記録もここに移した (`dev/fix-1.49.2-e` にはもう書かない)。** ブランチを push して CI で全試験を流す (`gh workflow run ci.yml --ref dev/fix-1.49.3 -f full=true`)。npm の最新は rStats.js 1.49.3 と rstats-ui 0.6.1。

入っているコミット (中身は CHANGELOG の 1.49.3):
- `dcdd590b1` crossAdjust の説明と検査 (claude-code-work #20)
- `02413fe4a` nlsConfint の NaN、`31f88881d` confintGlmer・confintLmer を速く (#21)
- `6b97f61df` smoothSpline の右端の節点、emmeans の cells・flat、lda の共線 (照合で発見)
- `39fa4bd06` crr、predictArima (照合で発見)
- `d8094e935` Dunnett 系を速く (#22)、`f62907220` rmaGlmm の logDensity を速く正確に (#23)

- `ed055207d` 仕分けで見つかった誤りの直し (rlm・coxph の残差と coxZph・geeglm・nls・survreg・arima の非定常・loess)、型宣言 (#24)、Windows の試験 (#25)、arima0Filter を速く (#26)
- `2973a94d4` 配列をオプションの位置に渡したときのエラー (#27、`pageTest` も)、`model.fn` (#28)
- `dda03f56b` timeROCCompare の説明文 (#29)。その後ユーザーの決定で計算も直した: 最後の 2 変数を閉じた形 + Gauss-Legendre (4 時点 25 秒 → 0.02 秒、10 時点 約 30 秒)。記録は experiments/fix1493-mvn/log.ja.md
- `487f632a1` 速さの試験は警告だけにする (`dev/fix-1.49.2-e` から)

乱数照合の仕分けは終わった (記録は下の experiments、直した後の数は次のとおり)。違いのあった例のうち rlm 187 件、survreg 28 件は全部、nls 659/680 件、arima 168/169 件が R と同じか上。geeglm は 12 件がまだエラー (完全分離など)、nls は 21 件がまだエラー。
Issue #19〜#29 は対応済み。関係する試験と型・仕様の検査は手元で通っている。

### 次にやること
**2026-12-26 の区切り (3 回目)。ここから始める:** 1.50.0 の中身は `dev/w-1.50` (worktree uispec、未 push) にまとめた。ユーザーの決定で、公開の前に差分ファジングを 1 日流して結果を見る。
- **夜の作業 (2026-12-27、ユーザーは就寝中、手元のコミットだけ):** 運転で見つかった違いを調べ、4 つを直した (記録 experiments/night-1227/log.ja.md、試験 test/night1227.test.ts、D1711〜D1713)。
  - `coxph` (と `survfit`・`crr`・`coxme`): どのリスク集合の中でも値が 1 つの共変量で、丸めの残りから係数や標準誤差を作っていた。`rma`: 極端に精度の高い研究があるときの tau2 の標準誤差と DL の桁落ち。`rma` の SJ の NaN。**`rq`: 説明変数が 12 個ほどになると、ふつうのデータでも既定の `maxit` でエラー** (台帳に「未判定」で入っていて、運転では目立たなかった)
  - 差分ファジングの弱点: 説明変数が少ないデータしか試していない。説明変数 12〜25 個のふつうのデータで 27 関数を試した所、エラーは `rq` だけだった (experiments/night-1227/many.mjs)。生成器に「説明変数の多いデータ」を足す案。
  - 常時運転は朝まで止めないため、上限だけを 200 種類 (1 関数 40) に上げた写し `~/fuzz/tool-night` で 01:40 から続けている (保存先は同じ watch150f、`rstats-fuzz` の repo は変えていない)。直した版への差し替えは未実施 (ユーザーと相談)。
  - 相談すること: 差し替え、`geeglm` の分離したデータでのエラー (geeglm#90003939、R は値を返す)、台帳の「open」394 種類の仕分け、`coxph` の `start` つきと `rq` の遅さ、`holtWinters` の平方和の谷。
- **朝の作業 (2026-12-27):** claude-code-work #34 の `ets` (低いほうの山で止まる、beta などを限界の近くに固定するとエラー) を直した (experiments/ets-starts/log.ja.md)。運転の違いから `nls` (解に着いているのにエラー) と `multinom` (分離したデータで途中で止まる) を直した (experiments/day-1227/log.ja.md、新しい種類の判定の表も)。#34 には返事済み。
  - 相談すること: `glm` のロジットが 1e10 のような説明変数で最大値の手前を「収束」と返す (R も同じ、下の「極端なオフセット」と同じ原因)。
- **1.50.0 の公開準備 (2026-12-27):** 版の番号・CHANGELOG・信頼性と修正の記録 (RV470〜RV487)・README・ROADMAP・性能・CDN・デモの版を書いた。`ets` の外れ値のあるデータでのエラーも直した (experiments/ets-starts/log.ja.md の追記)。2 回目の独立レビューも済み (重い誤りなし、中 3 件 `rq` の遅さ・`rma`・`ets` を直した。experiments/review-1.50/log.ja.md)。残り: push → ブランチの CI (full、1 回だけ) → 公開 → #32・#33・#34 を閉じる・#30 に返信。それぞれユーザーに確認。日付が変わったら CHANGELOG の日付を直す。
- **1.51.0 に入れるもの (ユーザーの決定 2026-12-27):** rStats.js の呼び出しに対応する R のコードを出す機能 (claude-code-work #35、rStats Studio の要望)。別の入口 `/r-code`、`rCode(名前, 引数)` → `setup`・`call`・`packages`・`unsupported`、`ref()` で R の式に差し替え、値の違うコードは出さず理由を返す。glm → 分割表の効果量 → メタ分析 → emmeans → 混合モデルの順。形の案は Issue の返事に。1.50.0 の公開後に始める。
- **claude-code-work の新着 (2026-12-27 から):** `~/repos/numero-uno-jpn/claude-code-work` に clone 済み。セッションの始めに worktree のフォルダで `node ~/repos/numero-uno-jpn/claude-code-work/tools/inbox.mjs wait --also rstats-ui` を裏で動かす (新着で終わる。内容をユーザーに伝えてから動かし直す)。SessionStart フックは足していない。
- **今の常時運転 (2026-12-27 07:16 から):** acf777a54 の版、種 200000000 から、出力は nucbox の `~/fuzz/watch150g`、上限 20 種類。`rstats-fuzz` は afc2ad7 (説明変数の多いデータ `many` と `ets` を足した)。夜に判定した種類は台帳に書いていないので、また未確認に数えられる。
- 前の運転: 常時運転は `dev/w-1.50` の 338d40f0b の bundle で流している (2026-12-26 20:57 から、種 170000000 から、出力は nucbox の `~/fuzz/watch150f`)。報告: `echo 'FUZZ_OUT=$HOME/fuzz/watch150f ops/watch.sh report' | ops/send.sh` (Mac の rstats-fuzz で)。前の運転は残してある: f4dd7d821 は `~/fuzz/watch150e` (198 万件、未確認 4 種類、どれも未調査: `coxph` の curves で R だけエラー 2 種類 (coxph#150106376p、coxph#150001575)・R の se だけ NaN (coxph#150011816)、`tTest(paired)` で rStats.js だけ「data are essentially constant」(tTest#150008059)。1 回だけは `coxph` の curves の se の値 (coxph#150065879: 348707900 と 1))、c09aa9338 は `~/fuzz/watch150d` (107 万件、未確認は `corTest(kendall)` の p 値 1 種類: corTest#130037153、1 回だけは `crr` 2 種類・`corTest(spearman)`・`nls(exp)`、どれも未調査)、610e2da11 は `~/fuzz/watch150c` (24 万件、未確認 0、1 回だけの `rma` 2 種類は未調査: rma#110000934、rma#110028761)、df978d264 は `~/fuzz/watch150b` (74 万件、`geeglm` の 2 種類が未確認)、8c758586c は `~/fuzz/watch150` (1,206 万件、未確認 10 種類)、1.49.3 は `~/fuzz/watch` (未確認 21 種類で止まった)。版を替えるときは `FUZZ_OUT` も新しくする (版の名前にフォルダが入り、同じ所では前の結果の退避に失敗しうる。未確認)
- `watch150` の未確認の仕分け (2026-12-26)。直した 3 つは 252752b41 (experiments/fuzz-watch150/log.ja.md、test/fuzzWatch150.test.ts):
  - **`lda` (R と違う、直せる)**: ほぼ重なる変数の組を捨てる境目。R は相関の形の固有値が `tol^2 (n - g) / (n - 1)` より大きければ残す (R の出力の二分探索、24 組で一致)。rStats.js の `correlationRank` は `tol^2`。例 lda#70066960
  - **`multinom` (rStats.js の誤り)**: 遠い外れ値と `I(x^2)` で反復が最大の手前で止まり、最大値があるのに「存在しない (分離)」と警告し、標準誤差が約 7〜10 % 小さい。60 桁の計算は R と一致。例 multinom#70003522
  - **`holtWinters` (rStats.js だけエラー)**: 乗法で "L-BFGS-B needs finite values of 'fn'"。例 tsTools#70218746
  - 誤りではない: `hclust` (同じ距離の組の選び方、どちらの高さも起こりうる)、`mantelhaenTest` (rStats.js が正しい)、`quadeTest` (同じデータを整数にすると R も NaN)、対応のある `tTest` (差がすべて 0、意図した扱い)、`rq` の `ker` (R だけエラー) と `nid` (解が複数、目的関数は同じ)、`geeglm` (分散が 0 に近い、または相関が下限 -1/(m-1))、`stl` と `holtWinters` の SSE (0 付近の丸め)
- claude-code-work #33 (平均・分散の計算を 4 つの部分和で速くする): 採用と返事済み、実装済み (src/internal/lanes.ts、scripts/gen-lanes.py が書く。experiments/lanes/log.ja.md)。前処理も短くした。10 万個 × 2 の `tTest` は 17.7 → 5.3 ms (SciPy は 0.8 ms、numpy の配列)。`wilcoxTest` (48 → 18 ms、SciPy 22) と `lm` (82 → 51 ms) も速くした (sortNumbers.ts の入れ物による並べ替え、ddLeastSquares.ts)。Issue は全体の試験 (CI) の後に結果を書いて閉じる (確認)。ここまで c09aa9338 で、常時運転に入っている。その後 `mean`・`sum` を「桁で分ける合計」(lanes.ts の `splitSum`) で速くした (`mean` 1.03 → 0.15 ms)。f4dd7d821 で、常時運転に入っている。さらに `variance`・`sd`・`cov`・`cor`・`tTest`・`onewayTest` も同じ考え方で速くした (lanes.ts の `cutOf`・`splitSquares`・`splitProducts`、summary.ts の `quickMoments`)。338d40f0b で、常時運転に入っている
- その 21 種類: R だけがエラーの大半は道具の問題 (前の例が残した R の `na.action`。`rstats-fuzz` b60063d で例ごとに戻す)。`loess` の区切り方は直した (D0906、experiments/loess-cells/)。rStats.js が正しいもの: `mantelhaenTest` (推定値は 30 桁の計算と一致、統計量は R の丸め)、`nls` の標準誤差と `glm` の p (R の反復が早く止まる)、`loess` の遠い外れ値。`tTest` は差がすべて 0 で mu が 0 でないとき、R は -Inf、rStats.js はエラー (意図した扱い)。これらは新しい運転にもまた出る (台帳には未記入)。
- claude-code-work #32 (0 から遠いデータの桁落ち): 同じ型の 22 関数をまとめて直した (D1710、experiments/far-from-zero/log.ja.md、test/farFromZero.test.ts)。ユーザーの決定で 1.50.0 に入れる。df978d264、Issue に返事済み。公開したら Issue を閉じる (確認)。
- 規則 `loess-small-cells` は外した (rstats-fuzz 92bf99c)。台帳の `loess` の「open」は新しい誤りを隠しうるので、R の `direct` と一致する例だけを自動で除く案を考える。
- 差分ファジングの対象に入っていない新しい関数: `lmWeightit`・`glmWeightit`・`coxphWeightit`、`survfit` の `cluster` (R の側に WeightIt 2.2.0 が要る)。公開後に足す案。
- 済んだこと (2026-12-26): D1708 は WeightIt 2.1.0 の誤りで 2.2.0 では直っている (286 例で一致、作者への報告は不要)。既知の違いの規則の点検 (experiments/fuzz-known-audit-2026-12-26.ja.md)。`smoothSpline` の GCV の桁落ち (D1709、experiments/spline-gcv/)、谷の選び方は R と同じまま (決定)。`rq` の `se: "rank"` のエラー (experiments/rq-rank-path/)。デモの例 2 つ。独立レビュー (指摘 4 件、3 件を直した: `minRootModulus`、`smoothSpline` の極端な lambda、`survfit` の `cluster` の速さ)。

1. 1.49.3 の公開は 2026-12-25 に完了 (main 805f96006、タグ v1.49.3、npm 承認済み、記録はタグ archive/fix-1.49.3)。確認済み: npm の latest 1.49.3、jsDelivr の入口 19 を含む 604 ファイルすべて 200、Pages の API と信頼性のページ (英日)、公開中のデモ (1.49.3、エラー 0)、main の CI と Pages。Windows での #25 の確認は先方に依頼済み、未確認。
2. nucbox で差分ファジング (乱数で作ったデータで R と結果を比べる試験) を流し続けている。一晩の試運転 (882 万件) は合格し、2026-12-26 07:00 ごろから**全関数の常時運転中** (1.49.3、種 60000000 から、CPU 5 スレッド、未確認 20 種類で自動停止、再起動後も再開)。nucbox の `~/repos/rstats-fuzz` で `ops/watch.sh status`・`report`・`pause`。仕分けは `node fuzz.mjs judge "<種類>" --as fault|r|tie|tool|open --note …` で台帳 `config/ledger.json` に書き、push して nucbox で pull。設計は briefs/differential-fuzzing.ja.md。
   - 試運転で見つけた誤り (`glm` の step size エラーと収束前の停止、`arima` の根の計算) は `dev/fix-1.49.4` (worktree uispec) で直した。試験は `test/fix1494.test.ts`。直した版と 1.49.3 は `experiments/fuzz-nucbox-tools/regress.mjs` で比べた。
   - **`dev/fix-1.49.4` と `dev/weightit-asympt` は別々のブランチで、どちらも未 push。** 次の版でまとめる (CHANGELOG はどちらも `## Unreleased`)。
   - claude-code-work #30 (IPTW の重みの推定まで考えた分散) は `dev/weightit-asympt` (worktree weightit、`ffbd08d8a`・`fbaa3f9c9`) で実装済み: `lmWeightit`・`glmWeightit`・`coxphWeightit`、`survfit` の `cluster`。期待値の表とは、Cox の `asympt` の標準誤差 2 行だけ違う (ATE 0.196503 対 WeightIt 0.198221、ATT 0.202710 対 0.200260)。WeightIt の誤りの疑い (D1708)。私が別に、データを 1・2・4 倍に複製して 1 人ずつ抜き、重みの推定からやり直した外挿値は ATE 0.196255、ATT 0.202653 で、rStats.js を支持した。ユーザーの決定 (2026-12-26): Cox は今の値のまま (WeightIt に合わせない)、Issue の合成データ 240 行は公開 repo に入れてよい。WeightIt 2.2.0 の実行結果で確定した (上)。残り: Issue への返信 (公開の後)。
3. 次の版へ回したもの:
   - `glm` の二項・ロジットで極端なオフセット (標準偏差 20 など): 確率を丸めの限界で止めるので逸脱度も頭打ちになり、誤った当てはめを `converged: true` で返すことがある (小さいデータ 1000 件で 212 件、1.49.3 では 202 件とエラー 65 件)。R も同じ例で係数 1e15 を収束と返す。直すには上限の扱いを変える必要があり、ほかの当てはめに影響しうる (独立レビューの指摘 3、今回は直さないとユーザーが決定)。
   - `smoothSpline`: x がほぼ重なるデータで n - df が 0.1 より大きい所の誤差。`rq` の rank: ほぼ同じ行が 2 つあるデータで 1 件エラー (`rq#30107401`)。
   - `arima`: 単位根の近くで少し高い尤度が残る約 25 例、MA の根が 1 に近い例の標準誤差 (点検の記録)。
   - 決定 9 (重み 0 の行しかない群の `clm`・`clmm`・`polr`)、仕分けの「判定していないもの」。
4. R への報告の候補 (送るのはユーザー): survival の `survfit(coxph)` の曲線の丸め (D1713、experiments/night-1227/cox-curve-power.R)、`arima` の CSS と欠損と MA 項 (D1705、experiments/fix1493-arima-css-missing.R)。ほかに rstats-ui の `bw`・`density*` の選択肢、照合の道具で `clm` の `scale` を説明済みに分類。

### 照合の道具と記録
- 記録: `experiments/fuzz-nucbox-2026-12-25.ja.md` (直したもの・rStats.js が正しかったもの・未調査)。
- `nucbox-m3plus` (WSL2、つなぎ方は記憶の nucbox-linux-test-machine): 報告は `~/fuzz/night1/all/report.md` (前からの 20 種類) と `~/fuzz/night2/all/report.md` (新しい 22 種類)、同じ所に `state.json`。照合の道具は `~/repos/rstats-fuzz-more` (Mac では `~/repos/EMUYN/rstats-fuzz-more`、ブランチ `dev/more-functions`、未 push)。
- `experiments/fuzz-nucbox-tools/`: `show.sh 'fn#seed' …` (1.49.2 で縮めた例を出す)、`bundle.sh <フォルダ>` (直した版を 1 つのファイル `fixed.mjs` に。`fuzz.mjs … --lib <絶対パス>` で使う)、`only.mjs` (違いのあった種だけを流し直す)。
- `rstats-fuzz` は 2026-12-25 に非公開にして、差分ファジングの道具の置き場所として使う (Actions は使わない)。docs/reliability.md (英日) の紹介も削った。R との照合は nucbox で。
- 直した版の再照合: `regress.mjs` (1.49.2 と新しい版で答えが変わった例だけ R で判定) と `pairs.mjs` (R の台本がない関数を 1.49.2 と比べる)。

### 進め方 (ユーザーの指示)
- **1 つずつ短いコマンドに分ける。** 長い heredoc や複数の調査を 1 つに詰めると、許可の判定で止められる。ファイルは Write・Edit で作る。
- コードの変更・コミット・push・npm・Issue への書き込みは、その都度確認する。説明は短く、分かりやすく。

## 前の状態: 1.49.2 を公開 (2026-12-24)
**1.49.2 を 2026-12-24 に公開** (main 4d8d3ea3f、タグ v1.49.2、Release run 51578692655、npm 承認済み (staged dcac4f02))。誤り 454 件の直し (briefs/debug/release-1.49.2.ja.md)。
公開後の確認: npm の latest 1.49.2、jsDelivr の入口 19 と 430 ファイルすべて 200、API 英日 v1.49.2、公開中のデモはエラー 0、「R と比べる」534 例すべて pass、npm から入れて動くこと。
- **全試験は 1 回だけ (ユーザーの決定):** ブランチの CI (full=true) が通ったら、公開の 1 コミットの文に `CI-Passed: <40 桁の sha>` を入れて main に push し、CI を待たずにタグ。release.yml が src・spec・scripts・package*.json・tsconfig の一致を確かめて試験を省く。落ちたら落ちた試験だけを流す。
- CI の試験を分けて同時に流すのはやらない (ユーザーの決定)。速さの試験は合否から外す (公開の後に着手)。
- 後片づけ (2026-12-24): 作業の記録はタグ archive/fix-1.49.2、claude-code-work の Issue #12・#13・#17 は結果を書いて閉じた。worktree は fix1492e だけ残し、dup1491・fix1492・fix1492b・fix1492d・fix1492f は消した (ブランチは手元に残っている。消すときはユーザーに確認)。
- 速さの試験は警告だけにした (test/helpers/timing.ts の noteTime、RSTATS_TIME_STRICT=1 で失敗にする)。この変更と HANDOFF は dev/fix-1.49.2-e にだけあり、**次の版と一緒に main へ**。
- 次の候補: 決定 9 (重み 0 だけの群の clm など)、R への報告 (送るのはユーザー)、rstats-ui 0.5.1 (メタデータを 1.49.2 から)。

## 前の状態: 1.49.1 を公開、1.49.2 (誤りの直し) を作業中 (2026-12-23、セッション 94)

**1.49.1 を 2026-12-23 に公開** (main 2e4a0c71e、CI run 51207517082 緑、タグ v1.49.1、Release run 51214449605、npm 承認済み (staged a819068f))。
速さだけの版で、結果は 1.49.0 と約 59 万件の比較でビット単位で同じ (Mac と Linux)。公開後の確認: npm の latest 1.49.1、jsDelivr の入口 19 と 409 ファイル
すべて 200、API 英日 v1.49.1、公開中のデモはエラー 0、「R と比べる」532 例すべて pass。提案の Issue (claude-code-work #2〜#11) は結果を書いて閉じた。
記録 experiments/dup1491-log.md、作業ブランチ dev/dup-1.49.1 (公開の木と同じなのは 8e32db719。archive のタグはこれに付ける)。

**1.49.2 を作業中:** 独立レビューで見つかった誤りの直し。計画と進み具合は briefs/debug/plan-1.49.2.ja.md (7 節 = 切り口を変えた読み直し、8 節 = 塊 C の分け方)、
報告は experiments/review2/、エージェントの決まりは briefs/debug/fix-1492-rules.md、記録は experiments/fix1492/<塊>/。
ブランチ: dev/fix-1.49.2 (A・C)、dev/fix-1.49.2-b (B)、dev/fix-1.49.2-d (D)。すべて手元だけ。

## 前の状態: 1.49.0 と rstats-ui 0.5.0 を公開 (2026-12-23、セッション 94)

**1.49.0 を 2026-12-23 に公開** (main cbda88bab、CI run 51153079126 緑、タグ v1.49.0、Release run 51160971886、npm 承認済み (staged 3a69b2dc))。
公開後の確認: npm の latest 1.49.0、jsDelivr の入口 19 と 406 ファイルすべて 200、Pages の API 英日 v1.49.0 で「References」「文献」が出る
(tTest・wilcoxTest・coxph・lmer・rmaMv)、公開中のデモは v1.49.0 を読みエラー 0、「R と比べる」532 例すべて pass。
記録 experiments/w149-log.md と experiments/{usage-na,references,spec-locales,format-terms}/log.md。

**rstats-ui 0.5.0 を 2026-12-23 に公開** (main abdd14a、タグ v0.5.0、CI・Pages 緑、npm 承認済み (staged 8178d5bf)): メタデータと 8 言語の文は v1.49.0 から
(訳は rStats.js の spec/rstats-cs/locales だけが持つ。訳す前に terms/concepts.json を見る)、peer ^1.49.0、vitest 196・ブラウザ試験。公開後の確認: npm の latest 0.5.0、
jsDelivr 193 ファイルすべて 200、公開中のサンプルは rStats.js 1.49.0 を読み、フォーム 14、エラー 0。版を上げるときは test/fixtures/calls-extra.json の rstats の欄も。

**ユーザーの方針 (2026-12-23):** 機能拡張よりバグ探しに専念する。日本語を別格にしない (英語が原文、7 言語は対等)。文献の解説は 8 言語。

**次にやること:**
1. 1.49.1: 同じ計算の重複を除く (作業ブランチ dev/dup-1.49.1、手元だけ。記録 experiments/dup1491-log.md)
2. その後のデバッグの案 (ユーザーの返事待ち): causal・多変量・時系列を文脈なしのエージェントでレビューし直す → 残りの分野 → 性質の試験 → 教科書の例の通しの再現 → 計算をわざと壊して試験が気づくかを見る
3. 文献の適用範囲の短い説明 (API の「原典:」の後) は英語だけ。7 言語とも補う
4. origin/chatgpt/statistical-glossary・docs/statistical-references・chatgpt/lean-foundations: 先端を archive のタグにして push し、ブランチを消す (その時にユーザーに確認)。
   作業の記録のタグ archive/w-1.49 (手元の dev/w-1.49) も
5. 片づけ (ユーザーに聞いてから): worktree usage-na・references・spec-locales・format-terms・w149 と手元の同名のブランチ、release/1.49.0、rstats-ui の dev/spec-locales・release/0.5.0 と一時フォルダの worktree ui-locales

残り (急がない): 訳と説明文は語を絞った点検と抜き取りだけで、全件は読んでいない。format で英語のまま出る欄の一覧は experiments/format-terms/log.md。
文献のうち DOI のない 136 件は機械の照合をしていない (experiments/references/log.md)。

## 前の状態: 1.48.0 と rstats-ui 0.4.0 を公開 (2026-12-22、セッション 93)

**1.48.0 を 2026-12-22 に公開** (公開のコミット main 90cf17995、CI run 51043904747 緑、タグ v1.48.0、Release run 51046228444、npm 承認済み
(staged 0c1cff33))。公開後の確認: npm の latest 1.48.0、jsDelivr の入口 19 と読まれる 406 ファイルすべて 200
(`python3 -I experiments/w148/release/cdn-check.py 1.48.0`、同時 8 本で約 10 秒。承認の後だけに流す)、Pages の API 英日 v1.48.0、公開中のデモ
(`node experiments/w147/release/live-demo.mjs`: v1.48.0 を読み退避なし、エラー 0、「R と比べる」532 例すべて pass)。作業の記録はタグ archive/w-1.48、
Issue #597 は閉じた。計画 briefs/w148/plan.ja.md、記録 experiments/w148-log.md。
公開後に見つけて直した: docs/ja/api-reference.md の CDN が 1.45.1 のままだった (1.46.0 から上げ忘れ。次の公開から
`git grep -nE 'rstats@[0-9]+\.[0-9]+\.[0-9]+' -- README.md README.ja.md docs demo` で漏れを見る)。
エージェントは Sonnet 5.5 で 1 体ずつ、雛形 experiments/w148/request-agent-template.ja.md。外部委託 (haiku・ChatGPT) はしない。

**rstats-ui 0.4.0 を 2026-12-22 に公開** (`~/repos/EMUYN/rstats-ui` main d82a9fc、タグ v0.4.0、CI・Pages 緑、npm 承認済み (staged 73406d39)): メタデータは
v1.48.0 から (939 関数、overload 1136)、新しい文 (日本語 60・ほかの 6 言語 213 ずつ) は Sonnet のエージェント 1 体が訳した (約 6 分・14 万 token)、peer ^1.48.0。
vitest 196・ブラウザ試験 4 本。公開後の確認: npm の latest 0.4.0、jsDelivr 193 ファイルすべて 200、公開中のサンプルは rStats.js 1.48.0 を読み、フォーム 14、エラー 0。
次に訳すとき: scripts/translate-locales.mjs は検査と訳の記憶を持つが、OpenRouter を使わずに訳を出し入れする選択肢がない。今回は `--dry-run` の所で未訳を JSON に
書き出し、エージェントの訳を同じ検査 (problem) に通して writeMemory する一時の写しを作り、使った後に消した。引数名そのままの label 7 語 (ncp・beta・mu・sigma・
meanlog・sdlog・Cvvc) は訳さない (test/metadata.test.ts の argumentNames)。

**次にやること:**
1. 次の版の範囲をユーザーと決める。候補: lmer・glmer の dataUsage の offset の理由 (レビューの F2)、na-normalize.mjs の書き込みの直し (experiments/w148/found.md)
2. 片づけはユーザーに聞いてから: worktree w148・w148a、手元の dev/1.48、rstats-ui の手元の release/0.4.0 (main と同じ) と一時フォルダの worktree

## 前の状態: 1.47.0 と rstats-ui 0.3.0 を公開 (2026-12-21、セッション 90)

**1.47.0 を 2026-12-21 に公開** (main d93b7ab32 = CI 緑の公開のコミット、タグ v1.47.0、npm 承認済み (staged 8384f2fe)。その上に
cd29a934b [skip ci]: docs/ja/api/other.json の重複キー (ReportEffectSize・ReportStyle、@category Output の前の残り) で Pages の日本語 API が
止まったので消した)。main の push はユーザーが `!` で、タグは私。公開後の確認: npm の latest 1.47.0、jsDelivr の入口 19 と読まれる 399 ファイル
すべて 200 (`python3 -I experiments/w147/release/cdn-check.py 1.47.0`)、Pages の API 英日 v1.47.0、公開中のデモ
(`node experiments/w147/release/live-demo.mjs`、playwright: v1.47.0 を読み退避なし、エラー 0、「R と比べる」522 例すべて pass、report-apa・translate-warning も pass)。
公開の前: W3 の 4 回目 (エージェント、D1549〜D1554、forecast 9.1.0 で R008・R044・D1442 一致)、独立レビュー (haiku 5.5、$0.2882、本物 6 件を
直した: experiments/review147-haiku-summary.md)、最後の警告の監査 (未訳 3 種類をカタログへ)、全体の試験 Node 24 13610・Node 22 13588、
Linux Node 24 (82 ファイル、glmConfint の許容を直した) と Node 22 (38 ファイル)。記録 experiments/w147-log.md の「セッション 90」。

**rstats-ui 0.3.0** (`~/repos/EMUYN/rstats-ui` main 131ec44、作業 release/0.3.0 は worktree `$CLAUDE_JOB_DIR/tmp/ui-wt`): メタデータは
rStats.js v1.47.0 から、新しい文 2113 件を haiku で訳した ($0.1194)、KNOWN_FAILURES の 9 関数を外した。typecheck・vitest 196・ブラウザ 81。
**rstats-ui 0.3.0 を 2026-12-21 に公開** (main 131ec44、タグ v0.3.0、npm 承認済み (staged dc3d7999))。CI・Pages 緑。公開後の確認: npm の latest
0.3.0 (peer ^1.47.0)、jsDelivr 193 ファイルすべて 200 (メタデータは v1.47.0 から)、公開中のサンプル (`node experiments/w147/release/live-ui-sample.mjs`:
rStats.js 1.47.0 を読み、フォーム 14、エラー 0)。

**次にやること (1.47.x、ユーザーと範囲を決める):**
1. 報告: D1548・D1549・D1554 を emmeans に (ユーザーの方針 2026-12-21: 報告する、下書きと裏取りはこれから)。W9 の送る 14 件はユーザーが送る
   (送ったら `report submit`)。
2. 1.47.x に回したもの (セッション 89 の決定): W1 の外部の読み手が要る差、W4 の細かい残り、W7、W8 (下の「残りの作業」)。加えて W3 の残り
   (mv-2 の行の座標・indicator・adjusted、plot-2 の 19 件、D1553 の実装)、forecast の fixture を 9.1.0 に (新しい差 約 40・古い KNOWN 13、
   D1242 の正規表現に "No model could be fitted.")、D1551 の警告 (lmer の REML で残差の df 1)、nsdiffs の ocsb で検定が失敗したときの R の警告
   (log 107 から出していない)、W5 の警告の欄 86・zTest の conditional 1。
3. 道具: api-ja-extract がファイルをまたぐ重複キーを見つけない (今回 Pages が止まった)。
4. 片づけは済み (2026-12-21、ユーザーの指示): rStats.js の chatgpt/w147-* (リモート 8・手元 4)・dev/w147-num と worktree w147num (scratch/ は
   job の一時フォルダへ)・dev/w-1.47 (archive/w-1.47 に残る、worktree w147 は detached で残した)・briefs/fit-state-fields、rstats-ui の
   chatgpt/ui-147・chatgpt/ui-030・release/0.3.0 と確認用の worktree。中身が archive になかった 2 つは archive に移した:
   archive/briefs-fit-state-fields (1.41.0 の指示書、main にない) と archive/chatgpt-w147-c1 (取り込みの後の 3 コミット: aggregate と naOmit の
   TSDoc の重複した @param を消す直し。main にはまだ重複が残っている → 1.47.x で取り込む)。
5. Studio への返事 (~/.claude/plans/w147/reply-to-studio.ja.md、欠測の研究と照合の 2 項目を足した) はユーザーが渡す。

## 前の状態: 1.47.0 を「当面の完成版」にする作業中 (2026-12-20、セッション 89)

**セッション 89 の決定 (ユーザー、2026-12-20): ChatGPT への依頼はやめ、OpenRouter の anthropic/claude-haiku-5.5 を積極的に (1 回 $1 以下は確認なし、
費用は毎回報告)。順は ① c2 の置き換え (済み) → ② W9 の表 → ③ W3 の残り 8 件と forecast 9.1.0 (R、Claude のエージェント 1 体) → ④ 公開 (W10、
独立レビューも haiku の glm-review.mjs)。W1 の外部の読み手が要る差・W4 の細かい残り・W7・W8 は次の版 1.47.x に回す。** 下の「セッション 88 の
終わり」の ChatGPT 向けの項目 (c2・外部の読み手) はこの決定で置き換わった。記録は experiments/w147-log.md の「セッション 89」。

**次のセッションはここから:**
1. ② W9 の表は**済み** (experiments/w147/w9/table.ja.md、ユーザーが承認): **送る 14 件** (R045・R046・R047・R050・R052・R054・R055・R059・R060・R061・
   R062・R070・R077・R078、文面は直して手元のファイルへの参照も外した)、送らない 5 件 (R048・R051・R053・R056・R058)。**送るのはユーザー**
   (送ったら `report submit`)。R045 は CRAN の R-devel r91121 を arm64 でビルドして確かめた (イメージ rstats-rdevel-src-arm64)。
2. **③ W3 の残り 8 件と forecast 9.1.0** (Claude のエージェント 1 体、依頼文 experiments/w147/request-agent-w3b.ja.md。先に
   `git -C .claude/worktrees/w147num merge --ff-only dev/w-1.47`)。12-20 はエージェントを使えない日だった。
3. ④ 公開 (W10)。CHANGELOG に c2 の分 (結果の欄の説明・日本語 API) を足すのを忘れない。

**セッション 88 の終わり (2026-12-18) の記録 (①・W9 の再現はセッション 89 で済み):**

**計画 briefs/w147/completion-plan.ja.md (W0〜W10)**、見直しの表 briefs/w147/completion-triage.ja.md (推奨どおりに決定)、記録
**experiments/w147-log.md** (時系列。決定もここ)。ユーザーの決定: 範囲は誤り・文書・訳 + 理由不明の差 (UNRESOLVED) + 照合の網羅の残り
(todo.json のオプションと値) + spec の未記入の欄 + rstats-ui、決定済みの項目はすべて見直す (表のとおり)、小さな機能 (W8) と R への報告の
仕上げ (W9) は入れ、大きな新分野 (nlme・boot・mgcv など) は入れない、**全部まとめて 1.47.0 と rstats-ui 0.3.0 を 1 回で公開**。

**作業ブランチ dev/w-1.47** (手元だけ、worktree `.claude/worktrees/w147`、先端は git log で)。取り込み済み: A・B・C (1.47.0 の本体)、W0 (警告の
カタログ: 監査で見つかった 227 種類)、W1 (誤り・数の違い: Claude と エージェント 2 回)、W2 (文書と訳、format の 6 言語の見直し、zh は半角)、
W3 の 3 回 (UNRESOLVED 約 60 件のうち約 42 件を解決か記録、差異 D1495〜D1535)、W5 の一部 (TSDoc の説明 2 分野)。

1. **W9 の再現の結果を見る:** 止めた時点で `node scripts/differences.mjs report repro R045 … R070` (19 件、R 4.6.2 と R-devel r91079) を後ろで流していた。
   結果は differences/reports.json の bugReport.reproduction と experiments/repro/ (dev/w-1.47 の作業ツリーに**未コミット**)。終わっていなければ同じ
   コマンドで流し直す。ChatGPT w9 の答え (experiments/w147/w9/precheck-answer.md: 送る 6・直して送る 6・送らない 7) と突き合わせて、送る・直して送る・
   送らないの表をユーザーに出す (R045 は「R-devel で NaN に変わった」という答えの主張を確かめる)。D1548 (emmeans の emtrends) も報告の候補。
2. **ChatGPT c2** (結果の欄の TSDoc 39 種類と日本語の API の訳、ブランチ chatgpt/w147-c2、依頼文 experiments/w147/request-c2.ja.md) をユーザーが送ったか確かめ、
   SHA が来たら `zsh experiments/w147/tools/check-branch.sh chatgpt/w147-c2 experiments/w147/c2` で検査。
3. **エージェント (W3 の残り 8 件と forecast 9.1.0) を起動し直す:** 依頼文 experiments/w147/request-agent-w3b.ja.md (起動してすぐ止めた。w147num に途中の
   未追跡のファイルあり)。先に `git -C .claude/worktrees/w147num merge --ff-only dev/w-1.47`。
セッション 88 で済んだこと: W5 の llm-fill (haiku $0.1346) と警告の when (haiku $0.0296)、W4 (todo の網羅 0、エージェント 2 回、simple each と emtrends の
順序のモードまで、全体の試験 13602 通過)、W6 (ChatGPT ui-030 完了)、往復の試験が見つけた抽出の誤り 2 種 (条件つき・式の既定値) の直し、D0616・D1547
(#551 閉)・forecast 9.1.0 の記録、W9 の外部の読み手の答え。
**ChatGPT の決まり (ユーザー、2026-12-18): 1 会話ずつ。依頼文の最初に「前の会話の記憶を使わない」と書く。** 渡す文には宛先とブランチを書く。

**残りの作業 (W ごと):**
- W1: 「R の規則が分からない差」(D1046・D0909 supsmu の cv・lmer の df2・mcr の TS の同順位・free1way の D0942) は外部の読み手への依頼が要る。
  wilcox の同順位の区間 (R018: R-devel r91087。oracle/Dockerfile.rdevel で R-devel を作って照合するか、NEWS の記述から)。D0135 (omega の Heywood)、
  tobit の numericState・arima0 の scaledFit (未判断)、rocTest の 2 曲線の dataUsage の読みやすさ、Node 24.19 の issue179・513。残したもの:
  D1110 (設計の変更)、Bessel の振動域の遅さ、wilcox の m = n ≥ 510、glmConfint の cauchit・逆ガウスの本当の根。
- W2 (私の分): 上流の追随: forecast 9.1.0 (CRAN 2026-12-10) で R008・R044 (D0801) と D1442 を照合し直す (R、次のエージェント。R-devel の R043・
  R069・D0078・D0101 と emmeans の R003 は未公開)、todo.json の $comment。
- W3: 未着手 6 件 (mv-2・plot-2・reg-1・reg-2・reg-3・reg-6) と未解明 2 件 (reg-4、plot-3 の offset #264)。experiments/w147/w3/log.md の続きで。
- W4: 済み (todo の functions・options・values 0、gaps 分野)。残り: 交互作用の対比での exclude/include、リストの simple と combine、UNRESOLVED-W4-1〜7、
  見直しの表の「網羅の配列に 1e±150 と多数の水準」。D1548 (emmeans の emtrends、報告の候補)。
- W5: 道具の分・説明の TSDoc・llm-fill の判断の欄・警告の when (fill-warning-when.mjs → warning-when.json、401 ID) は済み。残り: 結果の欄の
  説明 112 (src の TSDoc、ChatGPT か haiku)・警告の欄 86 (証拠が決めきれない関数)・zTest の y.sigmaY の conditional 1・カタログにない警告の when 2。
- W5 の結果の欄の説明 112 (= 約 37 種類: EmmGrid の 15 欄 ×6 関数・lda の内部の欄 11 など) と api-ja (未訳 1・stale 5) は、次の ChatGPT (TSDoc の c2) に。
- W6 (rstats-ui): ChatGPT ui-030 で完了 (rstats-ui のブランチ chatgpt/ui-030、check-6 = 2c503b0 で全部通過、ui-147 を含む)。0.3.0 の公開のときに Claude が
  ui-030 を取り込み、版・依存 (^1.47.0)・メタデータ (1.47.0 から、説明のない 149 欄が埋まる) を作り直し、test/roundtrip.test.ts の KNOWN_FAILURES から
  1.46.0 のメタデータの誤りの 9 関数を外す。
- W7: special1b1 の深い点検、極端な尺度で黙って NaN の本物の残り 2 件、glm.nb の遅い交互の当てはめ、デモの読み込みのタイムアウト (一つ前の版へ)、
  report の層の照合 (RB2)、RC4-1 (R の 17 桁の係数で厳しい照合)、D1418 (svyglm の負の二項)、D1493、「対応しない」35 件のうち入れる約 28 件 (表)。
- W8: 決定で外した小さな機能 約 20 件 (表と計画。照合のイメージ rstats-oracle-amd64:4.6.2-w147 に statmod・sp・clubSandwich・logcondens を足した)。
- W9: 下書き 48 件のうち 28 件は確認済み (#579 など)、20 件 (19 + 送信済み R057) は ChatGPT w9 の答えまで (上の (2) で R で確かめる)。報告のない
  R の誤り 54 件と D1548 (emmeans) は、その後。送るのはユーザー。
- W10: CHANGELOG (各エージェントの changelog-lines.md: experiments/w147/{w1num,w1num2,w3,w5}/ をまとめる)、最後の監査 (`npm run warning:audit`、
  新しい警告: thetaf の "n missing value(s) deleted" など)、全体の試験 Node 24・22、Linux、独立レビュー、版上げ、公開 (rStats.js 1.47.0 と
  rstats-ui 0.3.0)、Studio への返事 (~/.claude/plans/w147/reply-to-studio.ja.md を最終の内容に)、ブランチの片づけ (chatgpt/w147-*・dev/w147-num・
  worktree w147num、briefs/fit-state-fields はユーザーに聞く)。

**token の節約 (ユーザー、2026-12-18、12-20 に更新): ChatGPT は使わない。OpenRouter の claude-haiku-5.5 を積極的に (1 回 $1 以下は確認なし)、Claude のエージェントは R を流す・試験を回すなど Claude にしかできない所に絞る。** 注: scripts/translate-api-ja.mjs の --budget は job の台帳 ($CLAUDE_JOB_DIR/tmp/translate-api-ja/ledger.jsonl) の合計に効く。

**道具と決まり:** 検査 `experiments/w147/tools/check-branch.sh` (rStats.js) と `check-ui-branch.sh` (rstats-ui)。エージェントは 1 体ずつ、worktree
w147num で (始める前に `git -C .claude/worktrees/w147num merge --ff-only dev/w-1.47`)、終わったら dev/w-1.47 に merge。エージェントへの依頼は
前回の依頼 (experiments/w147-log.md と各ログの冒頭) と同じ規則で。警告の台帳の行番号は目安 (前後 200 行)。

## 前の状態 (2026-12-17、セッション 86 の終わり: 1.46.0・rstats-ui 0.2.0 公開済み)

**1.46.0 を 2026-12-17 に公開** (main 6c927d8b、タグ v1.46.0、npm 承認済み (staged 9fad5e0c))。main の push はユーザーが `!` で、タグは私。
CI 緑 (Node 24・22・browser)。公開後の確認: npm の latest 1.46.0、jsDelivr の入口 18 + 読まれるファイル 442、ブラウザ向けの入口 19 と
chunk 79 すべて 200、Pages の API 英日 1.46.0、公開中のデモ (playwright: 1.46.0 を読み、退避なし、エラー 0)。作業ブランチは
archive/levels-1.46 に push。中身は CHANGELOG 1.46.0 (levels・dataUsage・rStats-CS の役割と尺度と preflight の規則・format の改善)。

**rstats-ui 0.2.0 を 2026-12-17 に公開** (`~/repos/EMUYN/rstats-ui` main 1305fcb、タグ v0.2.0、npm 承認済み (staged cecae798))。
main の push はユーザー、タグは私。CI・Pages 緑。公開後の確認: npm の latest 0.2.0、jsDelivr (承認の前に取りに行った 404 が残ったので
purge した: 公開の確認は承認の後に)、メタデータは rStats.js v1.46.0 から、公開中のサンプルで survfit の事象の部品が出てエラー 0。
公開の前に見つけて直した: build-metadata.mjs が新しい欄 (役割と尺度・columnRoles・preflight の規則・levels の一覧) を捨てていた。
公開用のブランチは archive/ui-0.2.0 に push (手元 release/0.2.0、worktree `$CLAUDE_JOB_DIR/tmp/ui-wt`)。

**残したこと:**
1. Studio への返事 (~/.claude/plans/levels-146/reply-to-studio-format.ja.md) はユーザーが渡す。
2. 一時ブランチ: rStats.js の chatgpt/levels-146-*、rstats-ui の chatgpt/ui-146*、手元の dev/levels-1.46・rstats-ui の release/0.2.0 は、
   2026-12-18 の時点ですでにない (archive/levels-1.46・archive/ui-0.2.0 は残っている)。
3. rstats-ui の zh-Hans・fr の levels の説明文は 0.2.1 (2026-12-17、main 63e613f) で訳した (translate-locales.mjs --mask-code)。
4. 範囲外の小さな所見 (levels146-log.md の 3 体目の節の 5 件) は未決。1.46.0 の後の候補は ROADMAP と計画
   (~/.claude/plans/expressive-splashing-quilt.md の「残りの提案」: 警告の多言語化・R のコードの生成・解析の保存・Web Worker・論文の書式・
   前処理・検定の案内)。

**R との乱数照合 (rstats-fuzz)**: 公開 repo numero-uno-jpn/rstats-fuzz の GitHub Actions は使ってよい (ユーザーの決定、2026-12-24)。R の答えだけを作り (`answers_only`、65,000 件で約 5 分)、手元で直し中の版と比べる。未公開の版の束は置かない。定期実行は確認してから。使い方はその repo の README.md。

**ChatGPT との作業の決まり** (ユーザーの決定、記憶 feedback-chatgpt-report-into-branch): 一時ブランチ chatgpt/** (Actions は動かない)
を作業ツリーに触れず一時的なインデックスで作って push (experiments/levels146/chatgpt-tools/mkbranch.sh)、指示書 briefs/levels/chatgpt-*.ja.md、
依頼文は experiments/levels146-chatgpt-request-*.ja.md に残す。報告もブランチのファイルに書かせ、チャットには SHA だけ。
一時ブランチ: chatgpt/levels-146-design (済み)・-review (済み)・-review2 (済み)・-spec (作業中)。消すのはユーザーに聞いてから。

**次にやること:**
1. ChatGPT が区切り C を終える → 検査 (check-6 以降) → chatgpt/levels-146-spec を dev/levels-1.46 に取り込む (apply-overlays を
   流して契約をコミット)。Choices Q1〜Q3 (Q3 = 評価器の述語の追加) はユーザーの確認待ちになる。
2. **(b2) format の改善** を ChatGPT に (指示書はこれから。R の print の手本は experiments/levels146/10-format-b2/print-reference.{R,txt}): rStats Studio の依頼 6 件 + {rows, cols, values} の表の 6 関数。決定:
   比の指標は meta の既定どおり既定で指数変換し format の選択肢で止める、glmSummary は項の名前の欄を足し共分散は既定で出さない、
   meta の関数に studlab を足し metainf・metacum・trimfill まで引き継ぐ。Studio への返事の文案 ~/.claude/plans/levels-146/
   reply-to-studio-format.ja.md (ユーザーが渡す)。
3. rstats-ui の側 (preflight・列の尺度の推定 R9・役割と尺度での絞り込み・③ level-pair-picker / level-order-picker・入力エラー、
   仕様の Choice L3 = roc・rocTest の型も) を ChatGPT に。
4. 公開 (rstats-ui 0.2.0 と一緒): Node 22・Linux の試験、公開の手順 (下)。
5. 規模の大きな項目は実行の前に必要性をユーザーに確かめる。範囲外の小さな所見 (levels146-log.md の 3 体目の節の 5 件) は未決。

## 前の状態 (2026-12-16、セッション 84 の終わり: 1.45.1 公開済み、rstats-ui 0.1.1 公開済み)

**1.45.1 を 2026-12-16 に公開** (main 84e3c89d、タグ v1.45.1、npm 承認済み (staged f709e990))。main とタグの push はユーザーの
指示で (main は `!`、タグは私)。CI 緑 (Node 24・22・browser、Pages)。公開後の確認: npm の latest 1.45.1、jsDelivr の入口 19 と
chunk、計 98 ファイルすべて 200、Pages の API 英日 1.45.1、公開中のデモ (playwright: v1.45.1、退避なし、エラー 0)。
- 中身: 生存時間の配列版が Surv() と同じ 0/1・1/2・論理値 (R の規則: 最大値がちょうど 2 なら 1/2)、黙って誤る 7 件 (EV1〜EV7)、
  多値の順序の誤り 6 件 (OR1 lda の groupLevels、OR2・OR3 naiveBayes・glmnet の数のクラス、OR4 contrast の ref、OR5 lda の数の
  クラス、OR6 loglm の数の列)、anova 系の表の欠けたセルを空欄に (PF1)、差異 D1481〜D1487。監査 briefs/levels/audit.md・
  order-audit.md、記録 experiments/levels-log.md と experiments/levels/。
- 独立コードレビュー (Sonnet のエージェント、experiments/levels1451-review.md): 確認 1 件 (OR5)、同じ誤りを loglm にも (OR6)、
  R で確かめて直した (experiments/levels/09-lda-loglm-numeric)。全体 Node 24 13082 通過、Node 22 は既知の precleanroomBits 4 件
  だけ、Linux (Node 24・22) は関係する 5 ファイル。
- docs/plotting.md (英日) の CDN は 1.44.7・1.45.0 で上げ忘れていた (1.44.6 のまま)。今回 1.45.1 に。公開の手順には書いてある。

**再開したら最初に:**
1. 作業ブランチ dev/levels-1.45.1 (worktree `.claude/worktrees/levels1451`) を archive/levels-1.45.1 に push し、手元の
   ブランチと worktree を消すか (消す前にユーザーに確認)。rStats Studio への返事はユーザーが渡す
   (~/.claude/plans/levels-146/reply-to-studio.ja.md)。
2. **1.46.0** (計画 ~/.claude/plans/expressive-splashing-quilt.md の末尾、設計書 ~/.claude/plans/levels-146/ を
   briefs/levels/ へ移してから): 段階 (a) levels (2 値・多値) と UI の部品 → (b) dataUsage → (c) 入力の役割と尺度 → (d) preflight
   (rstats-ui)。設計書の 6 点はすべて推奨どおりに決定済み。1.46.0 の後の候補 (警告の多言語化・R のコードの生成・解析の保存・
   Web Worker・論文の書式・前処理・検定の案内) もユーザーが「ぜひ実現したい」。

残した小さなこと (1.45.1 の範囲外、エージェントの報告): manovaSummary・ca・kmeans・cmdscale・isoMDS・sammon の {rows, cols, values} の
表を /format が表に並べない。glmnet の multinomial の切片が R と定数ずれ (R は和 0、こちらは −0.33)・係数が約 1e-3 違う (確率は同じ、
未調査)。手引き 12 章 13 節 (英日) が別名の係数の行を NaN と書いている (1.44.2 から NA)。

**rstats-ui** (`~/repos/EMUYN/rstats-ui`、GitHub numero-uno-jpn/rstats-ui、npm @numero-uno-jpn/rstats-ui): 0.1.0 (12-16 手で公開)、
0.1.1 (タグ + release.yml + trusted publishing、npm 承認済み)、その後サンプルの日本語の直し 48e2992 (Pages のみ)。0.2.0 は 1.46.0 と一緒。

## 前の状態 (2026-12-16、セッション 83: 1.45.0 公開済み、B = rstats-ui 0.1.0 は公開の準備まで)

**1.45.0 を 2026-12-16 に公開** (main 6bdc1857、タグ v1.45.0、npm 承認済み (staged 4fc0e032))。main とタグの push はユーザーが
`!` で。CI 緑 (Node 22・24・browser)。公開後の確認: npm の latest 1.45.0、jsDelivr の入口 18 (ESM) と browser + chunk 98 すべて 200、
Pages の API 英日 1.45.0、公開中のデモ (playwright: 1.45.0、退避なし、エラー 0)。

**再開したら最初に: B (rstats-ui 0.1.0) の公開** (2026-12-16 の夜にユーザーの離席中、推奨で自律に進めた。手元のコミットまで)。
- rstats-ui: `~/repos/EMUYN/rstats-ui` (main、手元だけ、記録 experiments/log.md)。923 関数のメタデータ (約 3MB、17 分野)、8 言語
  (en・ja・zh-Hans・ko・es・de・fr・pt-BR、haiku-5.5 で $1.67)、往復の試験 815 関数、独立レビュー (Sonnet) の 14 件を修正、
  試験 139・ブラウザ 45。公開の順: GitHub の repo の作成と push (ユーザー) → Pages の設定 → `npm publish --access public`
  (0.1.0 は手で) → npm の trusted publishing の設定 (0.1.1 から release.yml)。
- rStats.js: dev/ui-meta (worktree `.claude/worktrees/uimeta`) に抽出の直し (overload の対応・入れ物の表示名・既定値の読み違い・
  欠測とパラメータの表記)、export-base-calls.mjs、README の rstats-ui の行。main に載せるのは rstats-ui の公開の後 (README の
  リンクのため)。npm の版は上げない (scripts と仕様だけ)。
- 元のブランチ docs/rstats-common-spec-plan: UI を移し終えたので archive のタグにして消す (ユーザーの了承済み、push と削除は
  ユーザー)。dev/cs-1.45 は archive/cs-1.45 に push 済み・削除済み。
計画 ~/.claude/plans/expressive-splashing-quilt.md、作業ブランチ dev/cs-1.45 (手元だけ、worktree `.claude/worktrees/cs145`)、
記録 **experiments/cs145-log.md** (A1〜A4・候補の仕分け・独立レビュー・訳) と experiments/cs145-lib-log.md (R の実験)。
- 元は外部のエージェントのブランチ docs/rstats-common-spec-plan (1543 コミット)。ユーザーの決定: 全関数の中身まで・使い手は
  外部の開発者・共通仕様も全関数に・**仕様と抽出は rStats.js、UI の実行部分は別の repo・別のパッケージ (B: rstats-ui、名前と
  作成は作る前に確認)**。機能追加の段階をこの件に限って再開。中身は claude-haiku-5.5 (試走で 3 つを比べてユーザーが選んだ)、
  全件 $1.30、訳 $0.074。独立レビューは Sonnet のエージェント (ユーザーの決定)、確認 2 件を修正。
- 1.45.0 の中身: spec/rstats-cs (923 関数、repo だけ)、修正 19 件 (SI1・LB1〜LB18)、差異 D1475〜D1480。試験: 全体 Node 24 通過、
  Node 22 は既知の precleanroomBits 4 件だけ、Linux (Node 24・22) は関係する 4 ファイル通過。
- **次 (公開の後): B = UI のパッケージ。** repo の名前・場所・npm の名前をユーザーに確かめてから。UI のメタデータの残り
  (入れ物の欄の表示名 約 700・overload の対応の取れない欄 約 500) は B で。用語集への新しい訳語 94 件 (experiments/
  cs145-translate-ja-report.json) は未決。範囲外で残したもの: experiments/cs145-lib-log.md の末尾 (survivalROC の負の lambda など)。
- 元のブランチ docs/rstats-common-spec-plan を archive のタグにして消すかは未定 (ユーザーに聞く)。

**1.44.7 を 2026-12-15 に公開** (main 43f1e484、タグ v1.44.7、npm 承認済み (staged 0746d604)): Obuchowski の分散を式 4 に (R005)。
タグの push はユーザーが `!` で。公開後の確認: npm の latest 1.44.7、jsDelivr の入口 18 (ESM) と browser の 19 + chunk 78 すべて 200、
Pages の API 英日 1.44.7、公開中のデモ (playwright: 1.44.7、退避なし、エラー 0)。手元の dev/roc-1.44.7 (中身は main と同じ) は
消すかユーザーに聞く。npm の承認は `npm stage approve <id>` (id は release.yml のログの "staged with id"、対話の端末で)。

**報告の見直しは送付済みの分を終えた** (ユーザーと 1 件ずつ、下の「報告の見直し」)。ユーザーが見たかったのは送付済みだけで、
未送付の下書き (R077・R078・MASS の R071〜R076 ほか) の方針はまだ決めていない (R077 は説明しただけ)。


- **機能追加の段階は 1.44.0 で終了** (ユーザーの決定 2026-12-12)。今は「バグを探してつぶし、信頼性を客観的に示す」段階。
  計画は ~/.claude/plans/fancy-fluttering-nova.md、記録はすべて **experiments/debug144-log.md** (決定・所見・修正の経緯を時系列で。
  まずここの末尾を読む)。
- **1.44.1** (デバッグの最初の版、新しい関数なし): 独立レビュー 4 分野 (M・I・E・S) と公開前の差分のレビュー (D1〜D4)、契約の監査
  (null = 欠損、分布の母数の null、空の入力の F4)、NIST (F1) の修正。CHANGELOG の 1.44.1、信頼性のページ docs/reliability.md
  (英日、数は `node scripts/reliability.mjs`)、公開後の誤りの台帳 reliability/bugs.json (59 件)。
  **公開の記録 (2026-12-12)**: main 3c0bac40 (公開のコミット) + 5fd14238 (デモの試験の R のコードの行の上限 90 → 100: CI の
  Linux で 2 回落ちた。デモは 80 で一度並べ、枠の幅 (40〜100) で並べ直すので、試験がどちらを読むかで変わった)、タグ v1.44.1、
  npm 承認済み (staged 2f7db60d)。確認: npm の latest、jsDelivr の dist 95 ファイル (入口 19・chunk 76) すべて 200、Pages の
  API 英日 1.44.1、公開中のデモ (playwright: v1.44.1 を jsDelivr から、一つ前の版への退避なし、エラー 0)。main への push と
  タグの push は auto mode の判定で止められるので、ユーザーが `! git -C ... push ...` で流した。
- 道具 (すべてコミット済み): 全体の試験の行の網羅率 `node scripts/fuzz-branches.mjs --all` (briefs/debug/coverage.json、98.1%)、
  R を使わない契約の試験 `node scripts/contract-run.mjs <dir>` と `scripts/contract-summary.mjs` (test/helpers/contract.ts:
  入力の書き換え・決定性・NA の行・重み 0・短い列・空・null と NaN・エンジンのエラー・遅さ)、NIST StRD 58 データの照合
  (test/nist.test.ts、下限 test/fixtures/nist/floors.json、R 側 scripts/nist-r.mjs)、独立レビューの依頼文の雛形
  briefs/debug/review-prompt.md、公開後のバグの台帳 reliability/bugs.json と信頼性のページの数の生成 scripts/reliability.mjs。
- 手元に残っているもの (消すかはユーザーに聞く):
  dev/ssize-1.44 (worktree `.claude/worktrees/ssize144`)、dev/na-1.43 (worktree `.claude/worktrees/agent-aaacebacd74322d35`)、
  dev/mass-reports、dev/na-guide14 (worktree `.claude/worktrees/guide14`)。1.44.1 の作業ブランチは archive/debug-1.44.1 に push し、手元の dev/debug-1.44.x は消した (ユーザーの了承 2026-12-12)。
- 試験 (1.44.1 の公開前): Node 24・Node 22 の全体の試験は通過 (Node 22 は既知の precleanroomBits の 4 件だけ)。Linux x86_64 は
  今回の退行の試験・生存時間・arima の 8 ファイル。
- 注意: `node scripts/fuzz-coverage.mjs --write-factors` は人の書いた $comment を消し、関係のないファイルも書き換える (使ったら
  git で戻す)。src の条件式を足すと網羅の「群」が変わり fuzzCoverage.test.ts が落ちることがある (factors/<分野>.json の
  groupsEdited で据え置く。F4 のスプラインの例)。

## 次にやること

**1.44.4 (2026-12-14、セッション 80)**: 1.44.3 の候補 3 つ (保留の件・GLM が失敗した部分・null を落とす 77 組) をすべて片付けた。
作業ブランチ dev/review-1.44.4 (手元だけ)、記録 **experiments/review1444-log.md** (まずここ)、計画 ~/.claude/plans/quiet-weaving-meadow.md。
- 保留 9 件を設計した R の probe で決着 (experiments/hold1444): 直した 5 件 (constrOptim・caSummary D1471・nlminb・
  naiveBayesPredict・tukeySmooth の n = 3 はユーザーの決定で Tukey の規則 D1219)、R と同じ 3 件、記録済み 1 件 (pbeta D0359)。
- null の 77 組: 72 組は試験の写し方が null を落としていた (ライブラリは checkOptions でエラー)。調べる途中で**位置の引数の null が
  checkOptions を通らない**と分かり、optionalArgs・seq・predictAr・predictArima・solve を直した (scripts/positional-null-sweep.mjs)。
  契約の監査の option-null は null を許す選択肢だけに絞り、確かめた組は test/helpers/contract.ts の NULL_DECIDED に (所見 0)。
- GLM: special1 と timeseries2 を小さく分けた (briefs/debug/glm-parts.json)。本物 2 件 (supsmu の重みつきの尺度、cpgram の点の数は
  ユーザーの決定で正しい規則 D1472、手引き 10 章も)。**special1b1 (gamma・不完全ガンマ) の深い型は 6 回とも出力の上限で失敗し
  未実施**。差分のレビューは本物 0。
- 台帳 HL1〜HL5・PN1・GD1・GD2。範囲の外で残したもの: predict.naiveBayes の eps・threshold が NaN のとき黙って比べない。
- **1.44.4 を 2026-12-14 に公開**: main f6ef66db (作業ブランチの 3a283d96 を 1 コミットに)、CI 緑 (Node 24・22・browser)、タグ v1.44.4、
  npm 承認済み (staged 73b5ea5f)。main とタグの push はユーザーが `!` で。公開後の確認: npm の latest 1.44.4、jsDelivr の入口 19・
  chunk 78 すべて 200、Pages の API 英日 1.44.4、公開中のデモ (playwright: v1.44.4、退避なし、エラー 0)。

**1.44.5 (2026-12-14〜15、セッション 80)**: NaN を与えた選択肢も null と同じく R の NA としてエラー (checkOptions、生成の
NAN_OPTIONS と briefs/debug/nan-handled.json)。契約の監査の性質 option-nan で 65 組 (黙って既定値) と 3 組 (中で失敗) を見つけて
直した。記録 **experiments/nan1445-log.md**、D1473、手引き 14 章、台帳 NA1。
- **1.44.5 を 2026-12-15 に公開**: main 02ee630b、CI 緑 (Node 24・22・browser)、タグ v1.44.5、npm 承認済み (staged 75e4d043)。main と
  タグの push はユーザーが `!` で。公開後の確認: npm の latest 1.44.5、jsDelivr 97 ファイル 200、Pages の API 英日 1.44.5、公開中の
  デモ (v1.44.5、退避なし、エラー 0)。
- special1b1 の深い型は未実施のままでよい (ユーザーの判断 2026-12-14)。
- R への報告 R077 (smooth の 3 つの値の kind "3") と R078 (cpgram の点の数) は、外部の読み手 (ChatGPT) の裏取りの後に文面と
  R 4.6.2 の再現まで (differences/reports/R077.md・R078.md)。**送るのはユーザー** (下の「ユーザーがすること」)。

**1.44.6 (2026-12-15、セッション 81)**: 位置の引数の NaN の点検 (ユーザーの決定)。計画 ~/.claude/plans/purring-churning-pebble.md
(範囲を数の位置の引数すべてに広げることもユーザーの承認)、作業ブランチ dev/posnan-1.44.6 (手元だけ)、記録
**experiments/posnan1446-log.md**、道具と出力 experiments/posnan1446/。
- HANDOFF の範囲 (省略できる位置の引数 12 個) は所見 0。`scripts/positional-null-sweep.mjs --numeric` で数を含む位置の引数 472 個を
  洗い出し、データと分布の母数を除く 122 関数・293 呼び出しに NaN (1 呼び出しずつ worker で時間制限)。
- 修正: ma の order (NaN・1 未満・端数)、powerFree1wayTest の n (NaN・正の整数でない、R は 10.5 を受ける → D1474)、kpssStatistic の
  lag (NaN・負・端数で lag 0 の値)、kmeans の centers (内部の関数の文)。共通の checkArgNotNaN (src/internal/optionalArgs.ts)。
  shewhartRules の center の NaN は qcc と同じ (連なし) で据え置き。台帳 PA1〜PA3、手引き 14 章。
- 差分のレビュー (GLM): 本物 2 (kpss の負の lag、free1way の n = 10.5) を修正。glm-review.mjs は報告を review1443-glm-diff1-diff.* に
  書くので、使った後は 1.44.3 の報告を git で戻して名前を変える (experiments/review1446-glm-diff1-diff.md)。
- 残したもの (記録のみ): kmeans の centers = 2.5 は 2 個 (R も切り捨てと思われるが未確認)。
- **1.44.6 を 2026-12-15 に公開**: main 0f90afbf、CI 緑 (Node 24・22・browser)、タグ v1.44.6、npm 承認済み (staged 0363a46f)。main と
  タグの push はユーザーが `!` で (私の push は auto mode が止める)。公開後の確認: npm の latest 1.44.6、jsDelivr 97 ファイル 200、
  Pages の API 英日 1.44.6、公開中のデモ (v1.44.6、退避なし、エラー 0)。
- 注意: 同じ repo の別の枝 docs/rstats-common-spec-plan で「rStats-CS UI metadata generation」の失敗が続いていた (別の作業、触っていない)。
  `gh run list` は `--workflow CI --branch main` で絞る。

**サンプルデータの取り込み (2026-12-15、セッション 82)**: ユーザーが別の作業で用意した枝 origin/docs/dataset-catalog-initial
(1.44.3 の上の 89 コミット) を点検し、手元のブランチ dev/datasets に 1 コミットで取り込んだ。datasets/ (実データ 7・合成 5、
約 8.9 MB、npm の files には入らない)、docs/datasets.md・docs/ja/datasets.md・docs/ja/dataset-catalog-research.md、scripts の
Python 3 本、test/synthetic-air-quality.test.ts、README 英日の末尾の節。
- 確かめたこと: 実データ 6 本は UCI の元ファイルと SHA-256 一致・内容同一、ペンギンは上流の固定コミットと同一、合成 5 本は
  再生成でバイト単位まで同一・検証スクリプト通過、readCsv で 12 本とも警告なし、main と衝突なし。
- 直したこと: 文書の文字の \n・重複行・合成の数 (4・11)・Metro の列数 15 と -200・9,358 (除外した Air Quality の値の残り)、
  試験の console.log。注意点を足した: Metro の重複した時刻・temp 0 K・rain_1h 9831.3、Bank の `NaN` (元の unknown) と
  day_of_week (月の中の日)、Iris の UCI 版と R の iris の違い (35・38 行の 3 値、R 4.6.2 で確認)。
- ユーザーの決定: 枝の workflow (curate-uci-datasets.yml、その枝への push だけで動き自動コミット) は main に入れない。
  datasets/ は Pages に含める (_config.yml の exclude に足さない)。
- README の枝の版は 1.44.3 の時点なので丸ごと持ってこない (追加の節だけを当てた)。元の枝と dev/datasets は消した
  (ユーザーの指示)。日本語の文書のコロンと括弧は半角にそろえた (5f5bc45f)。
- **デモのサンプルデータのタブ** (計画 ~/.claude/plans/glowing-kindling-squirrel.md、記録 experiments/datasets-demo-log.md):
  demo/datasets.js (一覧・中身・例) と demo/datasetSource.js (読み込みの行と選択肢)。例 28 本は examples.json の `data`
  (catalog の id) で変数 `d` を受け、R 4.6.2 と一致 (oracle は datasets/ を /datasets に読み取り専用で mount)。ページを開いた
  だけでは CSV を落とさない (タブか比較タブが求めたときだけ)。src は変えていないので npm の公開なし。試験: demo の vitest 528、
  test:browser (run 16・demo 1613) 通過。
- numerical-stress の `near_constant` は 256 行すべて 1e+12 だった (生成の `.12g` で揺らぎが消え、そもそも 1e-4 は 1e12 での
  double の間隔 1.2e-4 より小さい)。ユーザーの指示で生成を直し作り直した: 1e12 + 0, 0.5, …, 3 (double で正確、repr で書く)。
  他の列とほかの合成データは不変。rStats.js の variance は有理数での正確な値 1.0018229166666666 と一致。metadata の
  tiny_scale・huge_scale の範囲の説明も実際の値 (1e-150〜2.56e-148、1e150〜2.56e152) に直した。
- **デモの「標本サイズと検出力」タブ** (`power`、計画 ~/.claude/plans/glowing-kindling-squirrel.md、記録 experiments/power-tab-log.md):
  手引き 15 章 7 節の対応表の 15 項目の入力欄 (demo/powerForms.js、areaForms.js の仕組みに title・when・optionI18n を足した)、
  例 14 本を power タブへ (検定・生存時間から)、検出力の関数を呼ぶ他のタブの例も出す (examples.js の ctx.crossTab)。入力欄の
  R のコードは R で照合 (scripts/demo-power-forms.mjs → oracle/demopower.R → test/fixtures/demo-power-forms.json、
  test/demoPowerForms.test.ts、53 件、緩めた許容は D1077・D0663・D1453 の 3 か所)。src 不変で npm なし。試験: demo の vitest、
  test:browser (run 16・demo 1796) 通過。
- **報告の台帳** (2026-12-15、ユーザーが 12-09 に転送したメールと Bugzilla・GitHub): R043 fisher.test・R069 periodicSpline
  (R-devel 12-07)・R018 wilcox.test (R-devel r91087、12-14)・R003 emmeans (開発版) が fixed。R012 は 11-20 に送付済みだった。
  survival #353 を R079 として登録 (D0274)。R021 は Bolker の質問にユーザーが 12-07 に回答済み、R003 は Lenth の質問に
  ユーザーが 12-15 に回答 (文案 experiments/report-replies-2026-12-15.md)。送って未解決は 13 件。
  **R018 の申し送り**: 修正後の R は水準を元のデータの順位の分布で測る。rStats.js の規則 (D0079) は c(1, 2, 2, 4) と
  c(2, 3, 5, 5) では同じ 0.9714 だが、c(1, 2, 3) と c(3, 4, 5) の 0.92 では 0.95 (修正後の R は保守者の読みでは 1)、1 標本も
  直った。r91087 を含む R-devel か次の版で照合し、合わせるかをユーザーと決める。
- **報告の見直し (ユーザーと 1 件ずつ、2026-12-15)**: Bugzilla は Chrome で読む (curl・WebFetch は 418)。状態と書き手・日付だけを
  見る (R core のコメントの本文は読まない)。R001 を acknowledged から sent に戻した (UNCONFIRMED、R core の確認なし)。
  **1 月の初めにすること** (台帳の各 followUp): R001・R002・R011 は動きがなければ短い確認を 1 回、R057・R068 は R-devel の
  イメージを新しくして再現を確かめてから確認、R049 は閉じた 19300 へのコメントなので新しい報告として出し直す。R021 は待つ
  (WONTFIX もありうる)。**1 月中ごろ**: R006 urca は確認のメール → 返事がなければ R-Forge の tracker、R004 coxme は確認のメール。
  R012 MASS は次の版の NEWS を見る (催促しない)。R079 survival は Therneau が作り直しを予定 (ユーザーがお礼済み)。
- **1.44.7** (作業ブランチ dev/roc-1.44.7、記録 experiments/roc1447-log.md): R005 の確認で、pROC の Obuchowski の分散が項を外すのは
  論文の式 4 どおりの意図と分かった (pROC の issue #168 の説明書、ChatGPT が論文で確認: experiments/r005-obuchowski-paper.md)。
  1.28.0 の Choice 16 を取り下げ、varRoc と powerRocTest の Obuchowski の分散を式 4 に戻した (R と一致)。covRoc は不変。D0890 は項の
  部分だけ書き直し (補正した部分 AUC の尺度などは残る)、台帳 OB1。独立レビューは説明の 3 点 (部分 AUC では cov(r, r) より小さく
  なりうる) を直した。試験: 関係する 4 本、全体 (Node 24) 13029 通過、Linux (Node 24・22) 通過、test:browser 通過。

**次の版は未定**。「完成」の条件をユーザーが決める (1.44.6 の後、ユーザーの決定 2026-12-15)。1.44.2・1.44.3 の記録は
briefs/handoff/HANDOFF-1.44.2-1.44.3.md に移した。

## ユーザーがすること (待ち)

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
- 大きな作業は独立エージェント 1 体 (worktree)、小さな作業は自分で。token を抑える (読むのは必要な範囲だけ、数えるのは
  スクリプトで)。

### 道具
- この Mac の非対話シェルの node は 18。node・npx は `fnm exec --using=v24.19.0 -- <cmd>`。Node 22 の全体の試験は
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

### 公開の手順 (1.42.0・1.42.1 と同じ)
1. 版を上げる: `npm version X.Y.Z --no-git-tag-version`、demo/app.js の `VERSION` と `PREVIOUS` (一つ前の版)、README (英日) の
   Status と CDN、docs/api-reference.md・plotting.md (英日) の CDN、CHANGELOG の見出しの日付、ROADMAP の現状。
2. `npm run build` → `node scripts/size-tables.mjs` (大きさの表)。検査: api-ja-extract (stale 0)、differences check、
   `node scripts/demo-examples.mjs --check`、fuzz-coverage (未照合の関数 0)。全体の試験 (Node 24・22)、関係するファイルを Linux で。
3. 作業ブランチにコミット → main に 1 コミットとして載せる:
   `git commit-tree <ブランチ>^{tree} -p origin/main -F msg.txt` → `git push origin <sha>:refs/heads/main` (大きな fixture のとき
   1 回目が失敗することがある、もう一度)。CI (約 25 分) を待つ。
4. CI が緑なら軽量タグ `git tag vX.Y.Z <sha>` → push。release.yml が npm の公開待ちに入れる (ログの "staged with id")。
5. ユーザーが `npm stage approve <id>` (Mac の対話端末で。直後は E409 のことがあるので数分待つ)。
6. 公開後の確認: レジストリの latest (`curl -s https://registry.npmjs.org/@numero-uno-jpn/rstats`)、**jsDelivr は入口 19 ファイルと、
   それが参照する chunk をすべて `curl -m 15` で取る** (1.42.0 で chunk 4 個が応答なしで止まり、デモが「読み込んでいます…」の
   まま止まった。直し方は `https://purge.jsdelivr.net/npm/@numero-uno-jpn/rstats@X.Y.Z/dist/chunks/<名前>.js`)、Pages の API (英日)、
   公開中のデモ (playwright の Chromium で、版・エラー 0・新しい例の pass)。デモの読み込みにタイムアウトは入れない (ユーザーの
   決定 2026-12-11: 確認の手順で防ぐ)。
7. 作業ブランチの先端を **タグ** `archive/<名前>` にして push (`git push origin <sha>:refs/tags/archive/<名前>`。ブランチにはしない: 2026-12-22 に
   ユーザーの決定で archive のブランチ 29 本をタグに移した)、Issue を閉じる、HANDOFF に公開の記録、手元の作業ブランチ・worktree は聞いてから消す。
