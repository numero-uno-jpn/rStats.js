# Sends each item of a JSONL file to Jev (TYPESAFE AI, judgement only) and appends the answers; resumable.
#   python3 -I run.py <items.jsonl> <answers.jsonl> [--workers 4]
import json, os, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
src, dst = sys.argv[1], sys.argv[2]
workers = int(sys.argv[sys.argv.index("--workers") + 1]) if "--workers" in sys.argv else 4
KEY = open(os.path.expanduser("~/.config/typesafe/key")).read().strip()
LANG = {"ja": "日本語", "zh": "中国語", "ko": "韓国語", "es": "スペイン語", "de": "ドイツ語", "fr": "フランス語", "pt": "ポルトガル語"}
COMMON = ("以下は統計ライブラリが出力した、ある統計の結果の表示である。英語版が原文で、もう一方はその{lang}の訳である。"
          "関数名・変数名・データの水準名・統計の記号 (t, df, p など) は訳さないのが正しい。次の命題が正しいかを判定せよ。")
QUESTIONS = {
    "same_content": "訳は英語版と同じ内容を述べている: 数・名前・向き・結論がすべて同じで、取り違えや抜けがない。",
    "translated": "訳には、訳すべき英語の語句が残っていない (関数名・変数名・水準名・記号を除く)。",
    "natural": "訳はその言語の統計の文として自然で、文法の誤りや誤解を招く表現がない。",
}
def request(it):
    lang = LANG[it["loc"]]
    state = f"英語版 (原文):\n{it['en']}\n\n{lang}の訳:\n{it['text']}"
    qs = {k: {"type": "noul", "instructions": COMMON.format(lang=lang) + "\n命題: " + v} for k, v in QUESTIONS.items()}
    body = json.dumps({"state": state, "model": "jev-latest", "questions": qs}, ensure_ascii=False).encode("utf-8")
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request("https://api.typesafe.ai/v1/systemone", data=body,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
            with urllib.request.urlopen(req, timeout=60) as r:
                j = json.loads(r.read())
                return {"id": it["id"], "answers": {k: v.get("noul") for k, v in j["answers"].items()}, "usage": j.get("usage"), "model": j.get("model")}
        except urllib.error.HTTPError as e:
            last = f"HTTP {e.code}: {e.read()[:200]!r}"
            if e.code < 500 and e.code != 429: break
        except Exception as e:
            last = str(e)
        time.sleep(2 ** i)
    return {"id": it["id"], "error": last}
items = [json.loads(l) for l in open(src)]
done = set()
if os.path.exists(dst):
    for l in open(dst):
        j = json.loads(l)
        if "error" not in j: done.add(j["id"])
todo = [it for it in items if it["id"] not in done]
print(f"{len(todo)} to send ({len(done)} done)", flush=True)
with open(dst, "a") as o, ThreadPoolExecutor(workers) as ex:
    for k, res in enumerate(ex.map(request, todo)):
        o.write(json.dumps(res, ensure_ascii=False) + "\n"); o.flush()
        if "error" in res: print("ERR", res["id"], res["error"], flush=True)
        if (k + 1) % 100 == 0: print(k + 1, flush=True)
