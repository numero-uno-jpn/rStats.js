// webR and rStats.js: bytes loaded and the time of a t test (docs/comparison.md): node comparison-webr.mjs <folder with playwright>
// Headless Chromium, files served from this machine: bytes fetched and time to the first result, webR and rStats.js.
import http from "node:http"; import { readFileSync, existsSync, statSync } from "node:fs"; import { gzipSync } from "node:zlib"; import { createRequire } from "node:module";
const { chromium } = createRequire(process.argv[2] + "/package.json")("playwright");
const T = { js: "text/javascript", mjs: "text/javascript", wasm: "application/wasm", html: "text/html", json: "application/json" }; let log = [];
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/") { r.setHeader("content-type", "text/html"); return r.end("<!doctype html><title>x</title>"); }
  const f = "." + u; if (u.includes("..") || !existsSync(f) || statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  const b = readFileSync(f); log.push([u, b.length, gzipSync(b).length]); r.setHeader("content-type", T[f.split(".").pop()] ?? "application/octet-stream"); r.end(b); });
await new Promise((k) => srv.listen(0, "127.0.0.1", k)); const base = `http://127.0.0.1:${srv.address().port}`;
const sum = () => `${log.length} files, ${(log.reduce((s, e) => s + e[1], 0) / 1e6).toFixed(2)} MB raw, ${(log.reduce((s, e) => s + e[2], 0) / 1e6).toFixed(2)} MB gzip`;
const b = await chromium.launch(); console.log("chromium", b.version());
const webr = async (base) => { const t0 = performance.now(); const { WebR, ChannelType } = await import(base + "/node_modules/webr/dist/webr.js"); const w = new WebR({ baseUrl: base + "/node_modules/webr/dist/", channelType: ChannelType.PostMessage }); await w.init(); const t1 = performance.now();
  const p = await w.evalRNumber("t.test(c(5.1,4.9,6.2,5.8,6.0,5.5), c(4.1,4.5,5.0,4.8,4.3))$p.value"); const t2 = performance.now(); let t = performance.now(); for (let i = 0; i < 50; i++) await w.evalRNumber("t.test(c(5.1,4.9,6.2,5.8,6.0,5.5), c(4.1,4.5,5.0,4.8,4.3))$p.value"); const per = (performance.now() - t) / 50; return { init: t1 - t0, first: t2 - t0, per, p, v: await w.evalRString("R.version.string") }; };
const rs = async (base) => { const t0 = performance.now(); const { tTest } = await import(base + "/o_tt.js"); const p = tTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]).pValue; const first = performance.now() - t0; const t = performance.now(); for (let i = 0; i < 2000; i++) tTest([5.1, 4.9, 6.2, 5.8, 6.0, 5.5], [4.1, 4.5, 5.0, 4.8, 4.3]); return { first, per: (performance.now() - t) / 2000, p }; };
for (const [n, f] of [["webR", webr], ["rStats", rs]]) for (let k = 0; k < 3; k++) { log = []; const c = await b.newContext(), p = await c.newPage(); await p.goto(base); try { console.log(n, JSON.stringify(await p.evaluate(f, base)), sum()); } catch (e) { console.log(n, e.message.slice(0, 300)); } if (k === 0) console.log("   ", log.sort((a, b) => b[1] - a[1]).slice(0, 5).map((e) => e[0].split("/").pop() + " " + e[1]).join(", ")); await c.close(); }
await b.close(); srv.close();
