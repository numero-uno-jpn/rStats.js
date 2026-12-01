# グループ A の結果 (CI と scripts、2026-12-02)

確認したもの: `npx tsc --noEmit` (0 件)、`npx vitest run test/areas.test.ts test/rExperimentCheck.test.ts test/unknownOptions.test.ts test/rIndexDoc.test.ts` (4 ファイル 23 件すべて合格)、4 つの workflow と `_config.yml` は ruby の YAML で読み込めた、`npx --yes typedoc@0.28.20 --emit none` は警告 0 件 (終了コード 0)、日本語版を /tmp に作って見出しを確認 (確認後に削除。docs/api には書いていない)。Actions は動かしていない。R・Docker は使っていない。

## 1. Actions の費用 (W3〜W6, W8)

### ci.yml (W3, W8)
- `paths-ignore` を追加 (明示した一覧): `HANDOFF.md`、`ROADMAP.md`、`ROADMAP.ja.md`、`briefs/**`、`experiments/**/*.md`・`*.txt`・`*.R`、`docs/review-logs/**`、`docs/ja/api/**`。push (main) と pull_request の両方。
- テストが読むものは除外していない。調べた結果、テストは `docs/r-functions.md`・`docs/ja/r-functions.md` (rIndexDoc)、`docs/formulas.md`・`docs/plotting.md`・guide・README・CHANGELOG・THIRD_PARTY_NOTICES・llms.txt・`differences/`・`docs/differences/index.html`・`experiments/*.json`・`demo/` を読む。experiments の `*.R` と `*.md` と `*.txt` はテストから読まれない (`differences.mjs` が `experiments/repro/*.R` を存在確認に使うが、その .R だけの変更は型検査にもテストにも影響しない)。`docs/ja/api/*.json` もテストは読まない (Pages の日本語リファレンスだけが使う)。
- `concurrency: ci-<workflow>-<ref>`、`cancel-in-progress: true` (同じ ref の古い実行を止める)。
- `permissions: contents: read` (W8)。
- Node の matrix (22, 24) と browser ジョブはそのまま (報告書が「別案」として挙げた 24 のみ・22 はタグで、は採らなかった。理由は下の「残したこと」)。
- 注意: paths-ignore で CI が飛ばされたコミットには CI の結果がない。release.yml はその場合テストを自分で流す (下記)。

### release.yml (W5, W7)
- 「CI result of the tagged commit」の手順を追加。タグのコミットの check-runs を `gh api` で引き、`test (22)` と `test (24)` の 2 つがどちらも success なら、typecheck と `npm test` を省く (2 つ以下、失敗、実行中、結果なし = CI が飛ばしたコミットでは、従来どおり流す)。ビルド、タグと package.json の一致の確認、タグの付け替え、`npm stage publish` は常に実行。
- 権限に `checks: read` を足した (check-runs の読み取り用)。
- 先頭のコメントを直した (W7): jsDelivr の GitHub 経路は 0.12.0 以降のタグを配れないので、タグに dist を入れるのは clone や GitHub のアーカイブで npm と同じビルドを見られるようにするためで、CDN の URL は npm 経路、と書いた。タグの付け替えの工程と `contents: write` は残した (README が「タグに dist が入っている」と書いているため。外すのはユーザーの判断)。
- 二度目の build (`prepack`) を避ける `npm stage publish --ignore-scripts` は入れていない (そのフラグが `npm stage publish` で効くかを Actions なしでは確かめられないため)。

### pages.yml と _config.yml (W4, W6)
- リポジトリ直下に `_config.yml` を新設 (`exclude` のみ)。除外: src・test・scripts・dist・設定ファイル類、HANDOFF.md、briefs、reports、docs/review-logs、docs/ja/api、differences の entries・review・reports・*.json、oracle の *.R と Dockerfile*、experiments の *.R・*.json・*.txt・*.mjs・*.sh・repro。Jekyll の既定の除外 (Gemfile・node_modules・vendor 系など) も書き直してある (`exclude` は既定を置き換えるため)。
- サイトに残るもの: README、docs/ (api-reference、guide、plotting、formulas ほか)、demo/、llms.txt、`docs/differences/index.html` (中身は自己完結で fetch なし)、CONTRIBUTING・ROADMAP・CHANGELOG・THIRD_PARTY_NOTICES、`differences/README*.md`・`STATUS*.md`、`oracle/*.md` と `experiments/*-log.md` (文書が相対リンクしているため)。リンク先を調べた範囲の外に新しいリンクができたら、`_config.yml` の一覧から外す、とコメントに書いた。
- workflow: `push: main` に `paths` を付けた (`*.md`、llms.txt、_config.yml、docs/**、demo/**、differences/*.md、oracle/*.md、experiments/*-log.md、typedoc 日本語のプラグインと link-r-functions のスクリプト、pages.yml 自身)。`workflow_dispatch` と Release 後の `workflow_run` は残した。build ジョブに `if: github.event_name != 'workflow_run' || github.event.workflow_run.conclusion == 'success'` (W6)。
- Jekyll の `exclude` の glob (`experiments/*.json` など) は Jekyll 3 の仕様に沿って書いたが、実際の Pages では未確認。初回の Pages の実行で `_site` の大きさ (ログの upload-pages-artifact) を見るとよい。

### Actions の分数の見積り (手元の測定値と報告書からの概算。実測ではない)
全テストは約 6 分、1 回の CI は matrix 2 本 + browser で合計 20〜25 分前後と見ている。
- 文書・メモだけの push (HANDOFF、briefs、experiments の log や R、ROADMAP、日本語訳 JSON): CI 0 分 (以前は約 20〜25 分)。Pages は文書だけなら従来どおり 1 回だが、experiments・briefs・HANDOFF・ROADMAP 以外の .md を含まない push では走らない。
- 連続 push: 古い実行が止まるので、2 連続でおよそ半分。
- リリース (CI が通った main のコミットにタグ): release.yml から typecheck とテスト (6〜7 分) が減る。
- Pages: Jekyll の対象が約 200 MB から数 MB になる (test/fixtures 130 MB、experiments 44 MB を除く)。分数の減りは小さいが、artifact の保存量と upload が大きく減る。失敗した Release の後の無駄な実行もなくなる。
- 課金の原因: 公開リポジトリの標準ランナーは通常無料なので、何に課金されたか (Pages の artifact の保存量か) を Billing で見る価値がある、という報告書の指摘は、私には確かめられない。

## 2. r-experiments.yml と r-experiment-check.mjs (W1, E1)

### r-experiments.yml
- 対象のスクリプトを「その push で追加・変更された `experiments/*.R`」に限った。新しい `work/**` ブランチの最初の push (before が無い・全部 0) は `git diff origin/main...HEAD` (main との差) を使う。pathspec は `:(glob)experiments/*.R` で、`*` が `/` に一致しないので `experiments/repro/` は入らない。
- 一度に 10 本を超えるとエラーで止める。
- 検査に落ちたときのコメントは、Issue ごとに 1 回 (同じ Issue に何本あっても 1 つ)、1 回の実行で最大 5 つの Issue まで。同じ内容を job summary に 1 回だけ書く。
- Dockerfile.experiments は変えていない (W2 はグループ B)。

### r-experiment-check.mjs
- 速度: 参照関数 約 4500 個ごとの正規表現を行ごとに回していたのを、識別子を 1 回走査して集合で引く方式に変えた (意味は同じ)。533 本 + repro 87 本の全部が約 2 秒で終わる (以前は 1 プロセスで 6 分以上)。
- 誤検出の解消 (弱めずに)。
  1. スクリプト自身の変数: `name <-`・`name <<-`・括弧の外の `name =`・`for (name in`・`function(name)` で束縛された名前は、その有効範囲 (波括弧の数え上げで近似) では関数への参照とみなさない。条件は、代入の右辺 (その文) に同じ名前がないこと (`step <- step` や `cuminc <- cuminc` は従来どおり参照として拒否)。`name(` の呼び出しと `pkg::name`・`$name` は対象外。有効範囲の外 (関数の中で作った名前を外で使う) は拒否のまま。
  2. 式 (formula) の中の変数 (`density ~ conc`、`~ factor(Month)`) は評価されない名前なので除外。
  3. `do.call(関数, 引数)` の第 1 引数の関数名は呼び出しなので除外。
  4. 文字列: 参照関数の名前の文字列 ("IRR"・"SD"・"adjusted" など) は、同じ行に `do.call`・`sapply`・`lapply`・`Map`・`Reduce` など、文字列を関数として引ける関数がある場合だけ拒否する。禁止名と `pkg::name` の文字列は従来どおり、どこでも拒否。
- 引き換えに強化した点: 文字列を関数にする・環境へ届く道を禁止名に追加 (`getExportedValue`、`getFunction`、`findFunction`、`as.environment`、`pos.to.env`、`topenv`、`parent.env`、`parent.frame`、`as.function`、`dynGet`、`search`、`list2env`、`env.profile`)、束縛した名前を外せる `rm`・`remove` も禁止 (`rm` と `remove` は既存の実験で使われていない。`rm` という名前の変数は使える)。以前は `as.environment("package:cmprsk")$cuminc` が文字列の検査だけで止まっていて、`$` の除外をすり抜けた (既存の抜け穴)。
- 結果: `node scripts/r-experiment-check.mjs experiments/*.R experiments/repro/*.R` は全 620 本が合格 (終了コード 0。90 本の不合格は 0 本に)。
- 限界 (ヘッダーのコメントにも書いた): 括弧の数え上げによる有効範囲の近似、条件分岐の中の代入 (実行されない場合) は考えない。検査は証明ではなく、人が見る前提は変わらない。
- 新しいテスト `test/rExperimentCheck.test.ts` (7 件、約 4 秒): 合格する書き方、拒否する書き方 (抜け穴の試験を含む)、リポジトリの全スクリプトが合格すること。後者は、実験を追加するグループが検査に通らない書き方をするとテストが落ちる (望ましい)。

## 3. 日本語 API の分類の見出し (B1, B2)
- `scripts/typedoc-ja-plugin.mjs` の `CATEGORY_NAMES` に 8 つを追加: Estimated marginal means = 推定周辺平均、Regression = 回帰、Multivariate analysis = 多変量解析、Time series = 時系列、Smoothing = 平滑化、Causal inference = 因果推論、Plot data = 描画用のデータ、Meta-analysis = メタ分析 (README・api-reference・glossary の既存の言い方に合わせた)。
- `typedoc.json` の `categoryOrder` に `"Meta-analysis"` を「Survival analysis」の次に追加。
- 日本語版を /tmp に作り、見出しが日本語になっていて英語の分類名が残っていないことを確認 (index.html・modules.html)。英語版 `--emit none` は警告 0 件。
- 報告書が提案した「src の `@category` がすべて CATEGORY_NAMES にあることを確かめるテスト」は足していない (指示にない)。要るなら別途。

## 4. 低い項目
- P1 分野の一覧: `scripts/areas.mjs` (新規、`AREAS` と `MAIN_AREAS`) を作り、`scripts/bundle.mjs` と `scripts/size.mjs` がそこから読む (bundle.mjs の `export const AREAS` は誰も import していなかったので外した)。新しいテスト `test/areas.test.ts` (5 件) が、`scripts/areas.mjs`・`src/entries/`・package.json の exports (types / import / default の 3 つ)・`src/index.ts` の再 export・`src/api-reference.ts`・README 英日と llms.txt がすべての分野を挙げていることを比べる。
- P2: `scripts/bundle.mjs` の先頭コメントを `scripts/areas.mjs` の一覧 (emmeans を含む) に直した。
- S3: CONTRIBUTING.md と CONTRIBUTING.ja.md のリリース手順 1 に `docs/plotting.md`・`docs/ja/plotting.md` の CDN の URL を足し、手順 2 を release.yml の変更 (CI が通っていればテストを省く) に合わせた。英日そろえた。版の文字列の一致を確かめるテスト (S3 の後半) は足していない。
- W7: release.yml のコメント (上記)。
- L1: THIRD_PARTY_NOTICES.md の LAPACK に `SRC/dlaev2.f` (v3.12.0) と使用先 `src/random/mvrnorm.ts` を追加 (mvrnorm.ts の先頭に v3.12.0 と書いてある)。
- L2: QUADPACK の項に `src/internal/noncentral.ts` (7-15 点の Gauss–Kronrod の節点と重み) を追加 (noncentral.ts の 87 行のコメントが「QUADPACK, public domain; as in src/integrate/quadpack.ts」)。
- L3: `src/models/glmFamily.ts` 196 行のコメントを「R's binomial()$linkinv returns the values at eps beyond |eta| = 30 (observed in its output)」に直した (コメントのみ、数値は不変。同じコメントの後半の「as R's formula within」は触っていない)。

## 残したこと (報告書が「やらなくてよい」としたもの、または範囲外) と理由
- P3 (license の SPDX)、P4 (`types: []`)、B3 (TypeDoc の版を 1 か所に)、B4 (typescript の固定)、B5 (test/browser の型検査)、S1 (option-keys の癖。他のセッションの作業中の変更)、S2 (oracle.sh の `--all`)、S4 (Node 22.18 の 1 行)、S5 (shapiro.py の生成元コメント)、W2・O1・O2・O3 (oracle と Dockerfile はグループ B など)、W9 (Node 26 と dependabot)、E2・E3、X1・X1b・X2: 報告書が低い・一時的・記録のみとしているか、指示の範囲外のため触っていない。
- W3 の「main では Node 24 だけ、22 はタグで」: 互換性の確認が 1 回の push ごとから 1 回のリリースごとに遅れ、Node 22 だけで落ちるテストがタグの時まで分からなくなる。費用をもっと下げたいときの選択肢として残す (ユーザーの判断)。
- release.yml のタグの付け替えと `contents: write` の撤廃 (W7 の後半): README の記述との関係があるのでユーザーの判断。

## CHANGELOG の案
- CI: 文書・メモだけの変更 (HANDOFF、briefs、experiments のログと R、ROADMAP、日本語訳の JSON) では走らなくなり、同じ ref の古い実行は止まる。Release は、タグのコミットで CI が成功していれば型検査とテストを省く。Pages は `_config.yml` で test/fixtures などを Jekyll から外し、文書やデモに関わる push と、成功した Release の後にだけ走る。
- R experiments の workflow は、その push で変えたスクリプトだけを対象にし (新しいブランチでは main との差)、Issue へのコメントは Issue ごとに 1 回、最大 5 件にした。
- `scripts/r-experiment-check.mjs`: スクリプト自身の変数 (`mt`・`ns`・`auc` など)、式の変数、`do.call` の関数名、ラベルの文字列を、関数への参照とみなさなくなった (関数の中身が見える書き方の拒否は強まった: `as.environment`・`getExportedValue`・`rm` など)。検査は全 620 本の実験で約 2 秒。
- 日本語の API リファレンスの 8 つの分類の見出しを訳し、メタ分析を分類の順序に加えた。
- `scripts/areas.mjs` に分野の一覧を 1 つにまとめ、`test/areas.test.ts` で package.json・src/entries/・README・llms.txt との一致を確かめる。
- THIRD_PARTY_NOTICES.md に LAPACK の `dlaev2.f` と QUADPACK の節点の使用先を追加。

## 変更したファイル
.github/workflows/ci.yml、release.yml、pages.yml、r-experiments.yml / _config.yml (新規) / scripts/r-experiment-check.mjs、scripts/areas.mjs (新規)、scripts/bundle.mjs、scripts/size.mjs、scripts/typedoc-ja-plugin.mjs / typedoc.json / test/areas.test.ts (新規)、test/rExperimentCheck.test.ts (新規) / CONTRIBUTING.md、CONTRIBUTING.ja.md / THIRD_PARTY_NOTICES.md / src/models/glmFamily.ts (コメントのみ)。TSDoc の変更はなし (glmFamily.ts の行コメントだけ)。differences への追加案もなし。
