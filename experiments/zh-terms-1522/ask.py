import json,os,re,subprocess,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
T=os.environ["T"]+"/zh/"
MODELS=["deepseek/deepseek-v4.1-flash-1214","z-ai/glm-5.3-flash","minimax/minimax-m3.1-flash"]
Q1="""你是熟悉生物统计学和流行病学的中文审校者。一个统计软件的界面需要下列英文术语的简体中文译名:

1. risk ratio (两组事件发生概率之比)
2. hazard ratio (Cox 模型中两组瞬时事件率之比)
3. odds ratio
4. rate ratio (两组单位人时发生率之比)

同一界面会同时出现这四个术语, 读者必须能区分它们。请对每个术语回答: 推荐译名; 其他通用译名; 哪些译名会与另外三个术语混淆。请说明依据 (国家标准、全国科学技术名词审定委员会、教材等); 不确定的依据请直接写"不确定", 不要编造。请简短作答。"""
P="spec/rstats-cs/locales/";items=[]
fix=json.load(open(os.environ["T"]+"/ratio.json"))["zh-Hans"]
for f in("causal","tests"):
    en=json.load(open(P+"en/"+f+".json"))["messages"];zh=json.load(open(P+"zh-Hans/"+f+".json"))["messages"]
    items+=[(en[k],zh[k]["text"]) for k in fix if k in en]
R=json.load(open("docs/references/references.json"));R=R if "zou2004" in R else R["references"]
R=R if isinstance(R,dict) else {(x.get("id") or x.get("key")):x for x in R}
for k in "katz_baptista_azen_pike1978 miettinen_nurminen1985 greenland_robins1985 sato_greenland_robins1989 zou2004".split(): items.append((R[k]["note"]["en"],R[k]["note"]["zh-Hans"]))
clean=lambda s: re.sub(r"rStats\.js",lambda m:"the software",s)
Q2="""你是熟悉生物统计学和流行病学的中文审校者。下面是一个统计软件的 %d 条英文原文和简体中文译文。请逐条检查译文: 有无误译、术语错误、术语前后不一致或不自然的表达。只列出有问题的条目, 写明: 编号; 原译; 建议译文; 理由; 严重程度 (误译 / 术语 / 文风)。没有问题的条目不必列出, 不要为了提意见而提意见。最后用一句话给出总体评价。

"""%len(items)+"\n\n".join("[%d]\nEN: %s\nZH: %s"%(i+1,clean(e),clean(z).replace("the software","本软件")) for i,(e,z) in enumerate(items))
if "--send" not in sys.argv: print(len(items),len(Q1),len(Q2));print(Q2[:1900]);print("rStats" in Q1+Q2);sys.exit()
key=next((l.strip() for l in open(os.path.expanduser("~/.config/openrouter/key")) if l.strip() and not l.lstrip().startswith("#")),"")
if not key: sys.exit("キーがない")
LIMIT={x["id"]:min(131072,x["top_provider"].get("max_completion_tokens") or 65536) for x in json.load(urllib.request.urlopen("https://openrouter.ai/api/v1/models",timeout=30))["data"] if x["id"] in MODELS}
print(LIMIT)
def ask(a):
    m,n,q=a
    b=json.dumps({"model":m,"messages":[{"role":"user","content":q}],"max_tokens":LIMIT[m],"temperature":0.2}).encode()
    try:
        r=json.load(urllib.request.urlopen(urllib.request.Request("https://openrouter.ai/api/v1/chat/completions",b,{"Authorization":"Bearer "+key,"Content-Type":"application/json"}),timeout=280))
        json.dump(r,open(T+m.split("/")[0]+"-"+n+".json","w"),ensure_ascii=False);return m,n,r["choices"][0]["finish_reason"],r.get("usage",{}).get("cost")
    except Exception as e: return m,n,"ERR",getattr(e,"code",type(e).__name__)
with ThreadPoolExecutor(6) as x:
    for r in x.map(ask,[(m,n,q) for m in MODELS for n,q in(("terms",Q1),("texts",Q2))]): print(*r)
