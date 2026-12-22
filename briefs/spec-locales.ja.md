# 設計: 仕様 (rStats-CS) の表示名と説明を 8 言語で同じ扱いにする

状態: 決定 (2026-12-23、8 節の 3 点ともユーザーが推奨どおりに決定)。実装中。

## 1. 目的

ユーザーの指摘 (2026-12-23): **この件で日本語だけが別格であってはならない。**

フォームの表示名 (label)・説明 (help)・選択肢の説明の訳を、日本語を含む 7 言語とも、仕様の中の同じ場所・同じ形・同じ規則で持つ。
英語は訳の元の文なので、原文として別に扱う。

## 2. 今の状態

| 言語 | 置き場所 |
|---|---|
| 英語 | 契約 (`spec/rstats-cs/functions/`)、TSDoc、`build-ui-metadata.mjs` の中の表 |
| 日本語 | 契約の `localized.ja` (5,873 か所)、`build-ui-metadata.mjs` の中の 2 つの表 (約 200 語)、`docs/ja/api` (英文の一致で引く)、rstats-ui の `translations/ja.json` (足りない 548 件) |
| ほかの 6 言語 | rstats-ui の `translations/<言語>.json` だけ (英文 → 訳) |

困ること:
- 仕様を直接読む側 (rStats Studio、ほかの言語の実装) には、日本語の一部しか届かない。
- 6 言語は「同じ英文なら同じ訳」なので、意味を区別できない。例: `gsdesignBinomial` の Power (検出力) が ko 거듭제곱・de Potenz・zh 幂
  (どれも「べき乗」) として公開中。
- 日本語は逆に、同じ英語の訳がばらばら (324 文。Fitted model が 5 通り、Maximum iterations が 2 通り)。Target power が 1 か所
  「目標のべき乗」になっている誤りもある。

## 3. 新しい形

```
spec/rstats-cs/locales/
  index.json              言語の一覧、分野、件数
  en/<分野>.json          原文 (生成物。人は直さない)
  ja/<分野>.json          訳  ┐
  zh-Hans/<分野>.json     訳  │ 7 言語とも同じ形・同じ規則
  ko, es, de, fr, pt-BR   訳  ┘
```

- **ID:** `<関数>:<引数の path>:<label|help>`、選択肢は `<関数>:<path>=<値>:help`。overload の番号は付けない。同じ関数・path で英文が
  overload により違うもの (118 件) だけ `<関数>:<sig-NN>:<path>:<欄>` とし、番号つきを先に引く。
  これで 1 言語 14,119 件が約 12,430 件になる。
- **訳の 1 件:** `{ "text": "検出力", "en": "<原文の短いハッシュ>", "source": "machine" | "reviewed" | "human" }`。英文が変わるとハッシュが合わなくなり、
  7 言語とも「訳し直し」として出る。
- **契約 (`functions/`)** からは `localized` を消す。英語の `label`・`help` は原文として残す。schema からも `localized` を消す。
- **`build-ui-metadata.mjs`** の中の日本語の表は消し、英語の表だけを残す。訳は `locales/` から引く。
- **`docs/ja/api`** (日本語の API ページ) は別の製品として今のまま残す。ただしフォームの説明の訳の供給源からは外す。訳すときの手本としては使う。
- **用語:** 言語ごとの用語表 `locales/terms/<言語>.json` を同じ形で持つ (今は rstats-ui の `TERM_REPLACEMENTS` に ja と ko だけ)。

## 4. rstats-ui

- `translations/` と `scripts/translate-locales.mjs` をやめ、`build-metadata.mjs` が仕様の `locales/` から作る。
- **公開している `locales/<言語>/<分野>.json` の形とメッセージ ID (`<関数>:<sig-NN>:...`) は変えない。** 使う側 (rStats Studio) の変更は要らない。
- `ui.` で始まる renderer 自身の文は rstats-ui のものなので、rstats-ui に 8 言語とも残す。

## 5. 訳す道具と検査 (rStats.js の側)

- `scripts/rstats-cs/locales.mjs`: `--check` (欠け・古い訳・余り・機械の検査)、`--export` / `--import` (訳す分の JSON の出し入れ。外部の API は呼ばない)。
  機械の検査は rstats-ui の `problem()` を移す。
- 試験 1 本: 7 言語とも欠け 0・古い訳 0。新しい関数を足すと、どの言語も同じように落ちる。日本語だけの例外は置かない。

## 6. 移行の順

1. 形と道具と schema を作り、今の文を**そのまま**移す。移した仕様から作った rstats-ui の `locales/` が、公開中の 0.4.0 と 1 文字も違わないことを確かめる。
2. `localized`・日本語の表・rstats-ui の `translations/` を消す。
3. 訳を直す (1 とは別のコミット): 意味が分かれる語 (Power、Target power、Method、Values、Kernel など。324 文を見て本当に意味が違うものを選ぶ) を 7 言語で直し、
   日本語の言い回しのばらつきを用語表でそろえる。
4. rstats-ui を切り替えて公開する。

順を守る理由: 引っ越しと訳の直しを混ぜると、移し漏れと意図した直しの区別がつかない。

## 7. 影響

- 計算・公開関数・npm の本体: 変わらない (`spec/` は npm に入らない)。
- 契約の `localized.ja` を直接読む側: なくなる。repo の中では `build-ui-metadata.mjs`・`llm-fill.mjs`・`verify-claims.mjs`・`report-ui-metadata-gaps.mjs`・
  schema・README を直す。外で直接読んでいる所があるかは未確認。
- rstats-ui はタグの付いた rStats.js からしかメタデータを作れないので、次の rStats.js の公開の後に rstats-ui 0.5.0 を出す。
- `spec/` の大きさ: 訳の分として 1 言語 1〜2 MB ほど増える見込み (実測は段階 1 で)。

## 8. 決めたこと (3 点とも推奨どおり)

1. **英語の原文の置き場所:** 契約に残す (推奨。TSDoc と型から再生成する仕組みがそのまま使える) か、英語も `locales/en` を正本にするか。
2. **日本語の言い回しのばらつき:** この機会に用語表でそろえる (推奨) か、意味の誤りだけ直すか。
3. **公開の時期:** 次の版 (offset の理由・文献と一緒) に入れる (推奨) か、別の版にするか。
