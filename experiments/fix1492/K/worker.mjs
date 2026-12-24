import { parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";
import { variants } from "./engine.mjs";
const lib = await import(pathToFileURL(workerData.bundle).href);
const { default: make } = await import(pathToFileURL(workerData.file).href);
const cases = make(lib);
lib.setWarningHandler?.(() => {});
const called = new Set();
const m = new Proxy(lib, { get: (t, k) => typeof t[k] !== "function" || typeof k !== "string" ? t[k] : (...a) => { const r = t[k](...a); called.add(k); return r; } });
const enc = (v) => typeof v === "number" && !Number.isFinite(v) ? String(v) : v;
let index = 0;
for (const c of cases) {
  if (workerData.only && !workerData.only.some((o) => c.id === o || (o.endsWith("*") && c.id.startsWith(o.slice(0, -1))))) continue;
  const key = c.id; let v;
  parentPort.postMessage({ start: `${key} base`, index });
  if (index >= workerData.from) {
    called.clear();
    v = variants(m, c); const b = v.base(), errors = Object.entries(b).filter(([, r]) => r && typeof r === "object" && Object.keys(r).length === 1 && "error" in r).map(([k, r]) => `${k}: ${r.error}`);
    parentPort.postMessage({ base: key, errors, called: [...called] });
  } else v = variants(m, c);
  index++;
  for (const it of v.list) {
    if (index++ < workerData.from) continue;
    if (workerData.kinds && !workerData.kinds.includes(it.kind)) continue;
    if (workerData.variant && !it.name.includes(workerData.variant)) continue;
    parentPort.postMessage({ start: `${key} | ${it.kind} | ${it.name}`, index: index - 1 });
    const t = performance.now(); let r;
    called.clear();
    try { r = it.go(); } catch (e) { parentPort.postMessage({ internal: `${key} ${it.name}: ${e.stack}` }); continue; }
    parentPort.postMessage({ done: { case: key, kind: it.kind, variant: it.name }, ms: performance.now() - t, called: [...called], checked: r.checked,
      findings: JSON.parse(JSON.stringify(r.out, (k, x) => enc(x))) });
  }
}
parentPort.postMessage({ end: true });
