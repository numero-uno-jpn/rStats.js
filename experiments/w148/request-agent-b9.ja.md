# エージェントへの依頼文: b9 rStats Studio の 1.47.0 への意見 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b9 rStats Studio の 1.47.0 への意見

- ブランチ: `dev/w148-b9` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b9/log.md、CHANGELOG の行は experiments/w148/b9/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b9/`
- 新しい差異の ID: 起動のときに書く
- Studio の文書: experiments/w148/studio/FEEDBACK_1.47.0.ja.md (写し)。ユーザーの決定 (2026-12-21): 3 つとも 1.48.0 に入れる、2 はデータフレームを渡す形

**項目:**

1. **grubbsTest の両側の p 値** (文書の 1): outliers の grubbs.test は two.sided = TRUE で片側の p が 0.5 を超えると両側の p を 0 に近づける
   (外れ値のない標本で p = 0: experiments/w148/studio/01-grubbs-two-sided.R)。R の誤りは真似ず、両側の p を min(1, 2 × 片側) にする。
   - type 10 のほか、two.sided を受けるすべての type (11・20) で R の出力を確かめる
   - 差異の DB に r-bug (確認済み) として記録し、outliers の保守者への報告の下書きを作る (`report new`・`report draft`・`report repro`)。
     **送らない** (送るのはユーザーが後日)
2. **cor・cov・covWt にデータフレームを渡せるように** (文書の 2): R の `cor(d)`・`cov(d)`・`cov.wt(d)` と同じ形。
   - 結果は既存の名前つきの行列 (src/models/aovTables.ts の `NamedMatrix`: rowNames・colNames・values) にする。
     `cor(d1, d2)` は行が d1 の列、列が d2 の列。今の `cor(行列)` の戻り値 (number[][]) は変えない
   - `cov2cor` は名前つきの行列を受けたら名前を保つ
   - 数でない列はエラー (R と同じ文か、R の出力を確かめる)。`use` (pairwise など)・method (spearman・kendall) もデータフレームで
   - `format()` が名前を見出しに使う (今 NamedMatrix をどう表示するかを確かめ、要るなら直す)
3. **netmeta の format() と exponentiate** (文書の 3): netmeta・netleague・netsplit の結果で `exponentiate` が効くように。
   R の netmeta の print・summary の `backtransf` (sm が比の指標のとき) の出力と照合する。対応しない結果では、黙って無視せずにエラーにする。
   metareg・metabias は比の尺度にする値がないので今のまま (それで正しいかを確かめて記録)

**しないこと:** Studio のリポジトリには触れない。
