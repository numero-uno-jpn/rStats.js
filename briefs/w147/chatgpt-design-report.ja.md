# 1.47.0 監査・設計報告
## A 警告の多言語化
- inventory 365件: literal 189 (distinct 166)、template 88 (distinct 84)、variable 88 (37識別子)。
- variable 88件を全位置で分類。47件は伝播/汎用引数/条件/説明、41件はメッセージ値またはbuilder。
- 32識別子の定義元と44伝播経路を追跡。重複2組・NOT_CONVERGEDの4分岐・動的builderを特定。
- warnings/handlerは英語を維持し、format/print/toBlocksの表示境界で8 localeへ翻訳。未知/曖昧文は原文。
## B 論文の結果文
- 新規 report(result, options) はAPA 7のtext/markdown string、8 locale。
- HTest/ANOVA/lm-glm/MetaResult/Survdiff/Coxphを初版対象。複雑な混合・多変量は後続。
- 効果量はCohensDResult/AnovaEffectSizeTableを明示した場合のみ。推定・補完しない。
- pDigits 2/3、p<.001、leading zero、df/CI levelを結果の意味に応じて整形。Meta pooledと指数化modeは明示選択。
- CoxphResultにconfLevel保存欄を追加。英日golden testsと境界値試験を定義。
## C Studioの確認5件
- C1 GlmSummaryにfit由来のfamily/deviance/df/AIC/iterをコピーし、summary表示を完結。
- C2 timepointsを曲線×時点のest/var表にし、NaNは表示時だけNA。
- C3 MetaInfluenceResultに実際のkを追加し、k<2のtau²/tau/I²を"."表示。
- C4 forecastFromArimaがstats ArimaResultを直接受ける共通adapterを追加し、17桁参照と照合。
- C5 exponentiate auto/always/never。backtransfは互換alias、同時指定はエラー。
## Choices
- WA1別カタログ、WA2完全一致、WA3曖昧時原文、WA4 handler英語、WA5 8言語、WA6静的+runtime網羅、WA7 toBlocks locale対応。
- WB1 string API、WB2主要adapter、WB3効果量明示、WB4 APA桁規則、WB5 8 locale、WB6 pooled明示、WB7未知shapeエラー、WB8 markdown、WB9再推定なし、WB10 Cox CI level保存。
- WC1 fit欄コピー、WC2 shape維持/表示NA、WC3 f.kと"."、WC4 stats ARIMA対応、WC5 exponentiate mode、WC6 backtransf alias、WC7計算値不変。
## 実装の区切り: A+C4はwarning catalog/locale/coverageとtimeseries adapter。B+C1/C2/C3/C5はreport APIとmodel/format表示。共通index/families/option keys/localeの競合を避け編集順を固定。
## 未確認: 全Vitest/TSDoc例のcollector実行と8言語の専門校閲は未実施。B例文は合成fixture。C4の17桁値はrepo内固定print-referenceから転記し、実装後に許容誤差を確認する。
## クリーンルーム: R・Rパッケージ・GPLソースの閲覧、記憶による再現、引用は行っていない。参照は対象repoのTypeScript・文書・固定print出力と公開APA 7公式手引きに限定。関数名だけのウェブ検索は行わず、検索結果のソース抜粋は利用していない。
