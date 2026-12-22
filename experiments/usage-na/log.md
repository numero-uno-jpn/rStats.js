# dev/usage-na: dataUsage の offset の理由と na-normalize.mjs (2026-12-23)

## 1. lmer・glmer の dataUsage (独立レビューの F2)
- 原因: offset (glmer は mustart・etastart も) の欠測を、行を落とすための NaN の重みに混ぜていた。
- 直し: modelFrame に `missingIn` (引数名 → 全行の値) を足し、"missing" の "(offset)" などで記録。重みは重みだけ。ほかに同じ混ぜ方はなし (grep)。
- 確認: offset・重み 0・重み欠測の組 7 通り × 3 式の結果 (dataUsage 以外) は直す前とビットまで同じ。test/dataUsageOffset.test.ts の 10 件中 8 件が直す前は失敗 (残り 2 件は重みの欠測だけ)。

## 2. scripts/na-normalize.mjs
- 書き込みは `--write` だけ。知らない引数は終了コード 2。
- 壊れた原因: 生成 import の印と import の行の間にほかの import が入っていて、印の次の行 (無関係な import) を消して missing.js をもう一度足していた。
- 直し (規則。名前の例外の一覧はない)
  - 行と import は今ある場所で更新する。同じキーで順序だけ違う行はそのまま
  - `return recycleDpq(scalar, ...)` の関数は、行は scalar の側
  - 型の配列の要素に null がある引数は、足さず、今ある naNumbers の行は残す
  - export した関数の本体の外の行 (ciRoc の ciAt) は触らない
  - 本体が `naNumbers(options.key)` を自分で呼ぶキーは足さない (kappa の invZ)

### 直す前の 51 ファイルの仕分け (ファイル単位、C を含むファイルは C)
| 区分 | 件数 | 中身 |
|---|---|---|
| A 位置・順序だけ | 13 | import だけ 6 (xtabs・gee・loglin・metaAnalysis・survSplit・lda)、行の位置など 7 (solve・concordance・lm・statsTs ほか) |
| B 道具が要る行を消す・変える | 34 | d/p/q 26 (行が scalar 側にある)、null を型に書いた引数 7 (glm・svyglm・clogit の y、rankTests の y、kappa2 の ratings、timeROC.ts・rmst2 の status)、kappa 1 |
| C 道具が行を足す | 4 | 下の表。ciRoc・survfitCoxph は B の差もあった |

- survfitCoxph の status の行は B (残る)。
- 今の差は C の 4 ファイルだけ (test/naNormalizeScript.test.ts が行まで固定)。写しで `--write` 2 回目は 0、型検査は通り、同じ名前の二重 import はない。

## 判断待ち (C: src は変えていない)
| 関数・引数 | 今 | 行を入れた後 | 型と TSDoc | 推奨 |
|---|---|---|---|---|
| ciSe の specificities | null 単独: TypeError "object null is not iterable" ([0.5, null] は今も RangeError) | RangeError "the specificities must be numbers (not NaN)" | `number \| readonly number[]`、null の記述なし。範囲外は RangeError | 入れる (内部の TypeError がなくなる) |
| ciSp の sensitivities | 同上 | 同上 (sensitivities) | 同上 | 入れる |
| cumulRmaMh の options.order | null は 0 として並ぶ: [3,null,2] → 研究 2,3,1。[3,1,null] → 3,2,1 | NaN になり比較が常に偽: [3,null,2] → 1,2,3。[3,1,null] → 2,1,3 | `readonly number[]`、「昇順に並べるキー」 | 行だけでは入れない。欠測はエラーか末尾かを決めて直す (NaN は今も順序が壊れる: [3,NaN,2] → 1,2,3。metafor の扱いは未確認) |
| lmer の options.start | [null]: TypeError "start.theta must be an array of finite numbers" | 変化なし | `readonly number[] \| { theta? }` | 変化なし。入れても入れなくてもよい |
| survfitCoxph の options.start (配列の形) | null の行は欠測として落ちる (中の coxph の行) | 変化なし (NaN と同じ出力) | CoxphOptions の start | 変化なし。同上 |

C の行を入れた写し (lmer の直しのコミットを土台) で全体の試験 (Node 24): 1210 ファイル通過・1 skip、14445 件通過・36 skip。

## 残り
- 上の表の判断。決めたら test/naNormalizeScript.test.ts の WAITING も直す。

## 残り 4 ファイル (2026-12-23、ユーザーが推奨どおりに決定)

- `cumulRmaMh` の `order`: metafor 5.2-1 の `cumul()` は、順序が NA の研究を除いて残りを累積する (実験 01)。全部 NA なら空の結果 (実験 02)。同じにし、除いた研究があるときだけ `dataUsage` を付けた。
- `ciSe`・`ciSp`・`lmer` と `survfitCoxph` の `start`: 道具の行を入れた。`na-normalize.mjs --check` の差は 0 になり、試験は「差がない」と「行を取ると見つける」に書き直した。
