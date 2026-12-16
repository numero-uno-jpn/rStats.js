# 分析の手引き 16: どの値をイベントにするか、群の並び (`levels`)

[English](../../guide/16-levels.md) | 日本語

R では、変数のどの値が「イベント」「症例」「処置」なのか、群をどの順に並べるかを factor で書きます:
`Surv(time, status == "dead")`、`factor(g, levels = c("ctl", "lo", "hi"))`。JavaScript には factor がありません。1.46.0
から、関数は代わりに `levels` という選択肢を受けます: 入力ごとに、その値を順に並べたもので、R の
`factor(x, levels = ...)` と同じ意味です。

- **2 値の入力**: `[the value for 0, the value for 1]`。打ち切り / イベント、対照 / 症例、未処置 / 処置、失敗 / 成功 の
  順です (二項の glm の factor の応答や、`roc` の `[control, case]` と同じ向き)。
- **多値の入力**: 1 番目の値が基準 (多対一の検定の対照群、基準のカテゴリ) で、並びが結果の並び (群、曲線、ペア、表の
  行、クラス) になります。
- **鍵**: 配列の形では引数の名前 (`status`、`group`、`g`、`tr`。入れ子の引数は `"pilot.status"`)、式では列の名前です。

(以下の数は R 4.6.2 のもので、`experiments/levels146/01-survival.txt` と `03-order.txt` から取りました。
`test/guide16.test.ts` が rStats.js も同じ値になることを確かめています。)

```js
import { survfit, coxph, dunnettTest, TukeyHSD } from "@numero-uno-jpn/rstats";
```

## 1. 生存時間データのイベントをラベルで与える

| R | rStats.js |
| --- | --- |
| `survfit(Surv(time, status == "dead") ~ factor(g, levels = c("c", "a", "b")))` | `survfit(time, status, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a", "b"] } })` |
| `coxph(Surv(time, status == "dead") ~ x + factor(g, levels = c("c", "a", "b")), data = d)` | `coxph("Surv(time, status) ~ x + g", d, { levels: { status: ["alive", "dead"], g: ["c", "a", "b"] } })` |

```js
const fit = survfit(time, status, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a", "b"] } });
fit.table.rowNames;  // ["group=c", "group=a", "group=b"]
fit.surv.slice(0, 5); // [0.75, 0.75, 0.75, 0.75, 0.875]

coxph("Surv(time, status) ~ x + g", d, { levels: { status: ["alive", "dead"], g: ["c", "a", "b"] } }).coefficients;
// [-0.14602, 0.97163, 0.20381]  (x、ga、gb: "c" が基準)
```

`levels` を与えないときは、これまでどおり status を R の `Surv()` と同じく (0/1、1/2、true/false) 読み、群は並べ替えます。

## 2. 多対一の検定の対照群

PMCMRplus は factor の 1 番目の水準を対照にします。rStats.js では 1.46.0 まで選べませんでした (並べ替えて最初の
ラベルが対照)。`levels.g` で選べます:

| R | rStats.js |
| --- | --- |
| `dunnettTest(x, factor(g, levels = c("ctl", "lo", "mid", "hi")))` | `dunnettTest(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } })` |
| `TukeyHSD(aov(x ~ factor(g, levels = c("ctl", "lo", "mid", "hi"))))` | `TukeyHSD(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } })` |

```js
dunnettTest(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } }).statistic; // [[2.6305], [3.2375], [-0.16862]]
TukeyHSD(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } }).names;
// ["lo-ctl", "mid-ctl", "hi-ctl", "mid-lo", "hi-lo", "hi-mid"]
```

## 3. 規則

| 場面 | 配列の形 | 式 |
| --- | --- | --- |
| 並べていない値 (欠測でない) | 値とその行の数を示すエラー (名前が LevelsError の RangeError) | 欠測にしてその行を除く (R と同じ) |
| 同じ値を 2 回並べた | エラー | エラー |
| 2 値の入力で並べた値が 2 つでない | エラー | (factor の規則) |
| 並べたがデータのない値 | 関数に任せる (空の群は除く。データのない対照群はエラー) | R と同じ |
| 空文字 `""` | 欠測 (水準にならない) | 欠測 (水準にならない) |
| `levels` なし | これまでどおり | これまでどおり |

値は R の `as.character` が書く文字で照合します: `1` と `"1"` は同じ値で、`true` と `"TRUE"` も同じ、`0.1 + 0.2` は `0.3`
です。`levels` を与えたとき、空文字はいつも欠測です (R は `""` を値として残します。[D1488](../differences-from-r.md))。
配列の形で並べていない値は、黙って NA にせずエラーにします ([D1489](../differences-from-r.md))。

## 4. `levels` より前からある選択肢

どの値が何かを言う独自の選択肢を持つ関数もあります。これらはそのままです:

| 関数 | 選択肢 | 意味 | `levels` の言い方では |
| --- | --- | --- | --- |
| `roc`・`rocTest` | `levels: [control, case]` (鍵なし) | 対照と症例 | 応答の `[<0 value>, <1 value>]` |
| `multiclassRoc` | `levels: [...]` (鍵なし) | 比べるクラス | 応答の値の並び |
| `jonckheereTest` | `levels: [...]` (鍵なし) | 群の並び | `{ g: [...] }` |
| `lda` | `groupLevels: [...]` | クラス (並べていないクラスは欠測) | `levels: { grouping: [...] }` (並べていないクラスはエラー)。両方は不可 |
| `btm` | `levels: [...]` | 対象 (選手) | `levels: { players: [...], outcome: [<lost>, <won>] }` |
| `mediate` | `treatValue`・`controlValue` | 処置と対照の値 | `treat` の `[<control value>, <treated value>]` |
| `crr` | `failcode`・`cencode` | 関心のある原因、打ち切りの符号 | (複数の原因の 1 つで、並びではない) |
| `cuminc` | `cencode` | 打ち切りの符号 | `levels.status` が原因の並び (符号を並べてもよい) |
| `timeROC` | `cause` | 関心のある原因 | (`crr` と同じ) |
| `btm` | `refcat` | 基準の対象 | 対象の 1 番目 |
| `netmeta` | `referenceGroup` | 基準の処置 | 1 番目の水準 |
| `contrast` | `ref` | 対比の基準の水準 | 1 番目の水準 |
