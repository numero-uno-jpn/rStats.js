# エージェントへの依頼文: B10c d・p・q 関数の引数の使い回し (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: B10c d・p・q 関数の引数の使い回し

- ブランチ: `dev/w148-b10c` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b10c/log.md、CHANGELOG の行は experiments/w148/b10c/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b10c/`
- 新しい差異の ID: `differences.mjs add` が次の番号を振る
- ユーザーの決定 (2026-12-22): D0612 の残りの d・p・q 関数を入れる。r 関数の n をベクトルで渡すこと、Ahrens-Dieter は「対応しない」で閉じた
- 前の塊 B1 が r 関数 24 本の使い回しを入れた (experiments/w148/b1/log.md、fixture rrecycle)。同じ規則・同じ型 (`number | readonly number[] | Float64Array`) で

**項目:**

1. **d・p・q 関数の分布の引数の使い回し:** R の `pnorm(x, mean = c(0, 10), sd = c(1, 2, 3))` のように、x と分布の引数の長さが違うとき R と同じ規則で
   使い回す (最長の長さ、短いものを繰り返す、長さ 0 の扱い、log・lower.tail は使い回さない)。B1 の見込みでは 86 関数。**数だけの呼び出しと、今まで
   受けていた呼び出しの結果のビットを変えない** (共通の部品で包む形にし、分布ごとの計算の中は変えない)
2. 型と TSDoc (使い回しの規則を共通の 1 か所に書き、各関数からは参照する)
3. R との照合: 分布の族ごとに代表を 1 回ずつ (連続・離散・非心・多引数)、長さの違う組と長さ 0・1
