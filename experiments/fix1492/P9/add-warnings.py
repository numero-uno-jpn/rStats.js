# Adds the catalogue entries of 1.49.2's new warnings (OUT-6 of experiments/review4/output.md); run once from the worktree
import json, re
def J(s): return json.dumps(s, ensure_ascii=False)
LANGS = ["en","ja","zh","ko","es","de","fr","pt"]
E = []  # (id, pattern-or-None, file, function, source fragment, texts)
def add(i, file, fn, frag, en, ja, zh, ko, es, de, fr, pt, pat=None):
    E.append((i, pat, file, fn, frag, [en,ja,zh,ko,es,de,fr,pt]))

add("descriptive.power-transform.two-values", "src/descriptive/powerTransform.ts", "powerTransform", "only 2 different values: a power transformation cannot change the shape of the sample",
 "only 2 different values: a power transformation cannot change the shape of the sample",
 "異なる値が 2 つしかありません: べき変換では標本の形を変えられません",
 "只有 2 个不同的值：幂变换无法改变样本的形状",
 "서로 다른 값이 2개뿐입니다: 거듭제곱 변환으로는 표본의 모양을 바꿀 수 없습니다",
 "solo hay 2 valores distintos: una transformación de potencia no puede cambiar la forma de la muestra",
 "Nur 2 verschiedene Werte: Eine Potenztransformation kann die Form der Stichprobe nicht ändern",
 "seulement 2 valeurs différentes : une transformation de puissance ne peut pas changer la forme de l’échantillon",
 "apenas 2 valores distintos: uma transformação de potência não pode mudar a forma da amostra")
add("descriptive.cusum.missing-statistic", "src/descriptive/qcc.ts", "cusum", "the cumulative sums",
 "the statistic of point {count} is missing: the cumulative sums from that point on are NaN and cannot signal",
 "点 {count} の統計量が欠損しています: その点以降の累積和は NaN となり、異常を検出できません",
 "点 {count} 的统计量缺失：从该点起累积和为 NaN，无法发出信号",
 "점 {count}의 통계량이 결측입니다: 그 점부터 누적합은 NaN이 되어 신호를 낼 수 없습니다",
 "falta el estadístico del punto {count}: las sumas acumuladas a partir de ese punto son NaN y no pueden dar señal",
 "Die Statistik von Punkt {count} fehlt: Die kumulierten Summen sind von diesem Punkt an NaN und können kein Signal geben",
 "la statistique du point {count} est manquante : les sommes cumulées à partir de ce point sont NaN et ne peuvent pas donner de signal",
 "a estatística do ponto {count} está ausente: as somas acumuladas a partir desse ponto são NaN e não podem sinalizar",
 pat=(r"^the statistic of point (\d+) is missing: the cumulative sums from that point on are NaN and cannot signal$", [("count","integer")]))
add("descriptive.ewma.missing-statistic", "src/descriptive/qcc.ts", "ewma", "the smoothed values",
 "the statistic of point {count} is missing: the smoothed values from that point on are NaN and cannot signal",
 "点 {count} の統計量が欠損しています: その点以降の平滑値は NaN となり、異常を検出できません",
 "点 {count} 的统计量缺失：从该点起平滑值为 NaN，无法发出信号",
 "점 {count}의 통계량이 결측입니다: 그 점부터 평활값은 NaN이 되어 신호를 낼 수 없습니다",
 "falta el estadístico del punto {count}: los valores suavizados a partir de ese punto son NaN y no pueden dar señal",
 "Die Statistik von Punkt {count} fehlt: Die geglätteten Werte sind von diesem Punkt an NaN und können kein Signal geben",
 "la statistique du point {count} est manquante : les valeurs lissées à partir de ce point sont NaN et ne peuvent pas donner de signal",
 "a estatística do ponto {count} está ausente: os valores suavizados a partir desse ponto são NaN e não podem sinalizar",
 pat=(r"^the statistic of point (\d+) is missing: the smoothed values from that point on are NaN and cannot signal$", [("count","integer")]))
add("htest.means.constant-groups", "src/htest/aov.ts", None, "every group is constant: the residual variance is 0; equal means have the p-value NaN, other means 0",
 "every group is constant: the residual variance is 0; equal means have the p-value NaN, other means 0",
 "すべての群が定数です: 残差分散は 0 で、平均が等しければ p 値は NaN、異なれば 0 です",
 "所有组都是常数：残差方差为 0；均值相等时 p 值为 NaN，否则为 0",
 "모든 군이 상수입니다: 잔차 분산은 0이며, 평균이 같으면 p값은 NaN, 다르면 0입니다",
 "todos los grupos son constantes: la varianza residual es 0; si las medias son iguales, el valor p es NaN; si no, 0",
 "Jede Gruppe ist konstant: Die Residualvarianz ist 0; bei gleichen Mittelwerten ist der p-Wert NaN, sonst 0",
 "chaque groupe est constant : la variance résiduelle est 0 ; des moyennes égales ont la valeur p NaN, les autres 0",
 "todos os grupos são constantes: a variância residual é 0; médias iguais têm valor p NaN; as demais, 0")
add("htest.var-test.constant-groups", "src/htest/varTest.ts", None, "every group is constant: the variances are all 0 and their test is not defined",
 "every group is constant: the variances are all 0 and their test is not defined",
 "すべての群が定数です: 分散はすべて 0 で、その検定は定義されません",
 "所有组都是常数：方差全为 0，其检验无定义",
 "모든 군이 상수입니다: 분산이 모두 0이어서 분산의 검정이 정의되지 않습니다",
 "todos los grupos son constantes: todas las varianzas son 0 y su prueba no está definida",
 "Jede Gruppe ist konstant: Alle Varianzen sind 0, und ihr Test ist nicht definiert",
 "chaque groupe est constant : les variances sont toutes nulles et leur test n’est pas défini",
 "todos os grupos são constantes: todas as variâncias são 0 e o teste delas não está definido")
add("htest.free1way.not-exchangeable", "src/htest/free1way.ts", "free1way", "the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
 "the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
 "'mu' が 0 でないため残差は交換可能ではありません: 漸近 p 値を示します",
 "'mu' 不为 0 时残差不可交换：给出渐近 p 值",
 "'mu'가 0이 아니면 잔차가 교환 가능하지 않습니다: 점근 p값을 제시합니다",
 "los residuos no son intercambiables para 'mu' distinto de 0: se da el valor p asintótico",
 "Die Residuen sind für 'mu' ungleich 0 nicht austauschbar: Es wird der asymptotische p-Wert angegeben",
 "les résidus ne sont pas échangeables pour 'mu' différent de 0 : la valeur p asymptotique est donnée",
 "os resíduos não são permutáveis para 'mu' diferente de 0: é dado o valor p assintótico")
add("htest.free1way.exact-permutation-unavailable-reason", "src/htest/free1way.ts", "free1way", "cannot compute exact permutation distribution in free1way: ",
 "cannot compute exact permutation distribution in free1way: {message}",
 "free1way で正確な置換分布を計算できません: {message}",
 "无法在 free1way 中计算精确置换分布：{message}",
 "free1way에서 정확한 순열 분포를 계산할 수 없습니다: {message}",
 "No se puede calcular la distribución exacta de permutaciones en free1way: {message}",
 "Die exakte Permutationsverteilung kann in free1way nicht berechnet werden: {message}",
 "Impossible de calculer la distribution exacte des permutations dans free1way : {message}",
 "Não é possível calcular a distribuição exata de permutação em free1way: {message}",
 pat=(r"^cannot compute exact permutation distribution in free1way: (.+)$", [("message","warning")]))
add("htest.free1way.monte-carlo-permutation-unavailable-reason", "src/htest/free1way.ts", "free1way", "cannot compute Monte Carlo permutation distribution in free1way: ",
 "cannot compute Monte Carlo permutation distribution in free1way: {message}",
 "free1way でモンテカルロ法による置換分布を計算できません: {message}",
 "无法在 free1way 中计算蒙特卡罗置换分布：{message}",
 "free1way에서 몬테카를로 순열 분포를 계산할 수 없습니다: {message}",
 "No se puede calcular la distribución de permutaciones Monte Carlo en free1way: {message}",
 "Die Monte-Carlo-Permutationsverteilung kann in free1way nicht berechnet werden: {message}",
 "Impossible de calculer la distribution des permutations de Monte-Carlo dans free1way : {message}",
 "Não é possível calcular a distribuição de permutação de Monte Carlo em free1way: {message}",
 pat=(r"^cannot compute Monte Carlo permutation distribution in free1way: (.+)$", [("message","warning")]))
add("htest.pairwise-prop.degenerate-pair", "src/htest/pairwise.ts", "pairwisePropTest", "the comparison of two groups with all proportions 0, or all 1, is not defined: its p-value is NaN",
 "the comparison of two groups with all proportions 0, or all 1, is not defined: its p-value is NaN",
 "割合がどちらも 0、またはどちらも 1 の 2 群の比較は定義されません: その p 値は NaN です",
 "比例全为 0 或全为 1 的两组之间的比较无定义：其 p 值为 NaN",
 "비율이 모두 0이거나 모두 1인 두 군의 비교는 정의되지 않습니다: 그 p값은 NaN입니다",
 "la comparación de dos grupos con todas las proporciones 0, o todas 1, no está definida: su valor p es NaN",
 "Der Vergleich zweier Gruppen, deren Anteile alle 0 oder alle 1 sind, ist nicht definiert: Sein p-Wert ist NaN",
 "la comparaison de deux groupes dont les proportions sont toutes 0, ou toutes 1, n’est pas définie : sa valeur p est NaN",
 "a comparação de dois grupos com todas as proporções 0, ou todas 1, não está definida: o seu valor p é NaN")
add("htest.power-roc.partial-auc-ignored", "src/htest/rocVar.ts", "powerRocTest", "'partialAuc' is ignored with one curve: the power is that of its full AUC",
 "'partialAuc' is ignored with one curve: the power is that of its full AUC",
 "曲線が 1 本のときは 'partialAuc' を無視します: 検出力は全体の AUC に対するものです",
 "只有一条曲线时忽略 'partialAuc'：检验功效针对其完整 AUC",
 "곡선이 하나이면 'partialAuc'는 무시됩니다: 검정력은 전체 AUC에 대한 것입니다",
 "'partialAuc' se ignora con una sola curva: la potencia es la de su AUC completa",
 "'partialAuc' wird bei einer Kurve ignoriert: Die Power ist die ihrer vollständigen AUC",
 "'partialAuc' est ignoré avec une seule courbe : la puissance est celle de son AUC complète",
 "'partialAuc' é ignorado com uma única curva: o poder é o da sua AUC completa")
add("models.clm.profile-upper-limit-not-followed", "src/models/clm.ts", "clmConfint", "could not be followed to the",
 "the profile of {term} could not be followed to the upper limit",
 "{term} のプロファイルを上限まで追跡できませんでした",
 "无法将 {term} 的剖面追踪到上限",
 "{term}의 프로파일을 상한까지 추적할 수 없었습니다",
 "no se pudo seguir el perfil de {term} hasta el límite superior",
 "Das Profil von {term} konnte nicht bis zur oberen Grenze verfolgt werden",
 "le profil de {term} n’a pas pu être suivi jusqu’à la limite supérieure",
 "não foi possível seguir o perfil de {term} até o limite superior",
 pat=(r"^the profile of (.+) could not be followed to the upper limit$", [("term","identifier")]))
add("models.clm.profile-lower-limit-not-followed", "src/models/clm.ts", "clmConfint", "could not be followed to the",
 "the profile of {term} could not be followed to the lower limit",
 "{term} のプロファイルを下限まで追跡できませんでした",
 "无法将 {term} 的剖面追踪到下限",
 "{term}의 프로파일을 하한까지 추적할 수 없었습니다",
 "no se pudo seguir el perfil de {term} hasta el límite inferior",
 "Das Profil von {term} konnte nicht bis zur unteren Grenze verfolgt werden",
 "le profil de {term} n’a pas pu être suivi jusqu’à la limite inférieure",
 "não foi possível seguir o perfil de {term} até o limite inferior",
 pat=(r"^the profile of (.+) could not be followed to the lower limit$", [("term","identifier")]))
add("models.clmm.design-rank-deficient-one", "src/models/clmm.ts", "clmm", "design is column rank deficient so dropping ",
 "design is column rank deficient so dropping 1 coef",
 "計画行列が列について階数不足のため、係数を 1 個除外します",
 "设计矩阵列秩亏，因此删除 1 个系数",
 "설계 행렬의 열 계수(rank)가 부족하여 계수 1개를 제외합니다",
 "la matriz de diseño no es de rango completo por columnas, por lo que se elimina 1 coeficiente",
 "Die Designmatrix hat nicht den vollen Spaltenrang; 1 Koeffizient wird entfernt",
 "la matrice du plan n’est pas de plein rang en colonnes ; 1 coefficient est supprimé",
 "a matriz do delineamento tem posto deficiente nas colunas, portanto 1 coeficiente é removido")
add("models.clmm.design-rank-deficient", "src/models/clmm.ts", "clmm", "design is column rank deficient so dropping ",
 "design is column rank deficient so dropping {count} coefs",
 "計画行列が列について階数不足のため、係数を {count} 個除外します",
 "设计矩阵列秩亏，因此删除 {count} 个系数",
 "설계 행렬의 열 계수(rank)가 부족하여 계수 {count}개를 제외합니다",
 "la matriz de diseño no es de rango completo por columnas, por lo que se eliminan {count} coeficientes",
 "Die Designmatrix hat nicht den vollen Spaltenrang; {count} Koeffizienten werden entfernt",
 "la matrice du plan n’est pas de plein rang en colonnes ; {count} coefficients sont supprimés",
 "a matriz do delineamento tem posto deficiente nas colunas, portanto {count} coeficientes são removidos",
 pat=(r"^design is column rank deficient so dropping (\d+) coefs$", [("count","integer")]))
add("models.clmm.standard-errors-unreliable", "src/models/clmm.ts", "clmm", "the standard errors cannot be relied on (convergence code 1; a variance near 0, a model that the data do not identify, or separated data)",
 "{message}: the standard errors cannot be relied on (convergence code 1; a variance near 0, a model that the data do not identify, or separated data)",
 "{message}: 標準誤差は信頼できません (収束コード 1。0 に近い分散、データから識別できないモデル、または分離したデータ)",
 "{message}：标准误不可信（收敛代码 1；方差接近 0、数据无法识别的模型或分离的数据）",
 "{message}: 표준오차를 신뢰할 수 없습니다(수렴 코드 1; 0에 가까운 분산, 데이터로 식별되지 않는 모형 또는 분리된 데이터)",
 "{message}: no se puede confiar en los errores estándar (código de convergencia 1; una varianza cercana a 0, un modelo que los datos no identifican o datos separados)",
 "{message}: Den Standardfehlern ist nicht zu trauen (Konvergenzcode 1; eine Varianz nahe 0, ein durch die Daten nicht identifiziertes Modell oder separierte Daten)",
 "{message} : il ne faut pas se fier aux erreurs types (code de convergence 1 ; une variance proche de 0, un modèle que les données n’identifient pas ou des données séparées)",
 "{message}: os erros padrão não são confiáveis (código de convergência 1; uma variância próxima de 0, um modelo que os dados não identificam ou dados separados)",
 pat=(r"^(.+): the standard errors cannot be relied on \(convergence code 1; a variance near 0, a model that the data do not identify, or separated data\)$", [("message","text")]))
add("models.design.duplicate-column-name", "src/models/coefficientNames.ts", None, "columns of the model matrix have the name",
 "{count} columns of the model matrix have the name '{column}' (a level of a factor and a variable?): the later one is called {values}",
 "モデル行列の {count} 列が同じ名前 '{column}' です (因子の水準と変数でしょうか): 後の列は {values} とします",
 "模型矩阵中有 {count} 列名为 '{column}'（是因子的某个水平与某个变量吗？）：后面的列改名为 {values}",
 "모형 행렬의 {count}개 열의 이름이 '{column}'입니다(요인의 수준과 변수인가요?): 뒤의 열은 {values}(으)로 부릅니다",
 "{count} columnas de la matriz del modelo tienen el nombre '{column}' (¿un nivel de un factor y una variable?): la posterior se llama {values}",
 "{count} Spalten der Modellmatrix haben den Namen '{column}' (eine Stufe eines Faktors und eine Variable?): Die spätere heißt {values}",
 "{count} colonnes de la matrice du modèle portent le nom '{column}' (un niveau d’un facteur et une variable ?) : la suivante est appelée {values}",
 "{count} colunas da matriz do modelo têm o nome '{column}' (um nível de um fator e uma variável?): a posterior passa a se chamar {values}",
 pat=(r"^(\d+) columns of the model matrix have the name '(.+)' \(a level of a factor and a variable\?\): the later one is called (.+)$", [("count","integer"),("column","identifier"),("values","list")]))
add("models.design.duplicate-column-names", "src/models/coefficientNames.ts", None, "columns of the model matrix have the name",
 "{count} columns of the model matrix have the name '{column}' (a level of a factor and a variable?): the later ones are called {values}",
 "モデル行列の {count} 列が同じ名前 '{column}' です (因子の水準と変数でしょうか): 後の列は順に {values} とします",
 "模型矩阵中有 {count} 列名为 '{column}'（是因子的某个水平与某个变量吗？）：后面的各列依次改名为 {values}",
 "모형 행렬의 {count}개 열의 이름이 '{column}'입니다(요인의 수준과 변수인가요?): 뒤의 열들은 {values}(으)로 부릅니다",
 "{count} columnas de la matriz del modelo tienen el nombre '{column}' (¿un nivel de un factor y una variable?): las posteriores se llaman {values}",
 "{count} Spalten der Modellmatrix haben den Namen '{column}' (eine Stufe eines Faktors und eine Variable?): Die späteren heißen {values}",
 "{count} colonnes de la matrice du modèle portent le nom '{column}' (un niveau d’un facteur et une variable ?) : les suivantes sont appelées {values}",
 "{count} colunas da matriz do modelo têm o nome '{column}' (um nível de um fator e uma variável?): as posteriores passam a se chamar {values}",
 pat=(r"^(\d+) columns of the model matrix have the name '(.+)' \(a level of a factor and a variable\?\): the later ones are called (.+)$", [("count","integer"),("column","identifier"),("values","list")]))
add("models.emmeans.tukey-changed-to-sidak", "src/models/emmeans.ts", "emmeans", "Note: adjust = ",
 'Note: adjust = "tukey" was changed to "sidak"\nbecause "tukey" is only appropriate for one set of pairwise comparisons',
 '注: adjust = "tukey" を "sidak" に変更しました\n"tukey" が適切なのは 1 組の対比較だけだからです',
 '注意：adjust = "tukey" 已改为 "sidak"\n因为 "tukey" 只适用于一组两两比较',
 '참고: adjust = "tukey"를 "sidak"으로 바꿨습니다\n"tukey"는 한 묶음의 쌍별 비교에만 적절하기 때문입니다',
 'Nota: adjust = "tukey" se cambió a "sidak"\nporque "tukey" solo es apropiado para un conjunto de comparaciones por pares',
 'Hinweis: adjust = "tukey" wurde in "sidak" geändert,\nweil "tukey" nur für eine Menge paarweiser Vergleiche geeignet ist',
 'Note : adjust = "tukey" a été remplacé par "sidak"\ncar "tukey" ne convient qu’à un seul ensemble de comparaisons par paires',
 'Nota: adjust = "tukey" foi alterado para "sidak"\nporque "tukey" só é apropriado para um conjunto de comparações par a par')
add("models.rq.solution-not-verified", "src/models/rq.ts", "rq", "the solution could not be verified as a minimum of the check loss",
 "the solution could not be verified as a minimum of the check loss",
 "解がチェック損失の最小値であることを確認できませんでした",
 "无法验证该解是检验损失 (check loss) 的最小值点",
 "해가 체크 손실의 최솟값인지 확인할 수 없었습니다",
 "no se pudo verificar que la solución sea un mínimo de la pérdida de verificación (check loss)",
 "Die Lösung konnte nicht als Minimum der Check-Verlustfunktion bestätigt werden",
 "la solution n’a pas pu être vérifiée comme un minimum de la perte « check »",
 "não foi possível verificar que a solução é um mínimo da perda de verificação (check loss)")
add("multivariate.naive-bayes.no-standard-deviation", "src/multivariate/naiveBayes.ts", "predictNaiveBayes", "has fewer than two values of",
 "class {classes} has fewer than two values of '{variable}', so no standard deviation: its density is not known and it is not predicted",
 "クラス {classes} は '{variable}' の値が 2 個未満で標準偏差がありません: 密度が分からないため、このクラスは予測されません",
 "类别 {classes} 的 '{variable}' 取值少于两个，因此没有标准差：其密度未知，不会被预测",
 "클래스 {classes}은(는) '{variable}'의 값이 두 개 미만이어서 표준편차가 없습니다: 밀도를 알 수 없어 예측되지 않습니다",
 "la clase {classes} tiene menos de dos valores de '{variable}', por lo que no hay desviación estándar: su densidad no se conoce y no se predice",
 "Klasse {classes} hat weniger als zwei Werte von '{variable}', also keine Standardabweichung: Ihre Dichte ist unbekannt, und sie wird nicht vorhergesagt",
 "la classe {classes} a moins de deux valeurs de '{variable}', donc pas d’écart type : sa densité est inconnue et elle n’est pas prédite",
 "a classe {classes} tem menos de dois valores de '{variable}', portanto não há desvio padrão: a sua densidade é desconhecida e ela não é predita",
 pat=(r"^class (.+) has fewer than two values of '(.+)', so no standard deviation: its density is not known and it is not predicted$", [("classes","list"),("variable","identifier")]))
add("timeseries.arima.no-standard-error", "src/timeseries/arima.ts", "arima", "the likelihood is not curved downwards at the estimates",
 "no standard error for {names}: the likelihood is not curved downwards at the estimates",
 "{names} の標準誤差はありません: 推定値で尤度が上に凸になっていません",
 "{names} 没有标准误：似然在估计值处不是向下弯曲的",
 "{names}의 표준오차가 없습니다: 추정값에서 가능도가 아래로 굽어 있지 않습니다",
 "no hay error estándar para {names}: la verosimilitud no se curva hacia abajo en las estimaciones",
 "Kein Standardfehler für {names}: Die Likelihood ist an den Schätzwerten nicht nach unten gekrümmt",
 "pas d’erreur type pour {names} : la vraisemblance n’est pas courbée vers le bas aux estimations",
 "não há erro padrão para {names}: a verossimilhança não se curva para baixo nas estimativas",
 pat=(r"^no standard error for (.+): the likelihood is not curved downwards at the estimates$", [("names","list")]))
add("timeseries.box-cox.negative-value-missing", "src/timeseries/forecastArima.ts", None, "Box-Cox transform with this 'lambda'",
 "1 negative value has no Box-Cox transform with this 'lambda' and is treated as missing",
 "負の値 1 個はこの 'lambda' では Box-Cox 変換できないため、欠損値として扱います",
 "1 个负值在此 'lambda' 下无法做 Box-Cox 变换，按缺失值处理",
 "음수 값 1개는 이 'lambda'로 Box-Cox 변환을 할 수 없어 결측값으로 처리합니다",
 "1 valor negativo no tiene transformación de Box-Cox con este 'lambda' y se trata como ausente",
 "1 negativer Wert hat mit diesem 'lambda' keine Box-Cox-Transformation und wird als fehlend behandelt",
 "1 valeur négative n’a pas de transformation de Box-Cox avec ce 'lambda' et est traitée comme manquante",
 "1 valor negativo não tem transformação de Box-Cox com este 'lambda' e é tratado como ausente")
add("timeseries.box-cox.negative-values-missing", "src/timeseries/forecastArima.ts", None, "Box-Cox transform with this 'lambda'",
 "{count} negative values have no Box-Cox transform with this 'lambda' and are treated as missing",
 "負の値 {count} 個はこの 'lambda' では Box-Cox 変換できないため、欠損値として扱います",
 "{count} 个负值在此 'lambda' 下无法做 Box-Cox 变换，按缺失值处理",
 "음수 값 {count}개는 이 'lambda'로 Box-Cox 변환을 할 수 없어 결측값으로 처리합니다",
 "{count} valores negativos no tienen transformación de Box-Cox con este 'lambda' y se tratan como ausentes",
 "{count} negative Werte haben mit diesem 'lambda' keine Box-Cox-Transformation und werden als fehlend behandelt",
 "{count} valeurs négatives n’ont pas de transformation de Box-Cox avec ce 'lambda' et sont traitées comme manquantes",
 "{count} valores negativos não têm transformação de Box-Cox com este 'lambda' e são tratados como ausentes",
 pat=(r"^(\d+) negative values have no Box-Cox transform with this 'lambda' and are treated as missing$", [("count","integer")]))
add("timeseries.hw.damped-requires-optimal-init", "src/timeseries/forecastSimple.ts", "hw", "Damped methods require optimal initialization.",
 "Damped methods require optimal initialization.",
 "減衰のある手法には最適な初期化が必要です。",
 "阻尼方法需要最优初始化。",
 "감쇠 방법에는 최적 초기화가 필요합니다.",
 "Los métodos amortiguados requieren una inicialización óptima.",
 "Gedämpfte Verfahren erfordern eine optimale Initialisierung.",
 "Les méthodes amorties exigent une initialisation optimale.",
 "Os métodos amortecidos exigem inicialização ótima.")
add("timeseries.thetaf.nonpositive-additive", "src/timeseries/forecastSimple.ts", "thetaf", "the series has values at or below 0: the seasonal adjustment is additive, not multiplicative",
 "the series has values at or below 0: the seasonal adjustment is additive, not multiplicative",
 "系列に 0 以下の値があります: 季節調整は乗法型ではなく加法型です",
 "序列含有小于或等于 0 的值：季节调整采用加法而非乘法",
 "계열에 0 이하의 값이 있습니다: 계절 조정은 승법이 아닌 가법입니다",
 "la serie tiene valores iguales o menores que 0: el ajuste estacional es aditivo, no multiplicativo",
 "Die Reihe hat Werte kleiner oder gleich 0: Die Saisonbereinigung ist additiv, nicht multiplikativ",
 "la série a des valeurs inférieures ou égales à 0 : la désaisonnalisation est additive, et non multiplicative",
 "a série tem valores menores ou iguais a 0: o ajuste sazonal é aditivo, não multiplicativo")
add("timeseries.na-kalman.all-equal", "src/timeseries/structTS.ts", "naKalman", "the observed values are all equal: the missing values are filled with that value",
 "the observed values are all equal: the missing values are filled with that value",
 "観測値がすべて等しいため、欠損値はその値で補います",
 "观测值全部相等：缺失值以该值填补",
 "관측값이 모두 같습니다: 결측값은 그 값으로 채웁니다",
 "los valores observados son todos iguales: los valores ausentes se rellenan con ese valor",
 "Alle beobachteten Werte sind gleich: Die fehlenden Werte werden mit diesem Wert aufgefüllt",
 "les valeurs observées sont toutes égales : les valeurs manquantes sont remplacées par cette valeur",
 "os valores observados são todos iguais: os valores ausentes são preenchidos com esse valor")
add("io.haven.ascii-read-as-utf8", "src/io/haven.ts", "readSav", 'the file only declares ',
 'the file only declares "ASCII"; its strings were read as UTF-8',
 'ファイルの宣言は "ASCII" だけです。文字列は UTF-8 として読み込みました',
 '文件仅声明为 "ASCII"；字符串已按 UTF-8 读取',
 '파일에는 "ASCII"로만 선언되어 있습니다. 문자열을 UTF-8로 읽었습니다',
 'el archivo solo declara "ASCII"; las cadenas se leyeron como UTF-8',
 'Die Datei deklariert nur "ASCII"; die Zeichenfolgen wurden als UTF-8 gelesen',
 'le fichier ne déclare que « ASCII » ; les chaînes ont été lues en UTF-8',
 'o arquivo declara apenas "ASCII"; as cadeias foram lidas como UTF-8')

def sub_once(path, old, new):
    s = open(path).read(); assert old in s, (path, old[:60]); s = s.replace(old, new, 1); open(path,"w").write(s)
cat = "src/format/warningCatalog.ts"
s = open(cat).read()
k = s.index("\n} as const;")
s = s[:k] + "".join(f"\n  {J(e[0])}: {J(e[5][0])}," for e in E) + s[k:]
m = s.index("const warningPatterns: readonly WarningPattern[] = [")
end = s.index("\n];", m)
pats = ""
for e in E:
    if e[1]:
        rx, ph = e[1]
        pats += f"\n  {{ id: {J(e[0])}, expression: /{rx}/, placeholders: [" + ", ".join(f"{{ name: {J(n)}, kind: {J(t)} }}" for n,t in ph) + "] },"
s = s[:end] + pats + s[end:]
open(cat,"w").write(s)
for li, l in enumerate(LANGS):
    p = f"src/format/warnings/{l}.ts"
    s = open(p).read().rstrip()
    k = s.rindex("\n}")
    body = s[:k].rstrip()
    if not body.endswith(","): body += ","
    s = body + "".join(f"\n  {J(e[0])}: {J(e[5][li])}," for e in E) + s[k:] + "\n"
    open(p,"w").write(s)
sup = "experiments/w147/a/warning-catalog-supplement.json"
d = json.load(open(sup))
for i, pat, file, fn, frag, t in E:
    lines = open(file).read().split("\n")
    line = next(n+1 for n,x in enumerate(lines) if frag in x or frag in x.replace('\\"','"').replace("\\n","\n"))
    rec = {"file":file,"line":line,"function":fn,"kind":"template" if pat else "literal","text":frag,"classification":"typed-template","targetWarningIds":[i],"rationale":"1.49.2: a new warning of the fixes (experiments/fix1492)."}
    # two entries of one source line share a record
    old = next((r for r in d["records"] if (r["file"],r["line"],r["function"],r["kind"],r["text"])==(file,line,fn,rec["kind"],frag)), None)
    if old: old["targetWarningIds"].append(i)
    else: d["records"].append(rec)
d["recordCount"] = len(d["records"])
open(sup,"w").write(json.dumps(d, ensure_ascii=False, indent=2)+"\n")
print(len(E))
