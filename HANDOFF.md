# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態 (2026-12-12、セッション 74 の終わり)

- **公開済みの最新: 1.44.0** (main 88045d55、タグ v1.44.0、npm 承認済み、2026-12-12)。標本サイズと検出力: TrialSize の
  比較試験 13 関数と McNemar、WebPower の `wpRmanova`・`wpCorrelation`、`selectionDesign`。R と 5370 件 (oracle/ssize144.R)
  と網羅の配列 (新しい分野 ssize、1962 件) で照合。差異 D1450〜D1455 と D0163 の拡張。手引き 15 章 (EZR・ReactiveStat の
  メニューとの対応表)。同じ版で: pbeta の a が大きく b が 1.4・1.8 の近く (最大 3e-9) の修正、/format の型の辞書 (t 検定の
  式の形の名前が 7 言語で訳されなかった、1.39.0 から)、文書の整備 (JS 開発者向けの手引き・API の表紙・accuracy・formulas・
  README、日本語の用語の統一: 欠測値・形状パラメータ・事前の重み・作業用の重み・一致の限界・尺度化された残差)、差異の表の
  生成の修正 (縦棒の隣のコード)。作業ブランチは archive/ssize-1.44。Issue はなし。記録は experiments/ssize144-log.md、
  仕様は oracle/ssize144-behaviour.md (Choices 1〜11、EZR は覆う範囲の参考で同じ数は出さない: ユーザーの決定)。
  - 公開後の確認済み: レジストリの latest、jsDelivr の 95 ファイル (入口 19・chunk 76) が手元の build とバイト単位で同一、
    Pages の API (英日、新しい関数のページと訳) と手引き 15 章 (英日)、公開中のデモ (1.44.0 を読み込み、エラー 0、R との比較
    492 例すべて合格、新しい 3 例も)。
  - 公開の前の独立コードレビュー 1 回 (5 件、すべて私が修正: mcnemarSampleSize の水準の判定、selectionDesign の 1001 群超と
    n の上限 2^24、生存の γT0 の溢れ、/format の改行と prototype、TSDoc の値とエラー文)。試験は Node 24 全体・Node 22 全体
    (既知の precleanroomBits 4 件のみ)・Linux x86_64 (formatAll の doc の例は esbuild がエミュレーションで止まる既知の事情)。
  - 照合のイメージ `rstats-oracle-amd64:4.6.2` は TrialSize・WebPower 入りに更新済み (旧は `4.6.2-pre144`、値は不変を確認)。
  - 手元に残っているもの (消すかはユーザーに聞く): dev/ssize-1.44 (worktree `.claude/worktrees/ssize144`)、dev/na-1.43
    (worktree `.claude/worktrees/agent-aaacebacd74322d35`)、dev/mass-reports (メインのチェックアウト)、dev/na-guide14
    (worktree `.claude/worktrees/guide14`)。
- **ChatGPT への依頼 (ユーザーが送る)**: `experiments/na143-chatgpt-request.md` (na.interp の手順と、R の誤りの疑い 5 件の裏取り)。
答えは `-answer.md` に保存し、R で確かめてから D1444 と報告の判断に使う。

## 次にやること

1. 次の版は未定 (新しいセッションで範囲を決める)。候補は ROADMAP の「次の予定」: nlme の `gls`・`lme`、boot、mgcv の `gam`
   (順番は未定)、G*Power の全範囲 (ReactiveStat の次の目標)、car の `Anova` の glm への対応、survey の `svyglm` の負の二項 (D1418)。
2. ChatGPT の答えが来たら D1444 と報告の判断 (D1431・D1440・D1441・D1442・D1445・D1449)。
3. その後の候補: D1443 系列の端の NA、D1447・D1448 (重み 0 の行)、nlme・boot・mgcv など。

## ユーザーがすること (待ち)

- **MASS への報告 R071〜R076 の送付** (R076 = lda の行列の形の na.omit、2026-12-11 に足した。メール `experiments/mass-email-2026-12.txt` と添付 `.R` は 6 件) (宛先は MASS の保守者 Brian Ripley、DESCRIPTION のアドレス。6 件とも同じ宛先): 文面は
  `differences/reports/R071.md`〜`R075.md` の「The text to send」。R071 theta.ml が尤度の最大点から離れて警告なしで止まる、
  R072 theta.* が fit の prior weights を使わない、R073 theta.md が根のないとき 0、R074 `theta.ml(limit = 1)` のエラー、
  R075 0 < y < 1 の逸脱度。送ったら `node scripts/differences.mjs report submit R071 --on YYYY-MM-DD --channel email` (R071〜R076 の各件)。

## 残っている候補 (ROADMAP にも)

- nlme の `gls`・`lme`、boot、mgcv の `gam` (2026-12-04 の計画の残り、順番は未定)。car の `Anova` の glm への対応。survey の
  `svyglm` の負の二項 (D1418)。format の family の行を R のように `Negative Binomial(theta)` と書くか (推奨: 今のまま)。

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
