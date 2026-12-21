# F1b (デモ: 残りのフォーム) 完了報告

## 追加したフォーム (`demo/areaForms.js`、F1 と同じ仕組み。R と JS のコード、[実行] ボタン、JSON 付き)
- causal タブ (新規): `match` (match + matchWeights + balTab。CSV 入力: treat, score, 他の数値列はバランス表へ。estimand・caliper (0 = なし)・seed)。weightit・mediate・simSlopes は見送り (match は前後のバランスまで見せられて最も使われるため)
- timeseries タブ: `autoArima` (autoArima + forecast。ic・stepwise・h。選ばれたモデル、係数、予測と区間)
- models タブ: `nls` (自己開始モデルの式、nlsSummary、nlsPredict)、`rlm` (M/MM、rlmSummary、ロバスト重み)、`clm` (リンク 5 種、levels、clmSummary)
- 結果の表示は F1 の `tab`/`kv`/`warn` を再利用。`demo/i18n.js` に英日同じキー (forms.causal.*, forms.match/autoArima/nls/rlm/clm.desc, forms.hRange)、models と timeseries の紹介文も更新

## 試験
- `npm run build` 成功
- `node test/browser/demo.mjs` (ローカルビルド) 全体: 1507/1507 ok (全区分 ok。F1 が残した全体の再実行も確認)。途中で `CSV_MATCH` の初期化順の誤りで起動に失敗していたのを直した (定数を先頭へ移動)
- 追加した検査: 5 関数が既定値で結果とコードを出す・モーダルで実行できる、nls の Vm = 210.857、rlm の係数と重み 12 件、clm のリンクがコードに入る、存在しない応答列のエラー、autoArima が ARIMA(0,1,1) と予測 3 件、match の組と balTab、caliper がコードに入る
- `npx vitest run test/demo.test.ts test/demoPlots.test.ts`: 410/410
- 360 px の横スクロール検査は全タブ ok

## スクリーンショット
`/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/F1b/` の `{nls,rlm,clm,autoArima,match}-{1280-light,360-dark,ja-360-light}.png`

## 変更したファイル
`demo/areaForms.js`、`demo/i18n.js`、`test/browser/demo.mjs` のみ

## CHANGELOG 案
- demo: 因果推論 (match と balTab)、非線形回帰 (nls)、ロバスト回帰 (rlm)、順序応答 (clm)、autoArima と forecast のフォーム。

## 注意
- 作業中に他の担当の `npm run build` が dist を消すと試験が起動に失敗することがある (今回は私のバグだったが、同時実行時は注意)

## 追補 (日本語表示と数の桁)
- ラベル: F1 と F1b のすべてのフォームの入力ラベルを `forms.lbl.<英語のラベル>` のキーで i18n 化 (英日同じキー、言語切替で更新)。結果の見出し・行名・「key = 値」の語は `forms.w.<語>` で訳す (訳のない語、R の名前 (coef, Estimate, nRisk など) はそのまま)。日本語 360 px で全 21 関数のフォームの見えるテキストを走査し、ラテン文字が残るのは R の名前・ライブラリの返す文言 (multinom の警告、emmeans の "Confidence level used"、clm の収束メッセージ) のみ
- 数: フォームの表と文は R の print 風の有効数字 7 桁 (210.8572, 0.06257528)。JSON の木・コード・実行結果は全桁のまま。表は既存の `.table-wrap` で枠の中を横スクロール (360 px でページの横スクロールなしを確認)
- 見つかった不具合を直した: rma のフォームの係数が `[object Object]` と表示されていた (beta が行列オブジェクト)
- 試験: `node test/browser/demo.mjs` 単独で 1507/1507、vitest 410/410
- スクリーンショット (日本語 360 px、全フォーム): `/Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/F1b/ja-<関数>-360.png` (21 枚。nls と survfit は目で確認。表の横スクロールは枠内)
