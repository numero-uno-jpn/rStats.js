// The demo's examples computed off the page's thread (a module worker started by demo/examples.js), so that the page
// stays responsive while the slow ones run. It imports the same library files as the page, runs the examples one by
// one in the order asked, and posts each result as soon as it is known.
//
//   page -> worker  { type: "start", urls: { lib, areas: [...], areaRandom }, examples: [{ id, js, data? }], order: [id],
//                     held: [id] }
//                   { type: "front", ids: [id] }      run these next (the tab just opened; held ones among them too)
//                   { type: "release" }               run the held examples after the others
//                   { type: "run", id, code }         the [Run] button: run code as a console would (runCode)
//                   (the [Run] modal starts a worker of its own, with no examples)
//   worker -> page  { type: "ready" }  |  { type: "result", id, value | jsError | jsErrorKey }  |  { type: "done" }
//                   { type: "ran", id, ok, value | name + message, logs, ms }
//                   { type: "failed", message }       the library could not be loaded (the page computes instead)
//
// The examples of a sample dataset (`data`: an id of datasets/catalog.json) are held until the page asks for them: their
// files are fetched only then (demo/datasetSource.js), each once, and the example runs with its columns as `d`.

import { makeRunner, mergeLib, runCode } from "./exampleEval.js";
import { loadDataset, resolveFetches } from "./datasetSource.js";

let queue = [];
let held = new Set();
let byId = new Map();
let run = null;
let merged = null;
let busy = false;
/** Resolved once "start" has loaded the library and the examples: "front" and "release" wait for it */
let markStarted;
const started = new Promise((resolve) => (markStarted = resolve));

/** An example's result: with the columns of its dataset when it has one (an error to show when they cannot be read) */
async function compute(ex) {
  if (!ex.data) return run(ex.js);
  let d;
  try {
    d = (await loadDataset(ex.data, merged.readCsv)).data;
  } catch (e) {
    return { jsError: `${e?.name ?? "Error"}: ${e?.message ?? e}` };
  }
  return run(ex.js, { d });
}

function next() {
  if (busy) return;
  busy = true;
  // one example per task, so that a "front" message is read between two examples
  const step = async () => {
    const id = queue.shift();
    if (id === undefined) {
      busy = false;
      postMessage({ type: "done" });
      return;
    }
    postMessage({ type: "result", id, ...(await compute(byId.get(id))) });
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
    byId = new Map(data.examples.map((e) => [e.id, e]));
    held = new Set((data.held ?? []).filter((id) => byId.has(id)));
    queue = data.order.filter((id) => byId.has(id) && !held.has(id));
    postMessage({ type: "ready" });
    markStarted();
    next();
  } else if (data.type === "run") {
    if (!merged) return postMessage({ type: "ran", id: data.id, ok: false, name: "Error", message: "The library is not loaded", logs: [], ms: 0 });
    let res;
    try {
      // a sample dataset's load line: its text fetched first (the code runs as a script, without await)
      const { code, vars } = await resolveFetches(data.code);
      res = runCode(merged, code, vars);
    } catch (e) {
      res = { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs: [], ms: 0 };
    }
    try {
      postMessage({ type: "ran", id: data.id, ...res });
    } catch (e) {
      // a value the structured clone cannot carry
      res = { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs: res.logs, ms: res.ms };
      postMessage({ type: "ran", id: data.id, ...res });
    }
  } else if (data.type === "front") {
    await started;
    const ids = new Set(data.ids);
    const front = data.ids.filter((id) => held.has(id) || queue.includes(id));
    for (const id of front) held.delete(id);
    queue = [...front, ...queue.filter((id) => !ids.has(id))];
    next();
  } else if (data.type === "release") {
    await started;
    queue = [...queue, ...held];
    held.clear();
    next();
  }
};
