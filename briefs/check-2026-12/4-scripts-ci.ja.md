# rStats.js スクリプト・CI・パッケージの点検 (読み取りのみ、2026-12-02)

対象: `rStats.js` (ブランチ dev/docs-check、HEAD 8d0fd158。他のセッションが src/ のコメントと docs を同時に編集中)。
追跡中のファイルは変えていない。走らせたもの: `npm run build` (dist/ は git 対象外)、`npm pack --dry-run`、`tsc --noEmit`、`npx vitest run` (作業ツリーと、`git archive HEAD` を /tmp に展開した複製の両方)、`node scripts/demo-examples.mjs --check`、`node scripts/r-index.mjs` (標準出力のみ)、`node scripts/differences.mjs check`、`node scripts/option-keys.mjs --dry-run`、`node scripts/r-experiment-check.mjs` (experiments/*.R を 1 本ずつ)。R・Docker・push・Actions・publish はしていない。R・GPL のソースは読んでいない。

重大度: 高 = 壊れている・すぐ害がある / 中 = 動くが誤り・保守や費用の実害 / 低 = 体裁・念のため。

---

## 1. package / exports

### P1 (低) 「区域」の一覧が 5 か所に手書きで、一致を確かめるテストがない
- 場所: `package.json` の exports、`scripts/bundle.mjs` の `AREAS`、`scripts/size.mjs` の `areas`、`src/api-reference.ts`、`llms.txt` (ほかに README・CONTRIBUTING の文)
- 内容: 今はすべて src/entries/ の 14 区域と一致している (exports の 15 の subpath はすべて dist に .js と .d.ts があり、パッケージ名での自己 import も全部通る)。ただ、smoothing の漏れ (size.mjs) と同じ種類の漏れを防ぐ仕組みがない。
- 提案: `src/entries/*.ts` の一覧と exports のキー・`AREAS` を比べるテストを 1 本足す。size.mjs は bundle.mjs の `AREAS` を使い回す (ただし bundle.mjs は import するとビルドが走るので、定数を小さな別モジュール、例えば `scripts/areas.mjs` に出す)。

### P2 (低) `scripts/bundle.mjs` 先頭コメントの区域一覧に emmeans がない
- 場所: `scripts/bundle.mjs` 3 行目 `dist/{distributions,...,causal,plot}.js`
- 内容: 33 行目の `AREAS` には emmeans があるが、説明のコメントにはない。
- 提案: コメントに emmeans を足す (または「`AREAS` の各区域」と書いて一覧を消す)。

### P3 (低) `license` が "MIT" だけ
- 場所: `package.json` の `"license": "MIT"`
- 内容: dist には BSD-3-Clause (xsf・SciPy・statsmodels・LAPACK) と BSL-1.0 (Boost.Math) から移植したコードが入っている。THIRD_PARTY_NOTICES.md は同梱され、バンドルの先頭にも案内があるので義務は満たしているが、SPDX の表記では分からない。
- 提案: このままでもよい (一般的)。厳密にするなら `"MIT AND BSD-3-Clause AND BSL-1.0"`。

### P4 (低) `@types/node` ^26 と engines `>=22`、tsconfig は Node の型を src にも見せる
- 場所: `package.json` の devDependencies・engines、`tsconfig.json` (`types` の指定なし)
- 内容: src はブラウザでも動くことが前提だが、Node 専用の API や Node 26 にしかない API を src で使っても型検査で止まらない。今は使っていない (`structuredClone` と `.at()` だけで、どちらもブラウザ・Node 22 にある)。
- 提案: `tsconfig.build.json` で `"types": []` にし、src から Node の型を外す (test 側は今のまま)。

確かめて問題がなかったこと: `npm pack --dry-run` は 842 ファイル、tarball 3.39 MB・展開 10.9 MB。dist 以外は CHANGELOG.md・LICENSE・README(.ja).md・THIRD_PARTY_NOTICES.md・llms.txt・package.json だけで、余計なものも足りないものもない。CDN 用のバンドル (rstats.js 1.27 MB・区域ごとのファイル・chunks 66 個、計 3.3 MB) も同梱されるが、jsDelivr の npm 経路で配るためなので意図どおり。`sideEffects: false` に反する import 時の副作用は見当たらない。

---

## 2. build / tsconfig / typedoc

### B1 (中) 日本語版 API リファレンスで 8 つの分類の見出しが英語のまま
- 場所: `scripts/typedoc-ja-plugin.mjs` 35〜52 行の `CATEGORY_NAMES`
- 内容: 訳があるのは 16 分類だけ。`Estimated marginal means`・`Regression`・`Multivariate analysis`・`Time series`・`Smoothing`・`Causal inference`・`Plot data`・`Meta-analysis` (src の `@category` では合わせて 759 関数) は訳がなく、`/ja/api/` で英語の見出しになる。
- 提案: 8 つの訳を足す。また、src の `@category` がすべて `CATEGORY_NAMES` にあることを確かめるテストを足す。

### B2 (低) typedoc.json の `categoryOrder` に "Meta-analysis" がない
- 場所: `typedoc.json` の `categoryOrder`
- 内容: `@category Meta-analysis` は 101 件あるが、順序の一覧にないので `"*"` の扱いになり、「Special functions」の後ろ (最後) に並ぶ。「Survival analysis」の近くに置く意図だったと思われる。
- 提案: 適切な位置に `"Meta-analysis"` を足す (B1 のテストで両方を確かめてもよい)。

### B3 (低) TypeDoc の版 0.28.20 が 4 か所に書かれ、devDependency ではない
- 場所: `package.json` の `docs`、`.github/workflows/pages.yml` (2 回)、`scripts/api-ja-extract.mjs` (コード)、`scripts/typedoc-ja-plugin.mjs` (コメント)
- 内容: 毎回 `npx --yes` で取得している (TypeScript 7 の repo で、TypeDoc は自前の TypeScript 5 を使う)。上げるときに 1 か所漏れると、英語版と日本語版、または手元と Pages で版がずれる。
- 提案: 版を 1 か所 (例えば package.json の `config.typedoc`) に置き、ほかはそこから読む。

### B4 (低) option-keys.mjs が `typescript/unstable/sync` を使い、typescript は `^7.0.2`
- 場所: `scripts/option-keys.mjs` (説明 7 行目)、`package.json`
- 内容: lockfile があるので今は固定されているが、lockfile を更新すると、unstable の API が 7.x の小さな版で変わったときに `test/unknownOptions.test.ts` が壊れうる。
- 提案: `"typescript": "~7.0.2"` か完全固定にし、上げるのはわざと行う。

### B5 (低) test/browser は型検査の対象外
- 場所: `tsconfig.json` の `"exclude": ["test/browser"]`
- 内容: `test/browser/smoke.ts` はどこからも型検査されない (理由はコメントのとおり、dist を import するため)。
- 提案: 小さいので問題は少ない。必要なら build の後に別の tsconfig で検査する。

確かめて問題がなかったこと: `npm run build` は警告なしで 1.8 秒。`tsc --noEmit` は作業ツリーでも HEAD でも 0 件。vitest の include (`test/**/*.test.ts`) から漏れるテストファイルはない。

---

## 3. scripts

### S1 (中・作業中の一時的なもの) option-keys の生成行が 2 ファイルで古くなり、unknownOptions のテストが落ちる
- 場所: 作業ツリーの `src/models/aovTables.ts` (`alias`) と `src/models/tukeyEda.ts` (`line`)。他のセッションの未コミットの変更
- 内容: `node scripts/option-keys.mjs --dry-run` が「Would write 698 checks in 2 changed files」と出す (HEAD の複製では 0 ファイル)。他のセッションが options の型を複数行にして各キーに doc コメントを付けたため。`--write` で作られる行は 4 文字の字下げになる (今は 2 文字)。作業ツリーの全テストは 3 件落ち、そのうち 1 件が `test/unknownOptions.test.ts` ("in 0 changed files" の一致)。
- スクリプト側の癖: 字下げを「関数本体の `{` がある行」の字下げから計算しているので、シグネチャが複数行で、閉じの行 (`  partial?: boolean } = {}): AliasResult {`) が字下げされていると、本体の行が 4 文字になる。
- 提案: 他のセッションのコメント修正が終わったら `node scripts/option-keys.mjs --write` を走らせる。癖を直すなら、字下げを `export function` の行から取る。

### S2 (低) 全部の oracle を流す既定の動作が危ない
- 場所: `scripts/oracle.sh` (引数なしで `oracle/*.R` を全部)、`package.json` の `oracle`
- 内容: `npm run oracle` を引数なしで実行すると約 200 本が順に走り、何時間もかかる (nt・tukey など) うえ、全部の fixture が書き換わる。O1 の 4 つの fixture は作り直されない。
- 提案: 引数なしでは使い方を表示して終わり、全部流すときは `--all` を明示させる。

### S3 (低) リリース手順の版の書き換え先の一覧に漏れがあり、一致を確かめるテストもない
- 場所: `CONTRIBUTING.md` の Releasing 1. (英日とも)
- 内容: `docs/plotting.md` 178〜179 行と `docs/ja/plotting.md` 157〜158 行の CDN の URL (`rstats@1.33.0`) が一覧にない (1.33.0 では直っている)。版の文字列は package.json・demo/app.js・README 英日・docs/api-reference 英日・docs/plotting 英日の 9 か所にある。
- 提案: 一覧に plotting を足す。`rstats@X.Y.Z` と `VERSION = "vX.Y.Z"` が package.json の版と一致することを確かめるテストを足す。

### S4 (低) 一部のスクリプトに Node 22.18 以上が必要
- 場所: `scripts/r-index.mjs`、`scripts/fuzz-distributions.mjs` (.ts を直接読み込む)
- 内容: engines は `>=22`。利用者には関係ないが、開発者が 22.0〜22.17 だと動かない。各スクリプトの先頭には書いてある。
- 提案: CONTRIBUTING の Setup に「開発には Node 22.18 以上」と 1 行足す。

### S5 (低) `scripts/mpmath/shapiro.py` の出力先がテストから辿れない
- 場所: `scripts/mpmath/shapiro.py` (`swilk_scipy.mpmath.json` を書く)、`test/htest-core/shapiro.test.ts`
- 内容: スクリプトの名前が package.json・CONTRIBUTING・HANDOFF・テストのどこにも出てこない唯一のスクリプト (fixture は存在し、テストも読んでいる)。ほかの mpmath スクリプトはテストか oracle がファイル名を書いている。
- 提案: テストの先頭コメントに「生成: scripts/mpmath/shapiro.py」と書く。

確かめて問題がなかったこと: scripts/ 直下の各スクリプトは package.json・CONTRIBUTING・HANDOFF・workflow・他のスクリプト・テストのどれかから参照されている (例外は S5 だけ)。`demo-examples --check` は 0 で終了。`r-index.mjs` の英日の出力は docs/r-functions.md・docs/ja/r-functions.md と同じ。`differences.mjs check` は「ok: 948 entries, 62 reports」。size.mjs と bundle.mjs の `AREAS` には smoothing と emmeans がある。テストを 1 回流してフックで記録すると、test/fixtures の 593 ファイルがすべてテストから読まれていた (読まれない fixture はない)。

---

## 4. workflows (.github/workflows)

### W1 (中) r-experiments.yml は今の experiments/ では新しいブランチの最初の push で失敗し、通ったとしても Issue へのコメントが大量に付きうる
- 場所: `.github/workflows/r-experiments.yml` の "Scripts to run"、"Report a failed check"
- 内容:
  1. `github.event.before` が無いとき (新しい `work/**` ブランチの最初の push)、`git ls-files 'experiments/*.R'` を使う。git の pathspec では `*` が `/` にも一致するので、`experiments/repro/*.R` の 87 本 (1.33.0 で追加) を含む 620 本が返る。repro のファイルは次の名前の規則 `^experiments/[A-Za-z0-9._-]+\.R$` に合わないので、`::error::` で終わる。差分を使う経路でも、repro のファイルが変わっていると同じになる。
  2. repro を除いても、検査が対象にする experiments/*.R は 533 本ある。手元で 1 本ずつ検査すると **90 本が不合格** (誤検出: 変数名 `mt` 112 件・`ns` 70・`auc` 52・`bs` 38・`line` 19・`Phi` 13・`grad` 12、文字列 "IRR"・"adjusted"・"SD" など)。不合格のときは files.txt の全ファイルについて、先頭に `# issue:` がある 61 本それぞれの Issue に長いコメントを付ける。
  3. 1 本あたり 0.5〜2.5 秒かかり、1 プロセスで全部を検査すると 6 分を超えた (途中で止めた)。Docker のイメージも毎回キャッシュなしで作り直す。
- 提案: R の実験は手元で行う方針 (HANDOFF 2026-11-24) なので、`push` のトリガーを外して `workflow_dispatch` だけにするのが一番安い。残すなら、(a) 一覧を `git ls-files -- ':(glob)experiments/*.R'` か `origin/main...HEAD` の差分に限る、(b) コメントは不合格のファイルの Issue だけに付ける。

### W2 (中) Dockerfile.experiments の package と r-experiment-check の許可リストが合っていない
- 場所: `oracle/Dockerfile.experiments` (1.20.0 の package で止まっている)、`scripts/r-experiment-check.mjs` の `ALLOWED_PACKAGES`
- 内容: 許可しているのにイメージに入っていない package: emmeans・estimability・pbkrtest・lmerTest・ordinal・ucminf・coxme・bdsmatrix・BiasedUrn・irr・DescTools・pROC・BlandAltmanLeh・Exact・dunn.test・nortest・psych・expm (multcomp・numDeriv は依存で入るかもしれず未確認)。外部の人がこれらを使う実験を push すると、検査は通っても R が "there is no package" で失敗する。
- 提案: W1 で workflow を止めるならコメントに「1.20.0 まで」と書いておくだけでよい。続けるなら、Dockerfile.r46 の層 (emmeans・ordinal・coxme など) を experiments にも足し、許可リストとイメージの package を比べるテストを足す。

### W3 (中・費用) CI が push と PR のたびに 3 ジョブ、文書だけの変更でも走る
- 場所: `.github/workflows/ci.yml`
- 内容: `push: main` と `pull_request` に paths の絞り込みがない。HANDOFF.md・briefs/・experiments/・docs/ja/api/*.json・ROADMAP だけのコミットでも、Node 22 と 24 で typecheck・全テスト・build、それに browser ジョブ (Playwright の Chromium を `--with-deps` で毎回入れる) が走る。全テストは手元で約 6 分。`concurrency` もないので、続けて push すると古い実行も最後まで走る。
- 提案: `paths-ignore: [HANDOFF.md, "briefs/**", "experiments/**", "ROADMAP*.md", "docs/ja/api/**"]` (docs/r-functions.md・docs/migrating-from-jstat.md・differences/ はテストが読むので除外しない)。`concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }`。main への push では Node 24 だけにし、22 はタグ (release) で確かめる案もある。

### W4 (中・費用) Pages が main への push のたびと Release の後にも走り、リポジトリ全体 (約 200 MB) を Jekyll に通す
- 場所: `.github/workflows/pages.yml`。リポジトリ直下に `_config.yml` がない
- 内容: (a) トリガーは `push: main` と `workflow_run: Release`。公開のたびに 2 回走る (main への squash の push とタグの後)。(b) `_config.yml` に exclude がないので、test/fixtures (130 MB)・experiments (44 MB、JSON 549 本)・oracle・briefs・HANDOFF.md まで _site にコピーまたは HTML 化され、Pages の artifact が大きくなる。(c) TypeDoc を英日で 2 回、どちらも全体を変換する。
- 提案: `_config.yml` を作り、`exclude` に `test/`・`experiments/*.json`・`experiments/*.R`・`experiments/repro/`・`src/`・`scripts/`・`briefs/` などを入れる (Jekyll の既定の exclude (node_modules・vendor・Gemfile など) も書き直すこと。文書は `experiments/*-log.md` と `oracle/*.md` に相対リンクしているので、この 2 つは残す。`test/fixtures` へのリンクはディレクトリなので、今も Pages では 404)。push のトリガーに `paths` (README*・docs/**・demo/**・*.md など) を付けるか、push をやめて Release 後と手動だけにする。

### W5 (中・費用) release.yml が CI と同じ typecheck・全テストをもう一度流す
- 場所: `.github/workflows/release.yml` の `npm run typecheck`・`npm test`
- 内容: 公開の流れは「main に push → CI 緑 → 同じコミットにタグ」なので、タグでのテストは CI の繰り返し (全テストの 1 回分)。さらに `npm stage publish` が `prepack` で build をもう一度走らせる。
- 提案: タグのコミットで CI が成功したことを `gh api repos/$GITHUB_REPOSITORY/commits/$GITHUB_SHA/check-runs` で確かめ、テストを省く。または、Node 22 のテストをここだけで流し、ci.yml の matrix を 24 だけにする (W3)。2 回目の build は `npm stage publish --ignore-scripts` で避けられる (dist は直前に作ったもの)。

### W6 (低〜中) Pages の workflow_run が Release の失敗後にも走る
- 場所: `.github/workflows/pages.yml` の `workflow_run: types: [completed]`
- 内容: conclusion を見ていないので、Release が失敗しても (npm に出ていない版のタグでも) 一番新しい `v*` タグから API リファレンスを作って公開する。
- 提案: build ジョブに `if: github.event_name != 'workflow_run' || github.event.workflow_run.conclusion == 'success'` を付ける。

### W7 (低) release.yml のコメントが古い (jsDelivr の GitHub 経路)
- 場所: `.github/workflows/release.yml` 先頭コメント「so that jsDelivr can serve the tag from GitHub: https://cdn.jsdelivr.net/gh/...」
- 内容: README・CONTRIBUTING・demo/app.js によれば、GitHub 経路は 0.12.0 以降のタグを配れない (repository が 50 MB を超えるため)。dist を含むコミットにタグを付け替える工程は、README の「タグに dist が入っている」という記述のためだけに残っている。
- 提案: コメントを今の理由に直す。工程が要らなければ外す (タグの force-push がなくなり、`contents: write` も `read` にできる)。

### W8 (低) ci.yml に permissions がない
- 場所: `.github/workflows/ci.yml`
- 内容: GITHUB_TOKEN の権限が repository の既定値 (書き込みのこともある) になる。PR のテストに書き込み権限は要らない。
- 提案: `permissions: { contents: read }` を足す。

### W9 (低) Node 26 が CI の matrix にない、action の更新の仕組みがない
- 場所: `ci.yml` の `node: [22, 24]`、`.github/` (dependabot.yml なし)
- 内容: engines は `>=22` だが、今の Current の 26 は試していない。actions/* は v7・v6・v5 などメジャー版のタグで指定し、更新を知らせる仕組みはない。
- 提案: 費用を優先するなら今のままでよい (W3 と合わせて、24 を常に、22 をタグで)。dependabot (github-actions、毎月) は PR ごとに CI を使うので、入れるなら W3 の paths の絞り込みと一緒に。

参考: HANDOFF には「無料枠を使い切った」「支払いの問題でロック」(2026-11-24) とある。repository は公開 (README・CONTRIBUTING) で、公開 repository の標準ランナーは通常は無料なので、何に課金されたのか (Pages の artifact の保存量か、以前は private だったのか) を一度 Billing で確かめる価値がある。

---

## 5. oracle / fixtures

### O1 (中) metafor の 4 つの fixture に生成スクリプトがない
- 場所: `test/fixtures/metaEgger.json`・`metaEscalc.json`・`metaIntervals.json`・`metaRma.json` (2026-11-17、#530、`82d01390`)、`oracle/meta.R`
- 内容: 最初は `oracle/meta.R` が `run_cases("metaRma", ...)` などでこの 4 つを書いていた。1.20.0 (`43a94da2`) で meta.R が meta package 用に書き直され、今は `meta.json` だけを書く。4 つの fixture は作り直せず (`npm run oracle -- meta` でも出ない)、`oracle/meta-behaviour.md` は metafor の oracle の説明のまま。`test/metaAnalysis.test.ts` はこの 4 つを読み続けている。
- 提案: `git show 82d01390:oracle/meta.R > oracle/metafor.R` (書き出し先の名前は今のまま) で別の oracle として戻し、meta-behaviour.md の参照先を直す。戻した後に Docker で流し、今の fixture とバイト単位で一致するか確かめる。

### O2 (中) BiasedUrn がどの Dockerfile にもない
- 場所: `oracle/meta127.R` 11 行、`oracle/_meta127-glmm1.R`、`oracle/_meta127-edge1.R` (`library(BiasedUrn)`)、`oracle/Dockerfile.r46`
- 内容: fixture と記録 (meta127-behaviour.md・meta127-log.md) は BiasedUrn 2.0.12 で作られているが、Dockerfile.r46 にも Dockerfile.experiments にも BiasedUrn がない (metafor では Suggests なので、install2.r は入れない)。イメージを作り直すと meta127.R が動かない。手元のイメージに手で入れたものと思われる。
- 提案: Dockerfile.r46 の metafor の層 (または新しい層) に `BiasedUrn` を足し、版を確かめる (`want <- c(BiasedUrn = "2.0.12")`)。同じく `oracle/pivot.R` の `tidyr`・`tidyselect` も Dockerfile.r46 に名前がない (他の package の依存で入っていると思われる)。明示して版を確かめる (低)。

### O3 (低) R・データ以外から作った fixture の出どころ
- 場所: `test/fixtures/iris.json` (R の datasets)、`nls-stage3.json` (NIST StRD)、`jstat-api.json` (`"source": "... from docs/plans/jstat-inventory.md"`)
- 内容: 生成するスクリプトがない手作りのデータで、ここまでは問題ない。ただ `jstat-api.json` が出どころとする `docs/plans/jstat-inventory.md` は repository にもうない。
- 提案: jstat-api.json の `source` を「jStat 1.9.6 の公開関数 (手作業で列挙)」などに直すか、作り方を test/jstat-coverage.test.ts の先頭に書く。

確かめて問題がなかったこと: `_` で始まらない oracle 約 200 本は、demo.R・demoplots.R (demo/ に書く) を除き、すべて fixture を書く。Dockerfile は 4 つ (Dockerfile = R 4.5.2 の保存用、r46 = fixture 用、experiments、rdevel) で、それぞれ CONTRIBUTING・HANDOFF・workflow・differences/README から参照されている。`refresh-references.sh` が使う oracle (gamma・beta・largea・special・simple・nchisq・nbeta・nt・hyper・rank・tukey・nbinom) はすべてある。fixture から辿れる oracle の名前の照合では、上の 3 つのほかに迷子はない (extradist は paste0 で名前を作る)。

---

## 6. experiments

### E1 (低) 自分の実験の 17% がクリーンルームの検査に通らない
- 場所: `experiments/*.R` (533 本)、`scripts/r-experiment-check.mjs`
- 内容: 90 本が不合格 (W1 の 2.)。多くは変数名 (`mt <- ...`、`ns`、`auc`、`bs`、`grad`、`line`、`Phi`) や文字列 ("IRR"・"adjusted"・"SD") の誤検出で、検査が外部の人向けに厳しく作られているためで、ソースを見ている形跡ではない。`experiments/repro/*.R` の 87 本はすべて合格 (differences/README の記述どおり)。
- 提案: 自分の実験は対象外と割り切るなら、その旨を CONTRIBUTING の検査の説明に書く。外部の人が使うなら、代入で束縛した名前 (`mt <- ...`) を参照のエラーから外す。

### E2 (低) 初期の実験の群に記録 (`*-log.md`) がない
- 場所: experiments/ の regression18 (23 本)・regression (13)・isomds111 (10)・step115・sammon111・multivariate19・ca111・psm112・cluster110・acf111・multinom114・iptw113・numerics19・mds110・demo120・tests19 など
- 内容: 記録の規則 (2026-11-25) より前のもので、規則違反ではない。HANDOFF・文書が参照する `*-log.md` の 20 本はすべてある。
- 提案: 対応は不要。必要なら experiments/README に「1.16.0 以前は log なし」と 1 行書く。

### E3 (低) experiments/ の JSON が大きい
- 場所: `experiments/smooth130-lo-grid.json` (4.7 MB)・`survival126-coxme1.json` (2.9 MB)・`smooth130-lo-2d.json` (2.4 MB) など、合わせて 44 MB
- 内容: repository の大きさと Pages の artifact (W4) が増える。
- 提案: W4 の `_config.yml` の exclude で Pages からは外す。repository からは消さない (試行錯誤の記録の規則)。

HANDOFF が参照しているのに無いファイルは、意図して消したもの (`docs/audit-ledger.md`・`docs/review-prompt.md`、履歴に残ると書いてある)、別のブランチのもの (`experiments/mixed-partial-glmer-report.md` は work/mixed)、URL で渡されたもの (`docs/lme4_simulate_reform_bug_report_2026-11-18.md`)、生成物 (`experiments/reports-repro.R`) だけで、問題になるものはない。

---

## 7. licensing / notices

### L1 (低) LAPACK の節に dlaev2.f と mvrnorm.ts がない
- 場所: `THIRD_PARTY_NOTICES.md` の LAPACK の節 (Source の一覧と "Used in")、`src/random/mvrnorm.ts` 6 行目 (「a port of LAPACK 3.12.0's SRC/dlaev2.f (modified BSD; see THIRD_PARTY_NOTICES.md)」)
- 内容: ファイルの先頭では notices を案内しているが、notices 側にはこのファイルもルーチンもない (ライセンスの本文は同じ節にあるので、実害は小さい)。
- 提案: Source に `SRC/dlaev2.f`、Used in に `src/random/mvrnorm.ts` を足す。

### L2 (低) QUADPACK の節点の使用先が漏れている
- 場所: `src/internal/noncentral.ts` 87 行 (「Gauss-Kronrod 7-15 rule (QUADPACK, public domain; ...)」)、THIRD_PARTY_NOTICES.md の Public-domain sources の QUADPACK
- 内容: notices では QUADPACK の使用先が `src/integrate/quadpack.ts` だけ。
- 提案: `src/internal/noncentral.ts` (Kronrod の節点と重み) を足す。

### L3 (低) クリーンルームの観点で誤解を招くコメント
- 場所: `src/models/glmFamily.ts` 196 行「R's C code clamps |eta| > 30 to the values at eps」(2026-11-01、Review 62)
- 内容: R の C のソースを読んだように読める。実際は `binomial()$linkinv(31)` の出力から観察できる挙動のはず。
- 提案: 「R's binomial()$linkinv returns the values at eps beyond |eta| = 30 (observed)」のように、出力からの観察として書き直す (他のセッションが src のコメントを編集中なので、そちらに渡す)。

確かめて問題がなかったこと: notices に載っているファイルはすべて存在する。src の「Ported from」の見出し (xsf 12 ファイル・Boost 3・SciPy の QUADPACK・LAPACK 8・netlib・L-BFGS-B) は、上の 2 件を除いて notices と合っている。dist の各ファイルは tsc がコメントを残すので見出しが保たれ、バンドル (rstats.js・区域・chunks) には esbuild の banner で THIRD_PARTY_NOTICES.md への案内が付く。npm パッケージには THIRD_PARTY_NOTICES.md が入っている。

---

## 8. その他

### X1 (低・一時的) 作業ツリーでは全テストのうち 3 件が落ちる
- 場所: 作業ツリー (他のセッションの未コミットの変更を含む)
- 内容: `vitest run` の結果は 753 ファイル中 3 件が失敗、7174 件が合格、38 件が skip (約 6 分)。1 件は S1 の unknownOptions。HEAD の複製 (`git archive HEAD`) では 4 件が失敗した。そのうち分かった 3 件 (`test/equivalence.test.ts` の binomDiffEquivalenceTest、`test/regression18-edge.test.ts` の 10 万行の rq・GEE・glmnet、`test/tdroc119Edge.test.ts` の small adjusted p-values) は、どれも 120 秒の制限を超えたもの。そのとき load average は約 84 で、他のセッションの重い処理と同時に走っていたため、本当の失敗とは判断していない。
- 提案: 他のセッションの作業が終わったら、負荷のないときに全テストを流してからコミットする。

### X1b (低) 重いテストが testTimeout の 120 秒に近い
- 場所: 上の 3 件、`vitest.config.ts` の `testTimeout: 120_000`
- 内容: 負荷が高いと時間切れになる。CI のランナーは 4 コアなので、混んでいると同じことが起きうる。
- 提案: 特に重いテスト (10 万行の作業負荷・時間の記録) は、環境変数で切り替える別の群に分けるか、そのテストにだけ長い timeout を付ける。

### X2 (低) test/fixtures が 130 MB
- 内容: jsDelivr の GitHub 経路が使えない理由で、Pages (W4) と clone も重くなる。意図した設計なので、記録だけ。

---

## 件数

| 分類 | 高 | 中 | 低 |
|---|---|---|---|
| package/exports | 0 | 0 | 4 |
| build/tsconfig | 0 | 1 | 4 |
| scripts | 0 | 1 | 4 |
| workflows | 0 | 6 | 3 |
| oracle/fixtures | 0 | 2 | 1 |
| experiments | 0 | 0 | 3 |
| licensing/notices | 0 | 0 | 3 |
| その他 | 0 | 0 | 3 |
| 計 | 0 | 10 | 25 |

(W6 は「低〜中」で、中に数えた。)
