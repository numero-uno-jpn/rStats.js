# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態 (2026-12-12、セッション 76: デバッグの段階、1.44.1 公開済み)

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

**1.44.2 の計画はユーザーの承認済み (2026-12-12、セッション 76 の終わり): ~/.claude/plans/bright-waddling-pony.md**。範囲は
A (/format の点検: 機械で辞書の欠けを数える → コーパスに端のケース約 100 値 → Jev の全件判定 → 確率の低い順に読んで直す)・
B (R018: wilcox.test の conf.level を R の規則に)・C (/format の独立レビュー、A の後) をすべて 1.44.2 に (ユーザーの決定)。
日本語以外の 6 言語は明らかな誤り (訳し漏れ・取り違え・意味の誤り) だけ直し、自然さや語の選び方で迷うものは一覧にして外部の
確認に回す (ユーザーの決定)。作業ブランチ dev/format-1.44.2 (main から)、記録 experiments/format1442-log.md。
以下の 1〜3 はその中身の詳細。

1. **/format の点検を Jev で (1.44.2、ユーザーの提案 2026-12-12: /format にバグが残っていそう)**。試走は済み
   (experiments/jev-format144/README.md): 数の誤り・取り違えは「英語版と同じ内容」の問いで AUC 1.00、訳し漏れは拾えない
   (スクリプトで)。試走で見つかった本物: coeftest の rank が日本語で「順位」(正しくは「階数」)、balTab の treated・Contin.・
   All (ESS) (de・zh)、silhouette の neighbor・sil width (de)、ph2single の type IIError (ja)、roc・auc の cases → cas (fr、要確認)。
   次: 全 417 値 × 7 言語の判定 (約 2900 件、試走の約 4 倍の費用)、訳し漏れのスクリプト、確率の低い順に読んで直す。端のケース
   (NaN・空・警告・長い名前・多い水準) の値も足す。鍵は ~/.config/typesafe/key (600、ユーザーが記入、値は表示しない)。
   Jev の API: POST https://api.typesafe.ai/v1/systemone、model jev-latest、questions は type "noul" (命題が正しい確率)。
2. R018 (PR#19404) の返事への対応 (ユーザーの決定 2026-12-12、1.44.2): wilcox.test の同順位のある正確な区間の conf.level は
   元のデータの帰無分布で測る (Hothorn の返事、R が正しい)。probe で R の規則を確かめ → wilcoxTest.ts の conditionalCI を
   合わせる → D0079 を r-bug から外し、R018 に返事を記録して withdrawn に。詳細は experiments/debug144-log.md の末尾。
3. 1.44.2 以降: 独立レビューを /format (Jev の後) → CSV の読み込み → 混合モデル → 回帰の各関数 → メタ分析の順に (2 分野続けて確認済みの
   誤りが 0 なら止める)。1 分野あたりレビューと修正で約 40 万 token。依頼文は briefs/debug/review-prompt.md。
4. 記録だけの候補: デモの試験の R のコードの幅は今後も環境で揺れうる (上限 100 にした)。0/1/2 の状態を R の Surv は 1/2 とみて 0 を NA にし警告、rStats.js は survSplit も Surv の読み方も直さない
   (Surv 全体で見る)。契約の監査の残り (na-row・length-mismatch-silent・zero-weight の所見の仕分けは未了、
   experiments/debug144-contract4)。

## ユーザーがすること (待ち)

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
  全体を作り直す。regression で約 1.5 時間) → `node scripts/fuzz-fixture-check.mjs` → コミットの後に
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
7. 作業ブランチを `archive/<名前>` に push、Issue を閉じる、HANDOFF に公開の記録、手元の作業ブランチ・worktree は聞いてから消す。
