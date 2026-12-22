# エージェントへの依頼文: B10d 時系列の誤りに近い件 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミットは起動のときに書き込む。

---

## この塊: B10d 時系列の誤りに近い件 (forecast)

- ブランチ: `dev/w148-b10d` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b10d/log.md、CHANGELOG の行は experiments/w148/b10d/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b10d/`
- 新しい差異の ID: `differences.mjs add` が次の番号を振る
- ユーザーの決定 (2026-12-22): 元の B8 の 9 項目 (多次元の fft・nlm・ode45・numDeriv の side・smooth.spline・ppr・netmeasures・plot.lm など) は
  「対応しない」で閉じた (触らない)。この塊は experiments/w148/found.md の時系列の項だけ
- forecast は 9.1.0 (イメージ rstats-oracle-amd64:4.6.2-w147b)

**項目 (found.md の「B8 (time series): ocsbTest's lag selection on short series」と「B8, from A1's rest」):**

1. **ocsbTest の短い系列:** lagMethod "AIC" で共通の標本が作れない短い系列 (m = 4 で 10〜13 個)。forecast 9.1.0 の、当てはまらない遅れの候補の扱いを
   R の出力から決める。test/nsdiffsOcsbWarning148.test.ts の it.fails の 3 件を通るようにして it に戻す。D0804 は変えない
2. **ets AAN で alpha を固定したときの止まり** (-53.74 に対し R -52.81、欠測なしでも: experiments/w148/a1/c04b-ets-na-at.mts、test/etsMissing.test.ts の注記):
   rStats.js の誤りの可能性が高い。直す
3. **stlm の季節の etsModel:** "AAA" がエラー、"ZZZ" が黙って季節なし。R は警告して季節を落とす (experiments/w148/a1/c08-stlm-seasonal-model.mts)。R に合わせる
4. **1 つの値の autoArima:** rStats.js は "Not enough data to proceed."、R の auto.arima(5) は当てはまる (experiments/w148/a1/04-forecast-messages.txt)。R に合わせる
5. ca の mjca(lambda = "adjusted") が 09 の 3 変数の表で R は "non-conformable arguments" で止まり rStats.js は値を返す: 差異の DB に記録するだけ
