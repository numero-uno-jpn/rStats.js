# 1.44.3: 独立レビューの続き (CSV の読み込み → 混合モデル → 回帰 → メタ分析) — 作業の記録

デバッグの段階の計画 (~/.claude/plans/fancy-fluttering-nova.md) の段階 3 の続き。HANDOFF の順に 1 分野ずつ、文脈のない
エージェント 1 体 (エージェントは起動しない・R と GPL のソースは読まない)。2 分野続けて確認済みの誤りが 0 なら止める。
作業ブランチ dev/review-1.44.3 (main 2730fd3a から、手元だけ)。

## 1. CSV の読み込み (2026-12-12、セッション 77)
- 範囲: src/io/delim.ts・encoding.ts・errors.ts・types.ts (約 1200 行。readTable・readCsv・readCsv2・readDelim・
  readDelim2・makeNames)。R の公開の出力との比較は許した (r-experiment-check.mjs を通してから docker の R 4.6.2)。
- 報告: experiments/review1443-csv.md
- ユーザーの追加の指示 (2026-12-12): 日本語に特有の要素 (UTF-8 だけでなく Shift_JIS、絵文字、半角カナなど) と、他の言語の
  既知のベストプラクティスも調べる。レビューのエージェントに追加の範囲として送った: CP932 の NEC 特殊文字・IBM 拡張、
  2 バイト目 0x5C (表・ソ・能・予)、¥ と \、～ と 〜・− と － の対応、先頭が ASCII だけの Shift_JIS、短く判定の曖昧な入力、
  半角カナ (濁点つき)、全角の数字・符号・空白の数値の列、全角カンマ、絵文字・サロゲートペア・ZWJ・異体字セレクタ・結合文字、
  NFC と NFD (macOS) の列名と水準、BOM (UTF-8・文字列の中・UTF-16 LE/BE の Excel の Unicode テキスト)、EUC-JP・
  ISO-2022-JP、Windows-1252/Latin-1、小数点のカンマと千の区切り、GBK・Big5・EUC-KR (はっきりしたメッセージを期待)。
