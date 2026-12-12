# Question (b) of the Jev check of /format (1.44.2): does the English output show the result's value faithfully?
#   python3 -I run_b.py <items.jsonl> <answers.jsonl> [--workers 4]   (items: id, value (JSON), text (the output))
import json, os, sys, time, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
src, dst = sys.argv[1], sys.argv[2]
workers = int(sys.argv[sys.argv.index("--workers") + 1]) if "--workers" in sys.argv else 4
KEY = open(os.path.expanduser("~/.config/typesafe/key")).read().strip()
COMMON = ("以下は統計ライブラリの関数が返した結果の値 (JSON。数は 6 桁に丸め、長い配列は途中で切ってある) と、それを人が読む形に"
          "表示したものである。表示は数を 4 桁程度に丸め、名前を読みやすい語に置き換え、一部の欄を省くことがある。次の命題が正しいかを判定せよ。")
QUESTIONS = {
    "faithful": "表示に出ている数と名前は、どれも値の対応する欄と一致している: 欄の取り違え、誤った数、入れ替わりがない。",
}
def request(it):
    state = f"結果の値 (JSON):\n{it['value']}\n\n表示:\n{it['text']}"
    qs = {k: {"type": "noul", "instructions": COMMON + "\n命題: " + v} for k, v in QUESTIONS.items()}
    body = json.dumps({"state": state, "model": "jev-latest", "questions": qs}, ensure_ascii=False).encode("utf-8")
    last = None
    for i in range(4):
        try:
            req = urllib.request.Request("https://api.typesafe.ai/v1/systemone", data=body,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {KEY}"})
            with urllib.request.urlopen(req, timeout=60) as r:
                j = json.loads(r.read())
                return {"id": it["id"], "answers": {k: v.get("noul") for k, v in j["answers"].items()}, "usage": j.get("usage")}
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
