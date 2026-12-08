# 依頼: `/format` の API リファレンスの日本語訳 (docs/ja/api/output.json の 20 件)

ブランチ `dev/format` に、新しい入口 `/format` (`format`・`print`・`toBlocks`・`localeJa` と型 4 つ) を足しました。その
TSDoc の訳をお願いします。

## 書いてよい場所

- `docs/ja/api/output.json` だけ。ほかのファイルは変えないでください。
- push の後に `git log -1` で HEAD を確かめてください。

## 決まり

- クリーンルーム: R・GPL のソースは読まない、開かない、検索しない。訳に要るのは TSDoc の英文と用語集だけです。
- 訳語は `docs/ja/api-glossary.md` に従う。人名は英字、「p 値」は p と値の間に空白、括弧とコロンは半角。
- 各項目の `"ja"` に訳を書き、`"en"`・`"hash"` は変えない。`⟦code1⟧` などはそのまま残す。`@example` の項目
  (`format#@example`・`localeJa#@example`) は `"⟦code1⟧"` のまま写す。
- 「Not an R function.」は、既存の訳と同じ「R の関数ではありません。」の形にする。

## 確かめ方

`node scripts/api-ja-extract.mjs` を流し、`output.json` の untranslated が 0、stale が 0 になること。
