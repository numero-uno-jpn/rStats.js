# rStats-CS A3/A4 pilot: three models on the same 20 functions

Cells of claim kinds: verified / refuted / unverifiable (labels and choices: mechanical checks only).

| model | ok | parse fail (tries) | truncated | label | choice | constraint | applies | error | details | constraint-none | error: threw another | constraint refuted by a valid value throwing | rejected items | tokens in/out (reasoning) | cost USD | fill wall s | verify wall s |
|---|---:|---:|---:|---|---|---|---|---|---|---|---:|---:|---:|---|---:|---:|---:|
| z-ai/glm-5.3-flash | 20/20 | 0 (1) | 0 | 118/0/0 | 52/0/0 | 9/3/6 | 3/0/76 | 45/2/12 | 0/0/20 | 0/0/89 | 10 | 0 | 1 | 48740/28627 (10652) | 0.0114 | 51 | 9 |
| deepseek/deepseek-v4.1-flash-1214 | 20/20 | 0 (0) | 0 | 118/0/0 | 52/0/0 | 11/1/7 | 6/1/73 | 46/1/8 | 0/0/20 | 0/0/99 | 6 | 0 | 0 | 46665/85581 (68668) | 0.0241 | 118 | 9 |
| anthropic/claude-haiku-5.5 | 20/20 | 0 (0) | 0 | 118/0/0 | 52/0/0 | 11/1/8 | 6/0/74 | 49/0/8 | 0/0/20 | 0/0/98 | 3 | 0 | 0 | 64088/63442 (36247) | 0.0361 | 85 | 9 |

## Label pairs (10 per model, seed 145)

### z-ai/glm-5.3-flash

| function | control | en | ja |
|---|---|---|---|
| betaregConfint | fit | Fitted model | 当てはめ結果 |
| discomb | seTE | Standard errors | 標準誤差 |
| emmeans | options.adjust | Multiplicity adjustment | 多重性の調整 |
| emmeans | options.multName | Multivariate factor name | 多変量の因子の名前 |
| emmeans | options.nuisance | Nuisance factors | 除く因子 |
| glmResiduals | type | Residual type | 残差の種類 |
| kalmanLike | options.nit | Initialization mode | 初期化モード |
| mvrnorm | options.tol | Positive-definiteness tolerance | 正定値性の許容値 |
| pairs | options.reverse | Reverse order | 順序を逆にする |
| timeROCConfint | fit | Fitted timeROC model | timeROC の適合結果 |

### deepseek/deepseek-v4.1-flash-1214

| function | control | en | ja |
|---|---|---|---|
| betaregConfint | fit | Beta regression fit | ベータ回帰の当てはめ |
| discomb | seTE | Standard errors | 標準誤差 |
| emmeans | options.adjust | Multiplicity adjustment | 多重性の調整 |
| emmeans | options.multName | Multivariate factor name | 多変量因子名 |
| emmeans | options.nuisance | Nuisance factors | 除外因子 |
| glmResiduals | type | Residual type | 残差の種類 |
| kalmanLike | options.nit | Prediction mode | 予測モード |
| mvrnorm | options.tol | Tolerance | 許容値 |
| pairs | options.reverse | Reverse differences | 差の順序を逆にする |
| timeROCConfint | fit | Time-dependent ROC fit | 時間依存 ROC の結果 |

### anthropic/claude-haiku-5.5

| function | control | en | ja |
|---|---|---|---|
| betaregConfint | fit | Fitted model | 当てはめ結果 |
| discomb | seTE | Standard errors | 標準誤差 |
| emmeans | options.adjust | Multiplicity adjustment | 多重性の調整 |
| emmeans | options.multName | Multivariate factor name | 多変量因子の名前 |
| emmeans | options.nuisance | Nuisance factors | 除外する因子 |
| glmResiduals | type | Residual kind | 残差の種類 |
| kalmanLike | options.nit | Prediction timing | 予測のタイミング |
| mvrnorm | options.tol | Positive-definiteness tolerance | 正定値性の許容値 |
| pairs | options.reverse | Reverse differences | 差の順序を逆にする |
| timeROCConfint | fit | Time-dependent ROC result | 時間依存 ROC の結果 |

