// The [Run] button of the JavaScript code blocks: a modal dialog with the code (editable), [Run again] and [Stop], and
// the result in a "Summary" and a "JSON" tab (demo/resultView.js), and first, when the code's calls of the library
// returned results (tests, models), a "Readable" tab with what rStats.js/format prints for each in the page's language
// and the data given to each call (demo/exampleEval.js records the calls; from 1.39.0). The code runs in a module worker of its own
// (demo/exampleWorker.js, the same library files as the page), so the page never blocks; [Stop] terminates the worker
// and starts a fresh one. Without Worker support (or with ?worker=0) the code runs on the page itself.

import { getLang, t } from "./i18n.js";
import { LOCALES } from "./exampleEval.js";
import { inputsView } from "./inputSummary.js";
import { jsonTree, summaryView } from "./resultView.js";
import { h, setChildren, uid } from "./util.js";
import { runCode } from "./exampleEval.js";
import { resolveFetches } from "./datasetSource.js";

/** A run that lasts this long shows a hint to stop it; after the second it is stopped */
const SLOW_MS = 8000;
const TIMEOUT_MS = 120000;

/** Creates the runner of a page: open(code, openerElement) shows the modal. */
export function createRunModal(ctx) {
  let dialog = null;
  let ui = null;

  function build() {
    const titleId = uid("run-title");
    const codeId = uid("run-code");
    const area = h("textarea", { id: codeId, class: "run-code mono", rows: 10, spellcheck: "false", autocomplete: "off", autocapitalize: "off", "data-testid": "run-code", wrap: "off" });
    const runBtn = h("button", { type: "button", class: "btn btn-primary", i18n: "run.again", "data-testid": "run-again" });
    const stopBtn = h("button", { type: "button", class: "btn", i18n: "run.stop", "data-testid": "run-stop", disabled: true });
    const status = h("span", { class: "run-status", role: "status", "aria-live": "polite", "data-testid": "run-status" });
    const out = h("div", { class: "run-out", "data-testid": "run-out" });
    const closeBtn = h("button", { type: "button", class: "btn btn-small run-close", "data-testid": "run-close", i18nAttr: { "aria-label": "run.close" }, text: "×" });
    const titleEl = h("h2", { id: titleId, class: "card-title", "data-testid": "run-title" });
    const badgeHost = h("span", { class: "run-badge" });
    // the panels of the top tabs: the code and its run, format's text of the results, the comparison with R (examples)
    const usePanel = h(
      "div",
      { class: "modal-panel", "data-testid": "modal-panel-use" },
      h("label", { for: codeId, class: "run-label", i18n: "run.code" }),
      area,
      h("p", { class: "hint", i18n: "run.hint" }),
      h("div", { class: "run-actions" }, runBtn, stopBtn, status),
      out,
    );
    const readPanel = h("div", { class: "modal-panel", "data-testid": "modal-panel-readable", hidden: true });
    const cmpPanel = h("div", { class: "modal-panel", "data-testid": "modal-panel-compare", hidden: true });
    const topTabs = h("div", { class: "modal-tabs", role: "tablist" });
    const tabDefs = [
      ["use", "modal.tab.use", usePanel],
      ["readable", "run.tab.readable", readPanel],
      ["compare", "modal.tab.compare", cmpPanel],
    ];
    const tabButtons = tabDefs.map(([id, key, panel], i) => {
      const b = h("button", {
        type: "button",
        role: "tab",
        class: "modal-tab",
        "data-testid": `modal-tab-${id}`,
        i18n: key,
        on: {
          click: () => selectTop(id, false),
          keydown: (e) => {
            const shown = tabDefs.filter((_, k) => !tabButtonsRef[k].hidden);
            const at = shown.findIndex(([x]) => x === id);
            const next = { ArrowRight: at + 1, ArrowLeft: at - 1 }[e.key];
            if (next == null) return;
            e.preventDefault();
            selectTop(shown[(next + shown.length) % shown.length][0], true);
          },
        },
      });
      panel.setAttribute("role", "tabpanel");
      void i;
      return b;
    });
    const tabButtonsRef = tabButtons;
    topTabs.append(...tabButtons);
    const dlg = h(
      "dialog",
      { class: "run-dialog", "aria-labelledby": titleId, "data-testid": "run-modal" },
      h(
        "div",
        { class: "run-box" },
        h("header", { class: "run-head" }, h("div", { class: "run-head-title" }, titleEl, badgeHost), closeBtn),
        topTabs,
        usePanel,
        readPanel,
        cmpPanel,
      ),
    );
    document.body.append(dlg);
    ui = { area, runBtn, stopBtn, status, out, closeBtn, titleEl, badgeHost, readPanel, cmpPanel, tabDefs, tabButtons };
    runBtn.addEventListener("click", run);
    stopBtn.addEventListener("click", stop);
    closeBtn.addEventListener("click", () => dlg.close());
    area.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        run();
      }
    });
    dlg.addEventListener("close", onClose);
    // a click on the backdrop closes it: outside the dialog's rectangle. The target alone does not tell: a long dialog
    // scrolls itself, and a press on its scrollbar has the dialog as its target too (it closed the dialog)
    dlg.addEventListener("mousedown", (e) => {
      if (e.target !== dlg) return;
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    });
    return dlg;
  }

  /** Shows one of the top tabs (use, readable, compare) */
  function selectTop(id, focus) {
    ui.tabDefs.forEach(([x, , panel], k) => {
      const on = x === id;
      ui.tabButtons[k].setAttribute("aria-selected", String(on));
      ui.tabButtons[k].tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
    if (focus) ui.tabButtons[ui.tabDefs.findIndex(([x]) => x === id)].focus();
  }

  // ---------- the readable text (format) of the last run ----------

  let lastReadable = null;
  let readLang = null;
  /** The page's language when the language was chosen: the choice follows the page's when that changes */
  let readLangPage = null;
  let readAs = "text";

  /** The Readable tab: format's text of each result of the last run, in the chosen language and form */
  function renderReadable(running = false) {
    const r = lastReadable;
    // the tab only where there is something to read: a run that returned numbers or arrays only (a distribution's
    // card) has no tab (it showed a notice saying so); while running it waits for the result
    const k = ui.tabDefs.findIndex(([x]) => x === "readable");
    ui.tabButtons[k].hidden = !r?.entries?.length;
    if (!r?.entries?.length) {
      if (!ui.readPanel.hidden) selectTop("use", false);
      setChildren(ui.readPanel, h("p", { class: "notice", "data-testid": "run-readable-none", i18n: running ? "run.running" : "run.readable.none" }));
      return;
    }
    const langs = LOCALES.filter(([l]) => r.entries[0].out?.[`${l}|text`] !== undefined);
    if (readLangPage !== getLang()) readLang = null;
    if (!readLang || !langs.some(([l]) => l === readLang)) readLang = langs.some(([l]) => l === getLang()) ? getLang() : "en";
    readLangPage = getLang();
    const fn = langs.find(([l]) => l === readLang)?.[1];
    const opts = [fn && `locale: ${fn}()`, readAs === "markdown" && `as: "markdown"`].filter(Boolean);
    const langSelect = h(
      "select",
      { id: "run-read-lang", "data-testid": "run-read-lang", on: { change: (e) => ((readLang = e.target.value), renderReadable()) } },
      langs.map(([l]) => h("option", { value: l, text: t(`run.lang.${l}`), selected: l === readLang })),
    );
    const seg = (value, key) =>
      h("button", { type: "button", class: "btn btn-small", "aria-pressed": String(readAs === value), "data-testid": `run-read-${value}`, i18n: key, on: { click: () => ((readAs = value), renderReadable()) } });
    setChildren(
      ui.readPanel,
      h(
        "div",
        { "data-testid": "run-readable" },
        h(
          "div",
          { class: "run-read-controls" },
          h("label", { for: "run-read-lang", class: "run-label", i18n: "run.readable.lang" }),
          langSelect,
          h("span", { class: "run-read-seg", role: "group" }, seg("text", "run.readable.text"), seg("markdown", "run.readable.markdown")),
        ),
        h("p", { class: "hint", i18n: "run.readable.note" }),
        h("pre", { class: "run-console run-read-code", "data-testid": "run-read-code", text: `format(result${opts.length ? `, { ${opts.join(", ")} }` : ""});` }),
        r.entries.map((e) =>
          h(
            "section",
            { class: "run-readable-item", "data-testid": "run-readable-item" },
            h("h4", { class: "run-readable-name mono", text: e.name ?? t("run.readable.last") }),
            h("pre", { class: "run-console run-readable", tabindex: "0", text: e.out?.[`${readLang}|${readAs}`] ?? e.en }),
            e.hints?.length ? h("p", { class: "run-hints mono", "data-testid": "run-hints", text: e.hints.join("\n") }) : null,
            inputsView(e.inputs, "run-inputs"),
          ),
        ),
        r.more > 0 ? h("p", { class: "hint", "data-testid": "run-readable-more", text: t("run.readable.more", r.more) }) : null,
      ),
    );
  }

  // ---------- the worker ----------

  let worker = null;
  let ready = null; // a promise: resolved when the worker has loaded the library
  let opener = null;
  let runId = 0;
  let current = null; // the run in progress: { id, timers, resolve }

  const useWorker = () => typeof Worker === "function" && ctx.libUrls && !ctx.noWorker;

  function startWorker() {
    if (!useWorker()) return null;
    let w;
    try {
      w = new Worker(new URL("./exampleWorker.js", import.meta.url), { type: "module" });
    } catch {
      return null;
    }
    worker = w;
    ready = new Promise((resolve, reject) => {
      w.onmessage = ({ data }) => {
        if (w !== worker) return;
        if (data.type === "ready") resolve();
        else if (data.type === "failed") reject(new Error(data.message));
        else if (data.type === "ran") finish(data);
      };
      w.onerror = (e) => {
        e.preventDefault?.();
        reject(new Error(e.message || "worker error"));
        if (w === worker && current) finish({ id: current.id, ok: false, name: "Error", message: e.message || "worker error", logs: [], ms: 0 });
      };
    });
    ready.catch(() => {});
    w.postMessage({ type: "start", urls: ctx.libUrls, examples: [], order: [] });
    return w;
  }

  function killWorker() {
    worker?.terminate();
    worker = null;
    ready = null;
  }

  // ---------- running ----------

  function setBusy(busy) {
    ui.runBtn.disabled = busy;
    ui.stopBtn.disabled = !busy;
    ui.out.setAttribute("aria-busy", String(busy));
    dialog.dataset.state = busy ? "running" : "idle";
  }

  function clearTimers() {
    if (current) for (const id of current.timers) clearTimeout(id);
  }

  function finish(data) {
    if (!current || data.id !== current.id) return;
    clearTimers();
    current = null;
    setBusy(false);
    show(data);
    // the button that was pressed was disabled while running: focus stays inside the dialog
    if (!dialog.contains(document.activeElement)) ui.runBtn.focus();
  }

  async function run() {
    if (current) return;
    const id = ++runId;
    const code = ui.area.value;
    setBusy(true);
    setChildren(ui.out);
    ui.status.textContent = t("run.running");
    lastReadable = null;
    renderReadable(true);
    current = { id, timers: [] };
    current.timers.push(setTimeout(() => current?.id === id && (ui.status.textContent = t("run.slow")), SLOW_MS));
    current.timers.push(
      setTimeout(() => {
        if (current?.id !== id) return;
        stopRun();
        ui.status.textContent = t("run.timeout", TIMEOUT_MS / 1000);
        setChildren(ui.out, h("p", { class: "error-box", role: "alert", text: t("run.timeout", TIMEOUT_MS / 1000) }));
      }, TIMEOUT_MS),
    );
    if (!useWorker()) {
      // no worker: on the page itself, one task later so that "running" is painted
      // (a sample dataset's load line: its text fetched first, as the worker does)
      setTimeout(async () => {
        let res;
        try {
          const { code: resolved, vars } = await resolveFetches(code);
          res = runCode(ctx.lib, resolved, vars);
        } catch (e) {
          res = { ok: false, name: e?.name ?? "Error", message: String(e?.message ?? e), logs: [], ms: 0 };
        }
        finish({ id, ...res });
      }, 20);
      return;
    }
    if (!worker) startWorker();
    try {
      await ready;
    } catch (e) {
      if (current?.id === id) {
        killWorker();
        finish({ id, ok: false, name: "Error", message: t("run.noLib", e.message), logs: [], ms: 0 });
      }
      return;
    }
    if (current?.id === id) worker.postMessage({ type: "run", id, code });
  }

  /** Ends the run in progress: terminates the worker and starts a fresh one */
  function stopRun() {
    clearTimers();
    current = null;
    setBusy(false);
    if (worker) {
      killWorker();
      startWorker();
    }
  }

  function stop() {
    if (!current) return;
    stopRun();
    ui.status.textContent = t("run.stopped");
    setChildren(ui.out);
    ui.runBtn.focus();
  }

  // ---------- the result ----------

  function show(data) {
    lastReadable = data.ok ? (data.readable ?? null) : null;
    renderReadable();
    setChildren(ui.out);
    ui.status.textContent = data.ok ? t("run.done", Math.round(data.ms * 10) / 10) : t("run.failed");
    if (!data.ok) {
      ui.out.append(
        h("div", { class: "error-box run-error", role: "alert", "data-testid": "run-error" }, h("strong", { class: "mono", "data-testid": "run-error-name", text: data.name }), ": ", h("span", { "data-testid": "run-error-message", text: data.message })),
      );
    }
    const views = [];
    if (data.ok) {
      views.push(["summary", "run.tab.summary", () => summaryView(data.value)], ["json", "run.tab.json", () => jsonTree(data.value)]);
    }
    if (data.logs?.length) {
      views.push([
        "console",
        "run.tab.console",
        () => h("pre", { class: "run-console", tabindex: "0", "data-testid": "run-console", text: data.logs.map((l) => (l.level === "log" || l.level === "info" ? l.text : `${l.level}: ${l.text}`)).join("\n") }),
      ]);
    }
    if (views.length) ui.out.append(tabs(views));
  }

  /** A tablist with the views built when first shown */
  function tabs(views) {
    const list = h("div", { class: "run-tabs", role: "tablist" });
    const panels = [];
    const buttons = [];
    const prefix = uid("run-tab");
    const select = (i, focus) => {
      views.forEach(([, , build], k) => {
        const on = k === i;
        buttons[k].setAttribute("aria-selected", String(on));
        buttons[k].tabIndex = on ? 0 : -1;
        panels[k].hidden = !on;
        if (on && !panels[k].firstChild) panels[k].append(build());
      });
      if (focus) buttons[i].focus();
    };
    views.forEach(([id, key], i) => {
      buttons.push(
        h("button", {
          type: "button",
          role: "tab",
          class: "tab run-tab",
          id: `${prefix}-${id}`,
          "aria-controls": `${prefix}-p-${id}`,
          "data-testid": `run-tab-${id}`,
          i18n: key,
          on: {
            click: () => select(i, false),
            keydown: (e) => {
              const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: views.length - 1 }[e.key];
              if (next == null) return;
              e.preventDefault();
              select((next + views.length) % views.length, true);
            },
          },
        }),
      );
      panels.push(h("div", { role: "tabpanel", id: `${prefix}-p-${id}`, class: "run-panel", "aria-labelledby": `${prefix}-${id}`, "data-testid": `run-panel-${id}`, tabindex: "0" }));
    });
    list.append(...buttons);
    const el = h("div", { class: "run-result" }, list, ...panels);
    select(0, false);
    return el;
  }

  // ---------- opening and closing ----------

  function onClose() {
    clearTimers();
    current = null;
    killWorker();
    const back = opener;
    opener = null;
    if (back?.isConnected) back.focus();
  }

  return {
    /** Puts `to` in the code area in place of `from`, unless the code was edited meanwhile (a formatted version) */
    replaceCode(from, to) {
      if (ui && ui.area.value === from && from !== to) ui.area.value = to;
    },
    /**
     * Shows the modal with `code`, runs it, and returns focus to `from` when it closes. An example card passes
     * `example`: { title (string), badge (element), compare (element of its comparison with R) }; without it the
     * modal is titled "Run the code" and has no comparison tab
     */
    open(code, from, example) {
      if (!dialog) dialog = build();
      opener = from ?? document.activeElement;
      ui.area.value = code;
      setChildren(ui.out);
      ui.status.textContent = "";
      setBusy(false);
      ui.titleEl.textContent = example?.title ?? t("run.title");
      setChildren(ui.badgeHost, example?.badge ?? null);
      setChildren(ui.cmpPanel, example?.compare ?? null);
      ui.tabButtons[ui.tabDefs.findIndex(([x]) => x === "compare")].hidden = !example;
      lastReadable = null;
      selectTop("use", false);
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else dialog.setAttribute("open", "");
      ui.area.focus();
      startWorker();
      run();
    },
  };
}
