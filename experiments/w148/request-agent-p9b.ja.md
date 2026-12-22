# エージェントへの依頼文: P9b 日本語の API の訳 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: P9b 日本語の API (docs/ja/api) の訳

- ブランチ: `dev/w148-p9b` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/p9b/log.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p9b/`
- **外部の LLM を呼ぶ道具は使わない** (ユーザーの決定 2026-12-22): scripts/translate-api-ja.mjs は流さない。訳はあなたが書く ([ja-todo] の決まりは使わない)
- 計算のコードと src の TSDoc は変えない (英文に誤りを見つけたらログの「残り」に書くだけ)

**項目:**

1. `node scripts/api-ja-extract.mjs` で docs/ja/api/*.json の未訳と stale を作り (今は未訳 約 380・stale 約 180)、docs/ja/api/TRANSLATING.md と docs/ja/api-glossary.md
   (用語集) のとおりに訳す。⟦codeN⟧ の置き換え・{@link ...}・inline code・名前・Markdown の形・改行は英語のまま保つ。「fit」は「当てはめ」。
   括弧とコロンは半角、日本語と半角の間の空白は TRANSLATING.md のとおり
2. ファイルごとに区切ってコミットする (途中で止まっても残るように)。最後に `node scripts/api-ja-extract.mjs` の未訳・stale が 0、重複キー 0
3. 用語集にない語を決めたら docs/ja/api-glossary.md に足す
4. 試験: docs/ja/api に関係する試験 (`grep -l "docs/ja/api" test/*.ts` で探す) を流す。全体の試験は不要 (計算のコードを変えないため)
