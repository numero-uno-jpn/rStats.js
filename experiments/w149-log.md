# 1.49.0 の記録

4 つの塊を手元のブランチで並行に作り、dev/w-1.49 に合わせた: experiments/usage-na、references、spec-locales、format-terms (それぞれに log.md)。

## 統合の後 (2026-12-23)

- 用語集 (origin/chatgpt/statistical-glossary) はマージせず、定義だけを点検して spec/rstats-cs/locales/terms/concepts.json に 110 件。私の読み直しで 2 件直した (rmaMv の dist は距離、有意水準の文)。
- cumulRmaMh の order の説明が変わったので、8 言語の文を locales.mjs の --export / --import で直した (新しい道具の最初の実地の使用)。
- 独立レビュー (文脈なしのエージェント、src・scripts・test の差分): 計算の誤りなし、format の 2 件。(1) `modes()` の frequency (出現回数) が「季節周期」になる → 時系列の結果だけに絞った。(2) 利用者の locale が元の名前だけ持つとき英語に落ちる → 見出しは元の名前を持ったまま、意味の鍵 `sense` を添える形に変えた。どちらも test/formatTerms.test.ts に。
- 全体の試験 Node 24: 14501 件通過・失敗 1 (test/unknownOptions: 生成された option の一覧が古い)。`option-keys.mjs --write` で直した。直さないと公開の `resolveText` が新しい欄 `sense` を拒むところだった。直した後は関係する試験だけ流した。
- Linux x86_64 (Node 24): 変えた所に関係する 18 ファイル 311 件すべて通過。
- 全体の試験 Node 22.24.0 (上の直しの後の a93158c93): 14488 件通過・51 skip・失敗 0。
