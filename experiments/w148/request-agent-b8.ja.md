# エージェントへの依頼文: b8 数値・平滑・時系列・多変量 (1.48.0)

渡すもの: request-agent-template.ja.md の本文 + 下の「この塊」。ブランチ・土台のコミット・ID の始まりは起動のときに書き込む。

---

## この塊: b8 数値・平滑・時系列・多変量

- ブランチ: `dev/w148-b8` (worktree w148a、土台は dev/1.48 の先端: 起動のときに書く)
- 記録: experiments/w148/b8/log.md、CHANGELOG の行は experiments/w148/b8/changelog-lines.md
- 一時ファイル: `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/b8/`
- 新しい差異の ID: 起動のときに書く
- 範囲の決定: briefs/w147/completion-triage.ja.md (1.47.0 の見直しの表、ユーザーが推奨どおりに承認) の該当の行と、
  briefs/w147/completion-plan.ja.md の W8。差異の項目の本文は `node scripts/differences.mjs show <ID>`
- まず、何がもうあるかを確かめる (項目の一部は前の版で入っている可能性がある。あれば差異の項目を直すだけ)。
  experiments/w148/found.md にこの塊の項があれば、それも項目に入れる

**項目 (使い手に効く順):**

1. **見つかったもの** (experiments/w148/found.md の B8 の項): ocsbTest の lagMethod "AIC" で、共通の標本が作れない短い系列 (m = 4 で 10〜12 個)。
   forecast は当てはまる遅れだけで選ぶ。test/nsdiffsOcsbWarning148.test.ts の it.fails の 3 件が通るようにして it に戻す。
   D0804 (forecast の遅れの off-by-one は真似ない) は変えない
2. **D0934:** 多次元の fft、複数系列の spec.ar、KalmanLike の nit。複素の convolve・StructTS の複数系列・arima の tsSmooth の描画はしない
3. **D0921:** nlm の解析的なヘッセ行列の使い方、nlminb の step.min などの control、mle のベクトルの引数と update。print.level と複素係数はしない
4. **D0620:** deSolve の ode45 (Dormand–Prince)。lsoda はしない
5. **D0619:** numDeriv の grad・jacobian の side。複素ステップはしない
6. **D0911:** smooth.spline の keep.stuff と auxM
7. **D0944:** ppr の複数の応答 (ww)、rfree1way の offset、interpSpline の式
8. **D0816:** netmeasures の平均経路長と最小の並列性、supsmu の同じ x。描画はしない
9. **D0827:** plot.lm の 4 枚目と 6 枚目のデータ (/plot)
