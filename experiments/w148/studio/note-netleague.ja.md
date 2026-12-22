# rStats.js から rStats Studio へ: 1.48.0 の netleague の exponentiate (補足)

返事の 3 (netmeta の format() と exponentiate) に 1 点補足します。netleague の結果は文字の表 (リーグ表) なので、format() では指数変換
できません。1.48.0 では netleague 自身に選択肢 `exponentiate` を足しました: `netleague(fit, { exponentiate: "always" })` /
`"never"`。`format(netleague(fit), { exponentiate })` は、ほかの対応しない結果と同じくエラーになります。Studio では netleague の呼び出しに
渡してください。netmeta と netsplit は `format(fit, { exponentiate })` のままです。

もう 1 点: 1.48.0 の netmeta は選択肢 `sm` (OR・RR・HR・IRR・ROM など) を受けます。比の指標を `sm` に与えると、`exponentiate` を渡さないとき
(既定の "auto") も比の尺度で表示します (R の netmeta の `backtransf = TRUE` と同じ)。`sm` を与えなければ今までどおりです。
