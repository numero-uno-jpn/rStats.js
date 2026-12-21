# A・C4 のレビュー (RA1〜RA4・RC4-1) の確認と直し方

別の会話の独立レビュー (`review-a-chatgpt.md`、元は chatgpt/w147-review-a の 53ee9564 = 再検証版) の所見を、Claude がこのブランチの
44e0d317 で確かめた結果と、直し方の決定です。直したら、それぞれに試験を足してください。

## 確認の結果と決定

- **RA1 (numeric-text が Inf も受ける): 直さない。** レビュー自身も撤回した (Williams の警告は、観測のない水準で `Inf` を含みうる)。
  設計書 6 節の「有限数の文法」からの意図した違いとして、報告に 1 行書いてください (コードの変更は不要)。
- **RA2 (日本語の表記): 直す。** 再現した (ja.ts 14〜18 行の `Guerrero法`・`Box-Coxパラメータ`・`alphaが`・`alpha=0.01に`・`1回`・`3回以上`)。
  さらに `src/format/warnings/ja.ts` は全角の括弧 `（ ）` を 54 か所で使っている (既存の `src/format/ja.ts` は全角 0・半角 142)。
  日本語の 305 件すべてを `docs/ja/api-glossary.md` の表記の規則にそろえる:
  - 半角の語・数・記号と日本語の間に空白を 1 つ (`Guerrero 法`、`Box-Cox パラメータ`、`alpha が`、`alpha = 0.01 に`)
  - 数字と助数詞の間にも空白 (`1 回`、`3 回以上`)
  - 括弧は半角 `( )`、内側に空白なし、前後に空白 (`パラメータ (lambda) の選択`)。文末の `)` の後の句点の前は空白なし
  - placeholder (`{…}`) の前後も同じ規則
  ほかの 6 言語は、それぞれの言語の通常の表記のまま (今回は変えない)。
- **RA3 (TSDoc の例を飛ばす): 直す。** 再現した。ts・js の fence のない `@example` が、internal の外に **9 個** あり、collector にも
  `test/warningTSDoc.test.ts` にも数えられていない (どちらも fence のある block だけを見る):
  `src/meta/rmaGlmm.ts:327`・`src/meta/ranktest.ts:43`・`src/meta/rmaMv.ts:972`・`src/meta/vcalc.ts:72`・`src/meta/rmaRobust.ts:100`・
  `src/meta/rmaMh.ts:329`・`src/meta/rmaMh.ts:442`・`src/models/naAction.ts:200`・`src/models/emmRma.ts:32` (行は TSDoc の始まり)。
  - この 9 個に ```` ```ts ```` の fence をつける (中身は変えない。実行できなければ報告に書く)。
  - collector と試験の両方で、ts・js の block を 1 つも持たない `@example` と、ほかの言語の block を、ファイルと行つきで失敗にする
    (除外が要るなら、理由つきの固定の一覧に入れたものだけを許す)。
- **RA4 (並列の Vitest で 1 つのファイルに追記): 直す、ただし単一 worker にはしない。** 全試験を 1 つの worker で流すと公開の前の確認が
  何倍も遅くなるので、並列のまま、worker ごとに別のファイル (`<出力>.<process.pid>.jsonl` など) に書き、collect-runtime.mjs が最後に
  集めて (source, message) の組で重複を除き、並べ替えて 1 つのファイルにする。照合は組の集合で行うので、順序は結果に効かない。
  設計書 6 節の「単一 worker・非並列」からの意図した違いとして報告に書いてください。
- **RC4-1 (17 桁の手本に広い許容差): 直さない、名前とコメントだけ直す。** 許容差 0.0051 は当てはめ (最尤の最適化の止まり方) の違いの
  ためで、予測の計算は既存の forecast の Arima の経路と共通 (そちらで照合済み)。手本の係数は 4 桁しかないので、係数を固定した厳しい
  照合はこの版ではしない。試験の名前を「17 桁の手本と一致」から「stats の arima の手本と当てはめの許容差の中で一致」の意味に直し、
  コメントに上の理由を書く。
