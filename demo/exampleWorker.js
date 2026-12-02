// The demo's examples computed off the page's thread (a module worker started by demo/examples.js), so that the page
// stays responsive while the slow ones run. It imports the same library files as the page, runs the examples one by
// one in the order asked, and posts each result as soon as it is known.
//
//   page -> worker  { type: "start", urls: { lib, areas: [...], areaRandom }, examples: [{ id, js }], order: [id] }
//                   { type: "front", ids: [id] }      run these next (the tab just opened)
//                   { type: "run", id, code }         the [Run] button: run code as a console would (runCode)
//                   (the [Run] modal starts a worker of its own, with no examples)
//   worker -> page  { type: "ready" }  |  { type: "result", id, value | jsError | jsErrorKey }  |  { type: "done" }
//                   { type: "ran", id, ok, value | name + message, logs, ms }
//                   { type: "failed", message }       the library could not be loaded (the page computes instead)

import { makeRunner, mergeLib, runCode } from "./exampleEval.js";

let queue = [];
let byId = new Map();
let run = null;
let merged = null;
let busy = false;

function next() {
  if (busy) return;
  busy = true;
  // one example per task, so that a "front" message is read between two examples
  const step = () => {
    const id = queue.shift();
    if (id === undefined) {
      busy = false;
      postMessage({ type: "done" });
      return;
    }
    postMessage({ type: "result", id, ...run(byId.get(id)) });
    setTimeout(step, 0);
  };
  step();
}

self.onmessage = async ({ data }) => {
  if (data.type === "start") {
    try {
      const { lib, areas, areaRandom } = data.urls;
      const [main, ...rest] = await Promise.all([import(lib), ...areas.map((u) => import(u).catch(() => ({}))), import(areaRandom).catch(() => ({}))]);
      merged = mergeLib(main, rest.slice(0, -1), rest.at(-1));
      run = makeRunner(merged);
    } catch (e) {
      postMessage({ type: "failed", message: String(e?.message ?? e) });
      return;
    }
    byId = new Map(data.examples.map((e) => [e.id, e.js]));
    queue = data.order.filter((id) => byId.has(id));
    postMessage({ type: "ready" });
    next();
  } else if (data.type === "run") {
    if (!merged) return postMessage({ type: "ran", id: data.id, ok: false, name: "Error", message: "The library is not loaded", logs: [], ms: 0 });
    let res = runCode(merged, data.code);
    try {
      postMessage({ type: "ran", id: data.id, ...res });
    } catch (e) {
      // a value the structured clone cannot carry
      res = { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs: res.logs, ms: res.ms };
      postMessage({ type: "ran", id: data.id, ...res });
    }
  } else if (data.type === "front") {
    const ids = new Set(data.ids);
    queue = [...queue.filter((id) => ids.has(id)), ...queue.filter((id) => !ids.has(id))];
  }
};
