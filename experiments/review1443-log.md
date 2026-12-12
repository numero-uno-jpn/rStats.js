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
- 報告 (エージェント約 14 万 token): 確認済み 13 件 (高 5・中 4・低 4)、うち 9 件は R 4.6.2 の公開の出力と比較。日本語は CP932 の
  NEC 特殊文字・IBM 拡張・2 バイト目 0x5C・～ と －・先頭 2000 行が ASCII の Shift_JIS・半角カナ・BMP 外・ZWJ・異体字セレクタ・
  UTF-8 BOM (バイトと文字列) は正しい。
- **ユーザーの決定 (2026-12-12)**: (1) 数の前後の全角空白は今のまま削り、TSDoc と差異の DB に書く (上位互換)。(2) 全角の数字・
  符号は半角にして数値にする (上位互換。列のすべてが数として読めるときだけ、警告つき)。(3) NFC と NFD は値を変えず、形だけ
  違う同じ見た目の列名や水準があれば警告し、TSDoc に書く。
- 修正 (すべて test/io/review1443.test.ts、修正前のコードで 13 件とも落ち、修正後に通るのを確認):
  - C1: 引用符の中の CR・CRLF は "\n" (R)。C2: 閉じ引用符の後の空白は欄のもの (R 4.6.2: "x" ,1 は "x ")、stripWhite の
    ときだけ削る (1.36.0 の io136 の記録の「R は落とす」は R の出力と合わない。古い記録は書き換えない)。
  - C3: 前の空白 (空白・タブ) だけなら整数 (R)。C13: 整数の -0 は 0。C4: make.names の X は元の名前の先頭の文字で判定 (R)。
  - C5・C6: UTF-16 の BOM (FF FE・FE FF) を自動で判定、`encoding: "UTF-16"` は BOM に従う。C8: ISO-2022-JP のエスケープを
    判定。C7: EUC-JP の警告の文面。中国語・韓国語は推定せず、Shift_JIS・EUC-JP で読んだときの警告で encoding を案内。
  - C9: strict の誤りの行番号はデータの何行目か (見出し・skip・空行を数えない。experiments/review1443-c9-probe.R・.txt)。
  - C10: 空白の削りを線形に (trimBlanks)。C11: 短い UTF-8 で壊れたバイトが 2 つ以下・UTF-8 として日本語があるなら UTF-8
    (最初の規則は緩すぎて latin1 の .dta の Café を壊した → UTF-8 の場合に限った)。
  - ユーザーの決定: 全角空白は今のまま (C12、TSDoc と D1456 に)、全角の数字・符号・小数点・カンマは列のすべてが数になる
    ときだけ数に (警告)、NFC/NFD は元の名前と文字列の値で調べて警告 (make.names の後では結合文字が "." になり見つからない)。
- 差異の DB: D1456 (日本語の数)、D1457 (Unicode の形と文字コード)。readTable の TSDoc と日本語版 API の訳。台帳 CS1〜CS7。
- /io の試験 22 ファイル 1347 件と新しい 13 件が通った。

## 2. 混合モデル (データの経路) (2026-12-12)
- 混合モデルは約 1 万行あるので 2 つに分けた。まずデータの経路: lmer.ts・glmer.ts・mixedStructure.ts・glmerStructure.ts・
  glmerFamily.ts・mixedPredict.ts・mixedSimulate.ts (約 3800 行)。報告 experiments/review1443-mixed.md (エージェント約 16 万
  token): 確認済み 6 件 (高 3・中 2・低 1)。M1・M2・M3 と M5 の一部は R (lme4) の公開の出力と比較。
- 修正 (test/mixed1443.test.ts、修正前のコードで 6 件とも落ち、修正後に通るのを確認):
  - M1 (高): simulate で useU・reForm null に theta なしの newparams を渡すと Zb̂ を 2 回足した → 固定部分に η̂ をそのまま使うのは、
    下の近道 (newparams なし) と同じ条件のときだけ (lmer・glmer)。
  - M2 (高)・M5: simulate の reForm を正規表現で読み、列名の部分一致で選んでいた ((0 + x2 | g) が x も選ぶ。"~ 0" や因子の列は
    拒んだ) → predict の式の読み方 (selectTerms) を reFormColumns として公開し、simulate も使う。
  - M3 (高): glmer は重み・offset の欠けた行を、式の関数 (scale・poly・ns) の計算の前に落としていた → mixedStructure に
    dropMask (NaN の行を落とす印) を足し、計算の後にモデルフレームで落とす (R と同じ順。応答の欠けた行と同じ結果)。
    R の値 (fixef 1.321039183・2.470821052、予測) と一致を確認。
  - M4: newoffset の長さは、使う行の数 (モデルの変数から数えたもの) と比べる。M6: newdata の undefined は欠測。
