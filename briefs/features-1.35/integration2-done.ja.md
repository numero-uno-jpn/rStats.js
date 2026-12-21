# 1.35.0 統合の仕上げ 2 (bootTTOST と 1.34.1 側の tsoutliers): 報告

作業ツリー `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/wt/integ` (ブランチ dev/features-1.35、土台 `c1d7b468` を確認)。
push・tag・Issue はしていない。サブエージェントは起こしていない。`git add -A` は使わずファイル名で add。一時ファイルは
`/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/integ2/` の下だけ。R・GPL のソースは読んでいない (デモの R のコードは公開の
関数を呼ぶだけ、p 値の手計算は oracle の `own.et` と同じ式)。判断はすべて推奨どおり (`briefs/features-1.35/to-confirm.ja.md`)。

## 1. したこと

1. **CHANGELOG** (`## Unreleased`、1.35.0): Added の仮説検定に `bootTTOST` を足した (TOSTER の boot_t_TOST、1・2 標本と対、
   stud・basic・perc の区間、同じ種で R と同じ再標本。p 値は各再標本をそれ自身の SE でスチューデント化する Efron-Tibshirani の
   統計量で、帰無仮説へずらした平均のまわりの分散を取る TOSTER と違い、TOSTER のは位置に依存すること。再標本・反復値・区間・
   t 検定は TOSTER と同じで p 値だけ違うこと)。前書きとデモの行の「21 個」を「22 個」に。
2. **差異 DB**: 報告 (`boottost-done.ja.md` 8 節) の案は 1 項目だったが、分類は内容で決める規則に従って 2 項目に分けた。
   - **D1082** (r-bug、verdict suspected): TOSTER の統計量 (分散が帰無仮説へずらした平均のまわり、1 標本・対で位置に依存、
     2 標本で観測の差に依存)。案の文に最小の例 (x8 を −5.5 ずらし限界を −0.5・0.5 にすると下側の限界の p 値が 0 から 0.02 に)
     を足した。basis は再現の数 (180/180、59/59、58/58、oracle 53 件) と位置をずらした oracle の 3 件。手順は外部の読み手の答え
     でも裏づくが、誤りという判断は私たちのものなので confirmed にはしていない。
   - **D1083** (design-choice): mu の扱い、`glass`・`rmCorrection` を TOSTER は受け取って無視すること (ラベルも g(av)・g(z) の
     まま)、0/0 の反復、R = 2・3。
   - **報告 R067** (TOSTER の作者へ、channel github、status `candidate`): `report new` で足し、`link D1082 R067`。summary に
     現象と最小の例 (`boot_t_TOST(x8, eqb = c(5, 6))`、`x8 + 10` と `c(15, 16)`、`x8 - 5.5` と `c(-0.5, 0.5)`、`set.seed(12)`、
     `R = 50`: 下側の限界の p 値が 0、0、0.02。各再標本自身の SE なら 3 つとも 0.02)、notes に出どころ。文面 (bugReport) は
     まだ作っていない (送るかどうかをユーザーが決めたら、別の LLM で文面 → `report draft` → `report repro`)。
   - レビューの記録 `differences/review/2026-12-03-claude-1.35b.txt` (D1082 の `-topic:r-version`、D1083 の
     `+topic:degenerate`。1.34.1 側で書き換えた D0972・D0989・D0990・D0962・D0968 も読み直したことを注記) を `review-apply`。
     `render`・`check` (ok: 1083 項目、67 報告)。
3. **README・README.ja.md** の「ほかの検定」の行に `bootTTOST`。**ROADMAP・ROADMAP.ja.md**: 状態の「21 個」を「22 個」、
   完了した分野の表の TOSTER に「ブートストラップの t」、「決めて含めていないもの」から boot_t_TOST を外し、`boot_log_TOST`
   (未着手) を残した。**llms.txt** に `boot_t_TOST` → `bootTTOST` の対応 (p 値が TOSTER と違うことも)。
   **docs/api-reference.md (英日)**: TOST の節がないので、「乱数」(Random numbers) の節に、再標本や並べ替えをする関数も同じ種で
   R と同じ乱数を引くこと、bootTTOST の再標本・反復値・区間が R と同じで p 値は違うこと (D1082) とコード例 2 行を足した。
4. **デモの例** `tost-boot` (tests タブ、`tost-log-wilcox` の次): 2 標本 (既存の例 equivalence-tost の LDL のデータ、eqb 5、
   R = 499、stud) と対 (血圧 10 対、eqb 4、R = 499、perc)。`setSeed(12)`・`setSeed(13)` と R の `set.seed(12)`・`set.seed(13)` を
   そろえた。R 側は TOSTER の値 (t、df、生の推定値・SE・区間、SMD の推定値・区間) と、p 値は同じ種で同じ再標本を引き直し
   各再標本自身の SE でスチューデント化して数えた値 (oracle の `own.et` と同じ式。TOSTER の p 値とは比べられないため)。
   21 個の値。題は既存の例の形 (「名前: 補足 (パッケージ: 関数。R での計算の仕方)」、版の番号なし)。`npm run demo:r`
   (`RSTATS_ORACLE_MEMORY=1200m`) で 473 件、既存 472 件の R の値は変わらず、新しい例の R の値は JS の値と一致 (p 値は完全一致、
   残りは相対 1e-14 以内)。`test/demo.test.ts` の `NOT_IN_DEMO_YET` を空にした。
5. **`briefs/features-1.35/to-confirm.ja.md`**: A4 (boot_t_TOST) を「実装済み、E4 と A15 を参照」に書き換え、A15 (TOSTER への
   報告 R067 を送るか) を足し、E2 の TOST 6 を書き換え、**E4** (bootTTOST の Choices 6〜11 を決めた内容・理由・別の選択肢・
   影響の表で)、**G5・G6** (差異 DB の案を 2 項目に分けたこと、デモの p 値を R で手計算したこと)、**H** (1.34.1 側の変更:
   H1 tsoutliers の季節性の強さの段階 (R の出力 42/42 で確認)、H2 R066 の取り下げ、H3 R036・R063 を確認済みに、
   H4 R064 の保留 (meta 9.0-0 で確かめてから)、H5 R065 を要望に) を足した。
6. **docs/r-functions.md の再生成**: 全体の試験 (1 回目) で `test/rIndexDoc.test.ts` が落ちた。1.34.1 側のコミット 9d6c7281 が
   tsoutliers の doc comment (季節性の強さの段階) を変えたのに索引を作り直していなかったため。`node scripts/r-index.mjs` (英・日)
   で作り直した (英だけ 1 行変わる。日本語の索引の説明は短い要約で変わらない)。**dev/check-1.35 (1.34.1) の枝も同じ状態なので、
   1.34.1 を公開する前にそちらでも作り直しが要る**。

## 2. 確認の結果

| 確認 | 結果 |
|---|---|
| `npx tsc --noEmit -p tsconfig.json` | エラー 0 |
| 全体の `npx vitest run` | 833 ファイルすべて通過、8884 件通過・34 件 skip・失敗 0 (287 s、3 回目)。1 回目は `test/rIndexDoc.test.ts` が落ちた (上の 6、直した)。2 回目は負荷 (load average 約 16) で `fuzz135-realdata` と `tdroc119Edge` の 2 件が 120 s の時間切れ (単独で流すと 47 件すべて通過、3 回目も通過) |
| `npm run test:browser` | 16 / 16 と 16 / 16、デモ 1507 / 1507 (「R との比較」を含む全件、ページのエラーなし) |
| `npx --yes typedoc@0.28.20 --emit none` | 警告 0 |
| `node scripts/api-ja-extract.mjs` | 10249 項目、未訳 0・stale 0 |
| `node scripts/option-keys.mjs --dry-run` | 0 changed files |
| `node scripts/r-index.mjs` (英・日) | 再生成 (英 1 行、上の 6) |
| `node scripts/differences.mjs check` | ok: 1083 項目、67 報告 |
| `node scripts/r-experiment-check.mjs` | 新しい .R (c1d7b468 で入った `experiments/reports135-tsoutliers-probe6.R` と `oracle/boottost.R`): probe6 は違反 0、boottost.R は 3 行目の `source` (oracle の共通の補助) だけ (bootTTOST の報告どおり。他の oracle と同じ形)。デモの R (`demo/examples.R`) の新しい例の行は違反 0 |
| `npm run demo:r` | 473 件、既存 472 件の R の値は変わらず |

## 3. 残ったもの

- `to-confirm.ja.md` の A15 (R067 を送るか) と E4 の Choices 6〜11 (ユーザーの確認待ち)、H4 の meta 9.0-0 での再現。
- `boot_log_TOST` は未着手 (ROADMAP に残した)。
- 公開のとき: CHANGELOG の `## 1.34.1 - unreleased` と `## Unreleased` に日付と版 (先の統合の報告と同じ)。

## 4. コミット

- `a409a1bc` CHANGELOG・README (英日)・ROADMAP (英日)・llms.txt・docs/api-reference (英日)
- `95990f5f` 差異 DB: D1082・D1083、報告の候補 R067、レビューの記録 `differences/review/2026-12-03-claude-1.35b.txt`、render の生成物
- `20bd57bc` デモの例 `tost-boot`、`demo/examples.R`・`demo/r-results.json`、`NOT_IN_DEMO_YET` を空に
- `8e811479` docs/r-functions.md の再生成 (tsoutliers の要約)
- この報告と `briefs/features-1.35/to-confirm.ja.md` (次のコミット)
