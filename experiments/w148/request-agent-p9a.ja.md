# エージェントへの依頼文: P9a CHANGELOG・警告のカタログ・rStats-CS の契約 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: P9a 公開の前の文書 (CHANGELOG・警告の 8 言語のカタログ・rStats-CS の契約)

- ブランチ: `dev/w148-p9a` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/p9a/log.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/p9a/`
- 1.48.0 の機能の塊はすべて取り込み済み (B9・B3・B3b・B4・B7・B5・B2・B6・B1・B10a〜B10d)。この塊では計算のコードを変えない (見つけた誤りはログの「残り」に書くだけ)
- **外部の LLM を呼ぶ道具は使わない** (ユーザーの決定 2026-12-22): scripts/translate-api-ja.mjs・translate-ja-todo.mjs・rstats-cs/llm-fill.mjs・
  rstats-cs/fill-warning-when.mjs・glm-review.mjs は流さない。訳と説明はあなたが書く。この塊では日本語・ほかの 6 言語も書いてよい ([ja-todo] の決まりは使わない)

**項目:**

1. **CHANGELOG の 1.48.0 の節** (CHANGELOG.md の先頭、見出しは `## 1.48.0 - 2026-12-23`。日付は公開のときに Claude が直す):
   - 材料: experiments/w148/{a0,a1,b9,b3,b3b,b4,b7,b5,b2,b6,b1,b10a,b10b,b10c,b10d,p9}/changelog-lines.md と、experiments/w148-log.md のユーザーの決定
     (1.48.0 の残りを絞って、ほかは「対応しない」で閉じたこと)
   - 1.47.0 の節と同じ形: 前書きの段落 (この版が何か、計画 briefs/w148/plan.ja.md、記録 experiments/w148-log.md)、### Added・### Changed・### Fixed・
     ### Differences from R and the comparisons・### Repository (not in the npm package)。同じ関数の行はまとめ、塊の名前 (B3 など) は本文に出さない。
     差異の ID は今の書き方のとおり括弧で
   - 独立レビューの一文は空けておく (Claude が後で書く)
2. **警告の 8 言語のカタログ:** 各 changelog-lines.md の「Warnings」の節の新しい警告 (約 15 種類) を、src/format/warningCatalog.ts と src/format/warnings/{en,ja,zh,ko,es,de,fr,pt}.ts
   (今の項目と同じ形: ID・型・置き換えの部分) に入れる。A1 の節にある、英語の文が forecast 9.1.0 の文に変わった 10 項目は、ほかの 7 言語の訳が新しい英語に合っているか
   確かめて直す。警告の `when` (出る条件) と rStats-CS の契約の警告の欄も合わせる (1.47.0 の W0・W5 の形、experiments/w147-log.md を grep)。
   最後に `npm run warning:audit` (ビルド + 全体の試験 + 収集、約 15 分、後ろで) を流し、訳のない警告が 0 になるまで足す
3. **rStats-CS の契約:** `npm run spec:scaffold` で新しい関数と変わった引数・結果の欄の契約を作り直し、`pending` の欄 (判断の要る説明・制約・表示の条件・
   エラーの条件) をあなたが埋める (llm-fill は使わない)。`npm run spec:validate` の不一致を 0 にする (今は 194: 新しい関数 14 個の契約がないなど)
4. 試験: 変えたファイルに関係する試験 (formatDictionaries・warnings・spec の試験) と、最後に全体の試験を 1 回
