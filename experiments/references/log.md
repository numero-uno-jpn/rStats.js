# 文献データの取り込み (2026-12-23)

元: origin/docs/statistical-references (fc9fc4500) の docs/references/。マージせず、必要なファイルだけ取り出した。

## 決定と理由

- 正本は docs/references/references.json と api-map.json の 2 つ。YAML は repo にパーサーがなく依存を足さないため採らない。生成物は持たない (二重がないので一致の検査も不要)。解説は references.json の note に 8 言語 (ja, en, de, es, fr, ko, pt-BR, zh-Hans)。台帳で直された locales の側を元にした。
- 台帳・AGENT_INSTRUCTIONS・作業の記録・schemas・validate-reference-data.mjs は入れない (検査は test/references.test.ts)。clean-room-algorithms.md は対応表と重なる (挙がる文献は置き換え後の ID で対応表にある。例外は 1931 年の Hotelling で、対応表は 1951 年を採り区別を明記。tukey1953 は元の文献データに記録がなかった) ので入れない。clean-room-research.md の独自の情報 (論文からの導出の記録 2 件) は README に移した。
- ページは TypeDoc の後処理 (scripts/add-references.mjs)。link-r-functions.mjs と同じ形で、英日を同じ処理で扱え、古いタグ (データなし) では何もしない。pages.yml はその 1 手順と paths の 1 行。解説は閉じた details に入れた。
- catalog の status の写しなど使わない欄は落とした。
- import.mjs・corrections.mjs・notes.mjs・retranslated.mjs は一度きりの取り込みの記録。以後は JSON を直接直す (import を流し直すと手の直しが消える)。

## 件数

- 文献 669 (元 667)。重複 10 組を統合 (指定の 8 組と kendall1939、liang1986)、無関係なコミットを指す Boost 2 件を公式文書へのリンクに置き換え、新規 13、Cramér 1928 の置き換え 1、hyndman 2005 の置き換え 1。
- 対応表 939 関数 (文献あり 820、統計の手法でない 119)、関数と文献の組 2038。追加の 16 関数を含む。どの関数にも結ばれない文献が 86 件ある (そのまま残した)。
- 外した GPL の tar.gz リンク 5 (christensen2019_ordinal, coxme, lme4, meta, metafor のマニュアル)。404 などのリンク 5 も外した (ams55.pdf, Routledge の chow, Google Books の steiger, Cambridge の olsson, calgo.org)。他の接続失敗は時間切れで、そのまま。
- 書誌の直しは corrections.mjs の PATCHES と ADDED_LINKS。apiReference の 13 件は patchMap()。
- 大きさ: 元は YAML 480K・index 896K・locales 2.3M・台帳 1.2M・対応表 743K。今は references.json 約 2.4M、api-map.json 約 470K。npm には入らない (files にない)。

## Crossref の照合 (crossref.mjs、結果は crossref-result.txt)

DOI のある全件を照合。目で見て直したもの:
- cramer_von_mises1928: 元の DOI は Fisher and Tippett (1928) のもので、題名の論文も見つからない → Cramér 1928 第 2 部に置き換え。
- quade1979: DOI が編集委員の頁 → 10.1080/01621459.1979.10481670。
- yar_chatfield1990: DOI が 404 → 10.1016/0169-2070(90)90103-I。出版社リンクも外した。
- dieter_ahrens1974 と hojsgaard2006: 著者の順。
残る食い違い 18 件と未登録 2 件 (yar_chatfield1990 は直した後にその 1 件だけ確かめ、結果の要約を手で直した) のうち、記録のままでよいもの: 書籍・パッケージの再版や初版の年 (burnham_anderson, chow, cox_snell, golub_van_loan, fisher1922 の 2018 年の公開、ckmeans, classint, coxme, lme4)、Crossref 側の姓の分け方や誤字 (bland, cameron_miller, critchlow, sweeting, allen, welch, cohen, thompson_barnett)、Lancet の巻号 (bland1986: Crossref 327、印刷は 1 巻)。Crossref にない 2 件 (ishimori2004 は JaLC、leisch1999 は別の登録機関) は doi.org が転送する。

## 解説の訳 (8 言語)

- 抜き取りは ja・de・es・fr・ko・pt-BR・zh-Hans を各約 10 件、英語と比べた。意味と統計用語、関数名と数字は合っていた。pt はブラジルのポルトガル語、zh は簡体字。
- 機械の検査 (check-notes.mjs) の最初の指摘 161 件: バッククォートの欠け 97、長さ 34、数字 29、文字種 1。
- 直した訳: 英語より大きく短いか文を足していた 11 件を 6 言語で訳し直し (66 文)、casagrande_pike1978 の ja (中国語だった)、levene1960 の 6 言語 (1974 の欠け)、simon_friedman_hastie_tibshirani2011 の ja (英語にない交差検証)、バッククォートは import.mjs で機械的に戻した。内容を直した記録 (had_software, tsiatis1981, temme1975/1976, zhang2018, Boost 2 件) と新規の記録は 8 言語で書いた。
- 追加の直し (依頼元の判断): 言語ごとの中央値との比が 0.7 未満の訳をもつ 25 件を英語と読み比べた。内容が抜けていた 23 件は ja を除く 6 言語で訳し直し (138 文)、bland_altman2007 の zh-Hans (比の基準が動いて 0.7 未満になった 1 件) も直した。drezner_wesolowsky1990 の zh-Hans と fisher1922 の ja・zh-Hans は言語の性質で短いだけなので直していない。比 0.7〜0.8 の訳はそのまま。

## 残り

- DOI のない 136 件は機械では照合していない。うち雑誌論文 26 件は依頼元が一覧で題名・著者・雑誌を見て、おかしいものはなかった。残りの書籍などの個別の照合はしない (依頼元の判断)。

## 判断待ち

- 欄が Pages に出るのは、docs/references を含む版にタグを打った後。

## 確かめられなかったもの (直していない)

- Fisher 1935 の出版社の DOI は 404 (JSTOR の DOI と討論を含む 39-82 頁のまま)。
- hotelling1951 の巻 (台帳は 1、記録は 2)。irwin1935 の号と初頁。hunter_schmidt2015・fox2019・apa2020 の年。
- sato_greenland_robins1989 の DOI は Crossref と doi.org で 404 なので外した (代わりは見つからない)。
- kaplan_meier の PMID は台帳の案が別の論文なので足さない。
- binomDiffCI の ac・mn・mee、vcovCL の zeileis2020、rqSummary の se="ker"、geeglm の jack 類、Marsaglia-Multicarry と Super-Duper の文献は足していない。
