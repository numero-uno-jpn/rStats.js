# 1.35.0: 乱数の入力・実データで R と照合する (分野ごとの指示書)

計画 (2026-12-03、セッション 54、ユーザー承認済み): 1.34.0 までの照合は固定の例に偏っている。乱数で作った入力と
オプションの組み合わせ、R とパッケージの実データで照合の網を広げ、見つかった食い違いを仕分ける。新しい API は足さない。

## 必ず守ること (クリーンルーム)

- **R や GPL パッケージのソースを読まない。** Web・コンテナの中のファイル・関数名を打って本体を表示すること
  (`print(lm)`、`body`、`getAnywhere`、`:::` など) も含む。見てよいのは公開の関数を呼んだ出力とヘルプページ
  (`?lm`、`help(...)`) と論文だけ。R の内部の変数名を使わない。
- 実験のスクリプトは `node scripts/r-experiment-check.mjs <file>` を通ったものだけ流す (ファイルを読む・文字列で関数を
  呼ぶ・`match.fun` などは不可。`do.call(function(...) f(...), args)` の形なら通る)。
- **書き込んでよい場所は、依頼文で指定した自分の分野のファイルだけ。** src/、differences/、oracle/fuzz135.R、
  test/helpers/、ほかの分野のファイル、package.json などは変更しない。git は読み取り (`git log`・`git status`・`git diff`・`git show`) だけ使ってよい
  (commit・checkout・stash・reset などは使わない)。別の分野のエージェントが同じ作業ディレクトリで同時に動いている。
- サブエージェントを起こさない。
- 許容を緩めて食い違いを隠さない。期待値を手で書かない (値はすべて R の出力から)。

## 仕組み (検定の分野 `fuzz135-htest` が手本)

- 手本: `experiments/fuzz135-htest.R` (R の側)、`test/fuzz135-htest.test.ts` (rStats.js の側)、
  `test/helpers/fuzz.ts` (`checkFuzz`)、記録 `experiments/check135-fuzz-log.md` の「The design」と 1 節。
- R の側: 入力は R の `set.seed(<分野ごとの種>)` から作り、印字で正確に戻るように丸める (3 桁か整数)。1 件 =
  `{ fn, input, opts, r }`。`r` は `run(...)` の `{ value, warnings }` か `{ error, warnings }`、数は `num()` で
  "%.17g" の文字列。オプションは 1 つずつ確率 0.4 で省き (R の既定)、残りは値の候補から選ぶ。端のケースの種類
  (正規・裾が重い・歪んだ・同点が多い・0..3・1e8 付近・1e-8 付近・欠損) を入れる。1 分野で 1000〜3000 件、
  出力は数 MB 以内。実験を後から足すときはスクリプトの**末尾**に足す (前の件の番号と乱数列を変えない)。
- 流し方 (x86_64 の R、メモリの上限つき。同時に別の分野も流れているので 1 本ずつ):
  `docker run --rm --network none --memory 1200m --memory-swap 1200m --platform linux/amd64 --entrypoint Rscript -e LANGUAGE=en -e LC_ALL=C.UTF-8 -v "$PWD/experiments:/exp:ro" rstats-oracle-amd64:4.6.2 --vanilla /exp/fuzz135-<area>.R > experiments/fuzz135-<area>.json`
- 写し: `cp experiments/fuzz135-<area>.R oracle/_fuzz135-<area>.R` (checkFuzz が同一かを確かめる)。fixture
  (`test/fixtures/fuzz135.json`) は私が最後にまとめて作り直すので、作業中は
  `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-<area>.test.ts` で実験の出力を直接読む。
  `FUZZ_DUMP=<dir>` で食い違いの全件が `<dir>/fuzz135-<area>.json` に出る (dir は `$CLAUDE_JOB_DIR/tmp` など)。
- rStats.js の側: R の関数名ごとに呼び出しを 1 つ (`CALLS`)。R のオプション名は `a.b` → `aB` で自動に写る。
  結果のフィールドは R の側で記録した名前に合わせる。

## 食い違いの仕分け

どの食い違いも、次のどれかにして**既知の違い (`KNOWN`) か許容 (`options`・`map`) に理由つきで**書く。理由には差異の
データベースの項目 (`node scripts/differences.mjs list --fn <rStats.js の関数名>`、`show D0123`) を引く。

1. **差異 DB に既にある** (R の誤り・R の失敗・意図的な違い): その D 番号を理由に書く。
2. **R が不正確・R が失敗する・R の誤り (新しい)**: 設計した入力の実験 (`experiments/check135-<area>-probeN.R`、
   公開の関数の出力だけ) で確かめる。**1 つの細部に実験 2 回で決着しなければ深追いせず未解明として報告**。
   差異 DB には書かず、報告に英日の本文の案 (既存の項目の書式に合わせる) と分類と根拠を書く。試験の理由は
   「NEW-<area>-1: …」のように仮の番号で書く (私が D 番号に置き換える)。
3. **rStats.js の誤り**: src は直さない。最小の再現 (rStats.js の呼び出しと R の値)、どこが違うか、推定される原因
   (rStats.js のソースは読んでよい)、直し方の案を報告する。試験では仮の番号 BUG-<area>-1 で既知にしておく。
4. **試験の写し方の誤り** (フィールドの取り違えなど): 試験を直す。
5. **許容**: R の反復の止まり方などで説明できる小さな差は、その理由と大きさを書いて、そのフィールドだけ許容を
   設定する。全体の許容 (既定 1e-6) は緩めない。

## 報告 (`briefs/check-1.35/<area>-done.ja.md`)

- 作ったファイル、件数 (関数ごと)、流した時間、R の版とパッケージの版
- 食い違いの一覧 (上の 1〜5 の分類ごと、件数と代表例)
- 新しい差異の案 (英日の本文、分類、根拠、証拠のファイル)、rStats.js の誤りの報告
- 試行錯誤の記録: `experiments/check135-<area>-log.md` に時系列 (外れた試みも) で書く (検定の分野の
  `check135-fuzz-log.md` の 1 節の書き方)。
- 最後に `FUZZ_FROM_EXPERIMENTS=1 npx vitest run test/fuzz135-<area>.test.ts` が通ること、型検査
  (`npx tsc --noEmit -p tsconfig.json` で自分のファイルにエラーがないこと)。
