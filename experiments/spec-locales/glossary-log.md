# 概念の定義 (terms/concepts.json) の記録 (2026-12-23)

## 作ったもの
- `spec/rstats-cs/locales/terms/concepts.json` (英語だけ、110 件) と `schema/concepts.schema.json`。spec:validate に検査を追加。
- `locales.mjs --export` の各項目に `concepts` (語の意味) を添える。語がその関数の意味に当たればそれだけ、当たらず意味が
  複数ある語は全部、意味が 1 つの語は付けない。
- README・CONTRIBUTING (英日)、test/specLocales.test.ts (schema・id の重複・関数の実在・意味の選び方)。

## 元の用語集 (origin/chatgpt/statistical-glossary、248 件)
- 58 件を使った (定義は短く書き直し、複数を 1 件にまとめたものあり)。110 件のうち 64 件は元の用語集にない語で今回足した。
- 190 件を落とした:
  - 手法・検定・検出力計算の名前など、1 つの手法を指すもの: 115
  - 分布族・リンクの名前: 12
  - 訳す人に説明の要らない一般の統計語 (mean、variance、odds ratio、df など) と、誤訳の起きにくい結果の欄: 63
- 「今の src にない」を理由に落としたものはない (248 件の英語の表示語はすべて src にある。文字列の一致で見ただけ)。
  落とした 190 件の定義は点検していない。

## 直した定義 (元の用語集にあり、使った 58 件のうち)
- rank: 順位だけ → lm・qr などの結果の rank は行列の階数。2 つに分けた。
- frequency: 度数だけ → 度数・季節周期・周波数の 3 つ。
- mode (conditional modes) / scale / location / trend / error / period / treatment / order: 意味ごとに分けた。
- scale: 「残差やモデルの尺度母数」に加え、clm の尺度モデルと表示の scaling を分けた。
- effects: QR の effects と、固定・変量などのモデルの効果を分けた。
- H / H2: 「H2 は 1 以上」は誤り。rmaMh の H2 は QE/df で 1 未満になる (src/meta/rmaMh.ts:271)。H (metagen) だけ 1 以上。
- I2: 「rma() は百分率」→ 今の src では rmaMh・rmaGlmm が百分率、metagen・netmeta が比。
- deviation (loglin): 「deviation の値」→ 最後の周回の観測と当てはめの周辺の差の最大。
- binomCI の right: 「上側の区間、下端は 0」→ sides の left は下限だけ、right は上限だけ。

## 確かめられなかった・入れなかったもの
- 定義は src の欄名・TSDoc・フォームの英文と標準的な知識で見た。実装の式まで追ったのは H/H2・I2・deviation・sides・
  pseudoRSquared だけ。
- R の引数の意味に寄る説明 (kalmanSmooth の nit、rmaMv の dist) は短い一般的な説明にとどめた。
- 欄名の対応は全部の関数には当てはまらない (fields はその概念のどこかの関数の欄)。
- functions の一覧は代表で、その語が出る関数の全部ではない。
