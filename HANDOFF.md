# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態 (2026-12-12、セッション 75: デバッグの段階)

- **機能追加の段階は 1.44.0 で終了** (ユーザーの決定 2026-12-12)。今は「バグを探してつぶし、信頼性を客観的に示す」段階。
  計画は ~/.claude/plans/fancy-fluttering-nova.md、記録はすべて **experiments/debug144-log.md** (決定・所見・修正の経緯を時系列で。
  まずここの末尾を読む)。作業ブランチ **dev/debug-1.44.x** (手元だけ、push していない)。
- 道具 (すべてコミット済み): 全体の試験の行の網羅率 `node scripts/fuzz-branches.mjs --all` (briefs/debug/coverage.json、98.1%)、
  R を使わない契約の試験 `node scripts/contract-run.mjs <dir>` と `scripts/contract-summary.mjs` (test/helpers/contract.ts:
  入力の書き換え・決定性・NA の行・重み 0・短い列・空・null と NaN・エンジンのエラー・遅さ)、NIST StRD 58 データの照合
  (test/nist.test.ts、下限 test/fixtures/nist/floors.json、R 側 scripts/nist-r.mjs)、独立レビューの依頼文の雛形
  briefs/debug/review-prompt.md、公開後のバグの台帳 reliability/bugs.json と信頼性のページの数の生成 scripts/reliability.mjs (下書き)。
- 見つけて直した誤り (コミット済み): F1 (anova の丸めの境 1e-24 → 1e-30、NIST SmLs07〜09)、F2・F3 (契約の試験)、独立レビュー 4 分野
  — モデルの共通部 M1〜M9、データファイルの読み込み I1〜I13、emmeans E1〜E12・E14、生存時間解析 S1〜S11 — と、配列の展開の上限
  (Math.max(...x) 208 か所を maxOf・minOf に)。退行の試験は test/debug144*.test.ts と test/io/debug144-io.test.ts。
- 1.44.0 (2026-12-12 公開、main 88045d55) の記録は CHANGELOG と git の履歴。手元に残っているもの (消すかはユーザーに聞く):
  dev/ssize-1.44 (worktree `.claude/worktrees/ssize144`)、dev/na-1.43 (worktree `.claude/worktrees/agent-aaacebacd74322d35`)、
  dev/mass-reports、dev/na-guide14 (worktree `.claude/worktrees/guide14`)。
- Node 24 の全体の試験は bb9be736 の時点で 1082 ファイル・12,444 件すべて通過 (その後の修正の後は未実施)。
- null = 欠損 (文書の約束どおり、数の配列の null・undefined を NaN と同じに): 公開関数の先頭に生成した行 (src/internal/missing.ts、
  scripts/na-normalize.mjs、660 関数)。契約の監査で 328 関数 → 38 関数 (うち 13 は試験の側)。全体の試験は通過
  (unknownOptions の落ちは私の import の位置の誤りで、直した)。詳しくは記録の「null = 欠損の修正」。

## 次にやること

1. 選択肢の数の null を NaN に (ユーザーの決定 2026-12-12): 残る 25 の分布の関数 (dnorm(1, { mean: null }) が既定値になる、R は
   NA)。scripts/na-normalize.mjs の naOptions を数のスカラーの選択肢にも広げ、undefined は既定値のまま。契約の監査
   (`node scripts/contract-run.mjs experiments/debug144-contract4`、約 1 時間) で null-vs-nan が試験の側の 13 関数だけになるのを確かめる。
2. ユーザーの決定済みの小さな修正を入れる (experiments/debug144-log.md「ユーザーの決定」): F4 (空の入力でエンジンのエラーになる
   約 12 か所に意味のあるエラー、場所は記録の「内部の落ち方」)、S12 (survSplit は R と同じく 1/2 の状態を 0/1 に直して書く)、
   E13 (nuisance の因子が交互作用に関わるとき R と同じ注記)、S9 (survfit の頑健な分散を速い計算に 1 本化)。
3. 1.44.1 の公開の準備: api-ja-extract で古くなった訳 (tTOST の @throws など) を訳し直す、全体の試験 (Node 24・22)、Linux、1.44.0 からの src の全差分の独立レビュー、CHANGELOG ("Changed results"
   節に挙動の変わる点: null = 欠損、新しいエラー)、信頼性のページ docs/reliability.md と docs/ja/reliability.md (本文を書き
   scripts/reliability.mjs で数を入れる。NIST の表は R と並べ、R は既定の設定であることを注記)、版を上げる。push・タグ・npm は
   ユーザーの了承の後 (下の「公開の手順」)。
4. 1.44.1 の後: 独立レビューを CSV の読み込み → 混合モデル → 回帰の各関数 → メタ分析 → /format の順に (2 分野続けて確認済みの
   誤りが 0 なら止める)。1 分野あたりレビューと修正で約 40 万 token。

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
