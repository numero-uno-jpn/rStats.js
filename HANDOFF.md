# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態 (2026-12-11、セッション 73 の終わり)

- **公開済みの最新: 1.42.1** (main 4c0b0961、タグ v1.42.1、npm latest、公開後の確認済み)。その前の 1.42.0 (glm.nb) は
  87df143e。作業ブランチは archive/glmnb-1.42・archive/glm-1.42.1 に push 済み。
- **進行中: 1.43.0 = 欠損値の点検と修正 + `naAction` (na.exclude) の追加** (ユーザーの決定 2026-12-11)。
  - 独立エージェント 1 体が、作業ブランチ `dev/na-1.43` (4c0b0961 から、worktree `.claude/worktrees/agent-aaacebacd74322d35`、
    手元だけ) で段階ごとに作業し、段階の終わりに報告する。報告書は `briefs/na-143.ja.md`、仕様は `oracle/naaction-behaviour.md`、
    記録は `experiments/na1422-log.md`。
  - 段階 1 (予備調査と na.action の仕様) は済み。ユーザーの決定: 予備調査の Choice 1・2・3・5 は推奨どおり (NA と NaN はどちらも
    欠損で出力は NaN、群ラベルの null・undefined は欠損として除く、rma などの R の警告に対するエラーは設計のまま D1335、本番は
    全 7 part)、4 は na.exclude を入れる (よって 1.43.0)。仕様の Choice 1〜6 も推奨どおり (値は "omit"・"exclude"・"fail"、NaN で
    埋めるのは行ごとの出力と newdata なしの予測だけで `naResid` を公開、「k observations deleted」をすべての当てはめで、betareg も
    埋める、naiveBayes の既定は omit、式の形の検定に omit と fail)。
  - **段階 2 (実装: naAction と群ラベルの修正、R との照合の試験、帳簿、全体の試験) をエージェントが作業中**。その後: 段階 3
    (網羅の配列 `fuzz1351-na-<part>` の 7 part、約 8800 件 + naAction の要因、R は 1 回で 1〜2 時間) → 段階 4 (差異の DB・訳・
    手引き・CHANGELOG・公開)。
  - 予備調査で見つかった誤り: 群ラベルを配列で渡す形 (`kruskalTest(x, g)` など、`src/htest/groups.ts` を通る 35 関数) で
    `null`・`undefined` が 1 つの群になる (自由度が 1 多い)。段階 2 で直す。
- **私 (メインのセッション) の作業ブランチ `dev/mass-reports`** (origin/main から、手元だけ): R075 の下書き (37cc228f)、1.42.1 の
  公開の記録、この HANDOFF の整理。**1.43.0 の公開の前に `dev/na-1.43` へ cherry-pick する** (エージェントには HANDOFF と
  differences/ を触らせていないので衝突しない見込み)。

## 次にやること

1. 段階 2 の報告を待ち、点検する (試験の結果、仕様との違い、決めてもらう点)。点検では主張を軽く確かめる (コミット、全体の
   試験を自分でも流すなど)。
2. 段階 3・4 をエージェントに続けて任せる (SendMessage で同じエージェントに。新しく起こすと文脈の作り直しで token がかかる)。
3. 1.43.0 の公開 (下の「公開の手順」)。その前に `dev/mass-reports` を取り込む。

## ユーザーがすること (待ち)

- **MASS への報告 R071〜R075 の送付** (宛先は MASS の保守者 Brian Ripley、DESCRIPTION のアドレス。5 件とも同じ宛先): 文面は
  `differences/reports/R071.md`〜`R075.md` の「The text to send」。R071 theta.ml が尤度の最大点から離れて警告なしで止まる、
  R072 theta.* が fit の prior weights を使わない、R073 theta.md が根のないとき 0、R074 `theta.ml(limit = 1)` のエラー、
  R075 0 < y < 1 の逸脱度。送ったら `node scripts/differences.mjs report submit R071 --on YYYY-MM-DD --channel email` (各件)。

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
