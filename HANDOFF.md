# 引継ぎ: rStats.js

この文書は「今の状態・次にやること・作業の手順」だけを置く。過去の版ごとの詳しい記録 (0.x〜1.42.1、セッション 73 まで)
は [briefs/handoff/HANDOFF-until-1.42.1.md](briefs/handoff/HANDOFF-until-1.42.1.md) にそのまま残してある (調べるときは
grep で節を探し、全体を読まない)。版の中身は CHANGELOG.md、R との違いは differences/ (docs/differences-from-r.md)、計画は
ROADMAP.md、作業の細かい記録は experiments/*-log.md。

## 今の状態 (2026-12-12、セッション 79: デバッグの段階、1.44.2 公開済み、1.44.3 公開済み)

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

**1.44.3 (独立レビューの続き) は作業ブランチ dev/review-1.44.3 (手元だけ) で作業中**。記録は
experiments/review1443-log.md (まずここを読む)。済んだもの (すべてコミット済み・試験つき):
- CSV の読み込み: 確認済み 13 件を修正 (test/io/review1443.test.ts)。ユーザーの決定: 全角空白は削る (文書に)、全角の数字・符号は
  列のすべてが数になるとき数に (警告)、NFC/NFD は別のまま警告。D1456・D1457、台帳 CS1〜CS7。
- 混合モデルのデータの経路: 6 件を修正 (test/mixed1443.test.ts)。台帳 MX1〜MX4。
- 混合モデルの推測の側: 5 件を修正 (M2 は R が一様でないので取り下げ)。台帳 MX5・MX6。
- 全体の試験: CSV と混合 (データの経路) の後の HEAD 0b70ee11 で通過 (推測の側の修正の後は関係する 39 ファイルだけ)。

- 推測の側の M1 (高): **修正済み (セッション 78、be2ff8b9)**。lmerTest の「含まれる」は各項の符号 1 (対比で符号化) の変数
  だけで判定する。設計した 22 式 (factors・anova・show_tests の公開の出力) で見つけ、別の 30 式 (clm 6 式を含む) で確かめた
  (review1443-log.md の 4 節、仕様 oracle/lmertest-behaviour.md の 2 節)。clmAnova も同時に直った。台帳 MX7。
  全体の試験: Node 24 は通過 (1089 ファイル)、Node 22 も既知の precleanroomBits の 4 件だけ。Linux は未実施 (公開前に)。

- 回帰の前半 (rq・nls・rlm・glmNb・betareg・tobit・multinom): 7 件を修正 (bd8936f6、test/regression1443.test.ts)。台帳 RG1〜RG5、D1458。

- 回帰の後半 (clm・polr・gee・glmnet・aovTables・loglin・bradleyterry・mle): 12 件 + 推定 2 件を修正 (f9a1ea77、
  test/regression1443b.test.ts)。台帳 RG6〜RG12、D1459。全体の試験 Node 24 通過・Node 22 は既知の 4 件だけ。

- メタ分析 (src/models/metaAnalysis.ts と src/meta/): 確認済み 13 件・推定 1 件 (K1〜K14) を**修正済み** (セッション 79、
  修正はエージェント、test/meta1443.test.ts 30 件、台帳 MT1〜MT9、D1460。review1443-log.md の 8 節)。全体の試験 Node 24
  通過・Node 22 は既知の 4 件だけ。K7 で足した regtest の predictor の 3 値は網羅の todo に (R との照合は試験で済み)。
  format の metagen に「統合区間の水準」の 1 行が増えた。

- 検定 (前半: t・wilcox・var・ks・正規性・ansari・Brunner-Munzel・oneway・aov・順位・Levene・相関・式・群): 5 件を修正
  (test/tests1443.test.ts、台帳 TS1〜TS4、D1461、review1443-log.md の 9 節)。全体の試験 Node 24 通過・Node 22 は既知の 4 件だけ。

- 検定 (表と割合): 5 件を修正 (test/tests1443b.test.ts (heavy)、台帳 TS5〜TS9、D1462・D1463、review1443-log.md の 10 節)。
  fisherTest の r×c の上限はユーザーの決定で「落ちないことだけ守る」= 2e8 手順 (約 2.5 GB・18 秒)。

- 検定 (多重比較・pAdjust・free1way・grubbs・効果量): 6 件を修正 (test/tests1443c.test.ts、台帳 TS10・TS11、
  review1443-log.md の 11 節。残りの小さな端もそこに)。

- 検定 (ROC と診断の検定): 6 件を修正 (test/tests1443d.test.ts、台帳 TS12〜TS15、D1464・D1465、review1443-log.md の 12 節)。

- 検定 (サンプルサイズと検出力): 8 件を修正 (test/tests1443e.test.ts、台帳 TS16〜TS20、D1466〜D1468、review1443-log.md の 13 節)。

- 検定 (同等性・一致・mcreg ほか): 7 件を修正 (test/tests1443f.test.ts、台帳 TS21〜TS24、D1469・D1470、review1443-log.md の 14 節)。
  **これで検定 (src/htest) の 6 部分すべてのレビューと修正が済んだ** (6 部分で計 37 件)。

- **残りの分野 (記述・多変量・時系列・因果・平滑化・描画・分布・乱数・数値・最適化・線形代数・特殊関数) は GLM-5.3 Flash に
  外注** (ユーザーの決定 2026-12-13、Claude の token の節約。モデルは z-ai/glm-5.3-flash だけ)。レビュー scripts/glm-review.mjs、
  修正 scripts/glm-fix.mjs、私の点検 experiments/review1443-glm-triage.md (GLM の「確認」の約 3 割は偽の警報)。
  修正 33 件 (台帳 GL1〜GL9)、保留 7 件 (triage の末尾)。review1443-log.md の 15 節。

- **null の選択肢は中心でエラー** (ユーザーの決定 2026-12-13): checkOptions と生成される src/internal/nullableOptions.ts
  (scripts/option-keys.mjs --write)。分布・乱数の母数は NaN のまま。新しい選択肢で null を自分で扱うなら HANDLED_ELSEWHERE か
  briefs/debug/null-handled.json に。契約の監査の性質 option-null で確かめる (CONTRACT_ONLY=option-null node scripts/contract-run.mjs)。
  review1443-log.md の 16 節。

**1.44.3 を 2026-12-13 に公開**: main 85d67be8 (作業ブランチ dev/review-1.44.3 の bd123d18 を 1 コミットに)、CI 緑 (Node 24・22・
browser)、タグ v1.44.3、npm 承認済み (staged fa7678e0)。main とタグの push はユーザーが `!` で。公開後の確認: npm の latest
1.44.3、jsDelivr の入口 19・公開版がたどる chunk 78 すべて 200 (手元の dist の参照で 1 件 404 に見えたのは手元のビルドが古いため)、
Pages の API 英日 1.44.3、公開中のデモ (playwright: v1.44.3、退避なし、エラー 0。1 回目は 503 で一時的)。
**次の版は未定** (候補: 保留の件 experiments/review1443-glm-triage.md、GLM が失敗した timeseries2・special1、網羅の試験の写し方が
null を落とす 77 組の整理)。手元の dev/review-1.44.3 を archive に push するか・消すかはユーザーに聞く。

**1.44.3 の公開の準備 (2026-12-13、ユーザーの決定「公開の準備に進む」)**: Linux の試験 (このブランチの試験 35 ファイル:
fisherTest の上限 2e8 が docker で SIGKILL → 1e8 に下げた。エミュレーションでは U1 の試験が 120 秒の時間切れ、CI の実機なら
約 10 秒の見込み)、独立コードレビューは GLM-5.3 Flash (ユーザーの決定) で main からの src の差分 8 まとまり: 確認 9 件、本物 0。
版上げ・CHANGELOG・各種の検査・全体の試験 (Node 24 通過、Node 22 は既知の 4 件) 済み。次: main に 1 コミット → CI → タグ → npm。

**ユーザーの決定 (2026-12-12): 1.44.3 はまだ公開せず、レビューを続ける**。検定 (src/htest、約 3 万行) は分けて進める:
前半済み → 表と割合済み → 多重比較ほか済み → ROC 済み →
サンプルサイズと検出力済み → 同等性・一致・mcreg ほか済み。次の分野はユーザーと決める (未レビュー: 時系列・記述・分布・多変量・平滑化・因果・数値計算・線形代数・特殊関数・乱数・描画など)。進め方はメタ分析・検定 (前半) と同じ (レビュー 1 体 → 私が再現 →
修正 1 体 → 私が差分を読み全体の試験・台帳・コミット)。公開前に Linux の試験と独立コードレビュー (main からの src の差分全体) を。

**1.44.2 を 2026-12-12 に公開** (読みやすい出力のデバッグの版、記録は experiments/format1442-log.md)。main 63c2fee4、タグ
v1.44.2、npm 承認済み (staged a06dc655)。CI は Node 22 の「pairs by 320 groups」が 61.6 秒で時間切れ (前回 37 秒、同じ実行の
Node 24 は 36 秒: 機械の揺れ) → 落ちたジョブだけやり直して緑。公開後の確認: npm の latest 1.44.2、jsDelivr の dist 97
ファイル (入口 19・chunk 78) すべて 200、Pages の API 英日 1.44.2、公開中のデモ (playwright: v1.44.2 を jsDelivr から、
退避なし、エラー 0)。作業ブランチ dev/format-1.44.2 は手元だけ (archive に push するか・消すかはユーザーに聞く)。
- 中身: 利用者のデータの列名をそのまま (src/internal/dataMark.ts の印)、辞書の欠け 約 470 を 8 言語に (常設の試験
  test/formatDictionaries.test.ts、許す一覧 test/fixtures/format-untranslated.json)、Jev (a) 3535 件・(b) 505 件、
  /format の独立レビュー 18 件と差分のレビュー 8 件をすべて修正 (test/format1442.test.ts)、台帳 FM1〜FM15。
- R018 は据え置き (ユーザーの決定)。反例 x = (1, 2, 2, 4)、y = (2, 3, 5, 5) を D0079 に。**ユーザーが PR#19404 に続きの
  コメントを送付済み (2026-12-12)、保守者の返事待ち**。ChatGPT の裏取り (experiments/r018-144/chatgpt-answer.md) も
  同じ結論 (端が最初・最後の差の外の裾が達成水準に入らない)。返事が来たら `differences.mjs report reply R018` で記録。
- 迷う訳の一覧 (外部の確認): experiments/format1442-translations-to-check.md。

次 (1.44.3 以降): 独立レビューを CSV の読み込み → 混合モデル → 回帰の各関数 → メタ分析の順に (2 分野続けて確認済みの
誤りが 0 なら止める)。依頼文は briefs/debug/review-prompt.md。注意: 時間の試験 (debug144-emmeans の 320 群、60 秒) は
CI の Node 22 で揺れる。また落ちたら制限を見直す。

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
