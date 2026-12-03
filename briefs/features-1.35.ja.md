# 1.35.0: ROADMAP の「決めて含めていないもの」4 分野 (分野ごとの指示書)

計画 (2026-12-03、セッション 54、ユーザー承認済み): 1.35.0 は ROADMAP.ja.md の「決めて含めていないもの」のうち、emmeans・
混合モデル・metafor・診断/生存/検出力の 4 分野をまとめて 1 回で公開する。中では分野ごとに進め、Choices の確認と端のケースの
点検をして区切りのコミットを積む。土台は 1.34.1 の準備が済んだ `e0bd8b01` (ブランチ dev/check-1.35)。

**ユーザーは離席中 (2026-12-03 夕方から)。判断が要る所は推奨の方法で決めて進め、挙動の文書の Choices に「推奨どおりに決めた
(ユーザーの確認待ち)」と書いておく。** 公開・push・Issue はしない。

## 必ず守ること

- **クリーンルーム**: R や GPL パッケージのソースを読まない (Web、コンテナの中のファイル、関数名を打って本体を表示する、
  body/deparse/getAnywhere/`:::` も不可。ヘルプは `print(help(topic, package = "pkg", help_type = "text"))` を
  `node scripts/r-experiment-check.mjs` を通したスクリプトで流して読む)。見てよいのは公開関数の出力・ヘルプ・論文 (公開の式)
  と rStats.js 自身のソース。R の内部の変数名を使わない。R の誤りは模倣せず、正しい式で実装し、違いを報告に書く。
- R は `rstats-oracle-amd64:4.6.2` で `--network none --memory 1200m` (流し方は scripts/oracle.sh と
  briefs/check-1.35.ja.md)。もう 1 体のエージェントの R も同時に動くので、重い実験は小さく分ける。
- **作業は自分の作業ツリーだけで** (依頼文で指定)。コミットは自分のブランチにだけしてよい (区切りごと)。push・tag・
  checkout で別のブランチへ移ること・stash は禁止。サブエージェントは起こさない。一時ファイルは依頼文で指定した場所だけ。
- 差異 DB (differences/)、CHANGELOG、README の表、ROADMAP は**変えない** (統合のときに私がまとめて書く)。代わりに報告に
  英日の本文の案を書く。デモの例は作らず、新しい export を `test/demo.test.ts` の `NOT_IN_DEMO_YET` に足す (統合で私が作る)。
- 許容を緩めて食い違いを隠さない。期待値を手で書かない (R の出力から)。

## 進め方 (これまでの版と同じ)

1. 既存の挙動の文書 (oracle/*-behaviour.md) の除外の理由と、関係する差異 DB の項目 (`node scripts/differences.mjs list --fn ...`)
   を読む。
2. R の実験 (公開の関数とヘルプと論文だけ) → `experiments/feat135-<area>-*.R` と `.json`、記録
   `experiments/feat135-<area>-log.md` に時系列 (外れた試みも)。
3. 挙動の文書に 1.35.0 の節を足し、Choices (選択肢と推奨) を書く。**推奨どおりに決めて進める。**
4. oracle (`oracle/<name>.R` → `test/fixtures/<name>.json`、`sh scripts/oracle.sh <name>`) と試験 (`test/<name>.test.ts`)。
5. 実装。新しい export には TSDoc (`@example` と、R の対応を書く決まった 1 文。CONTRIBUTING.md)、未知のオプションの検査
   (`node scripts/option-keys.mjs --write`)、`test/comparisons.json` の台帳への追記、日本語 API の訳 (docs/ja/api/、手順は
   docs/ja/api/TRANSLATING.md と用語集 docs/ja/api-glossary.md)。
6. **端のケースの包括的な点検** (公開した関数を 1 つずつ、すべての軸で): 尺度 (1e±150・1e±300)、大きな共通の値、重み (0・
   1e±200)、欠測、同点、分離、退化した群 (1 つ・全部同じ)、大きな n・多数の水準、速さ。R と照合し、R が崩れる所は不変性で。
   乱数の入力の照合 (test/helpers/fuzz.ts の checkFuzz) も使える (実験は `experiments/feat135-<area>-fuzz.R`、fixture は
   自分の oracle の中に入れる。`oracle/_fuzz135-*` の名前は使わない: fuzz135 の fixture に混ざるため)。
7. 確認: `npx tsc --noEmit -p tsconfig.json`、全体の `npx vitest run`、`npx --yes typedoc@0.28.20 --emit none` (警告 0)、
   `node scripts/api-ja-extract.mjs` (未訳・stale 0)。

## 報告 (`briefs/features-1.35/<area>-done.ja.md`、自分の作業ツリーの中)

足した関数・オプション、Choices と決め方、R との照合の結果、端の点検の一覧 (点検済みと未点検を分けて正直に)、残ったもの、
差異 DB の英日の本文の案、CHANGELOG (英語の箇条書き) と README・ROADMAP の更新の案、コミットの一覧。
