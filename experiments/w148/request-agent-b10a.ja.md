# エージェントへの依頼文: B10a 混合の 2 件と R018 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: B10a 混合の 2 件と R018

- ブランチ: `dev/w148-b10a` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b10a/log.md、CHANGELOG の行は experiments/w148/b10a/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b10a/`
- 新しい差異の ID: `differences.mjs add` が次の番号を振る
- ユーザーの決定 (2026-12-22): 1.48.0 の残りはこの塊と B10b〜B10d だけ。ほかの残りは「対応しない」で閉じた (触らない)

**項目:**

1. **glmer が極端な応答や重みで終わらない** (UNRESOLVED-B3b-1、experiments/w148/b3b/log.md の「残り」): 応答が中央値の 100 倍、重み 1e8 の
   glmer で PIRLS か最小化が終わらない (inverse.gaussian の sqrt・log、gaussian の sqrt・logit、Gamma の cloglog・logit)。lme4 の結果 (当てはまる・
   警告・エラー) と比べ、rStats.js が当てはまるか、はっきりしたエラーで止まるようにする
2. **confintLmer の sig01 のプロファイルの下限** (experiments/w148/found.md の A2 の項、experiments/w148/b3/02-lmer-weights-downstream.R の fit `fo`):
   R 0.1387、rStats.js 0.1153。両方の端で sig01 を固定した当て直しの逸脱度を計算し、どちらが qchisq(0.95, 1) の端か決める。rStats.js が誤りなら直し、
   R が誤りなら差異の DB に記録する
3. **R018: wilcox.test の同順位のある正確な区間を R-devel に合わせる** (found.md の B2 の R018 の項): 外部の読み手の説明 experiments/w148/c2/answer.md
   (言葉の説明なので、使う前に R の出力で確かめる。ソースへのリンクは開かない) を、R-devel のイメージ rstats-rdevel-src-arm64 (r91121。**arm64 なので
   `--platform linux/amd64` を付けずに流す**) の出力で確かめる。A1 の 126 例 (experiments/w148/a1/12-r018-rdevel.R、c19-r018-compare-out.txt) で
   R-devel と一致させ、D0079 と報告 R018 の記録を直す (`report set` で状態だけ。送らない)
