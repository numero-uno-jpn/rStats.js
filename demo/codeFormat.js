// Formatting and highlighting of the demo's code blocks: JavaScript formatted by Prettier (standalone, with its babel
// and estree plugins), R by demo/rformat.js, both highlighted by highlight.js. The libraries come from jsDelivr, once
// and only when a code block is first shown, with fixed versions (test/browser/demo.mjs answers these URLs with the
// files of node_modules). When a library cannot be loaded or the code cannot be parsed, the code stays as it was.

import { loadScript } from "./plotLibs.js";
import { formatR } from "./rformat.js";

const CDN = "https://cdn.jsdelivr.net/npm";
export const CODE_LIBS = {
  prettier: `${CDN}/prettier@3.10.1/standalone.js`,
  babel: `${CDN}/prettier@3.10.1/plugins/babel.js`,
  estree: `${CDN}/prettier@3.10.1/plugins/estree.js`,
  hljs: `${CDN}/@highlightjs/cdn-assets@11.12.0/highlight.min.js`,
  hljsR: `${CDN}/@highlightjs/cdn-assets@11.12.0/languages/r.min.js`,
};

let hljsReady;
/** highlight.js with JavaScript (in its default build) and R */
function loadHighlight() {
  hljsReady ??= (async () => {
    await loadScript(CODE_LIBS.hljs);
    await loadScript(CODE_LIBS.hljsR);
    if (!window.hljs?.getLanguage("r") || !window.hljs.getLanguage("javascript")) throw new Error("highlight.js did not load");
    return window.hljs;
  })().catch((e) => {
    hljsReady = undefined;
    throw e;
  });
  return hljsReady;
}

let prettierReady;
function loadPrettier() {
  prettierReady ??= (async () => {
    await loadScript(CODE_LIBS.prettier);
    await Promise.all([loadScript(CODE_LIBS.babel), loadScript(CODE_LIBS.estree)]);
    const plugins = [window.prettierPlugins?.babel, window.prettierPlugins?.estree];
    if (!window.prettier?.format || plugins.some((p) => !p)) throw new Error("Prettier did not load");
    return (code, width) => window.prettier.format(code, { parser: "babel", plugins, printWidth: width });
  })().catch((e) => {
    prettierReady = undefined;
    throw e;
  });
  return prettierReady;
}

const LITERAL = /^(\s*)("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|true|false|null|NaN|-?Infinity),?$/;

/**
 * Prettier puts every element of an array of strings on its own line; runs of lines that are each a single literal
 * (a string, a number, true, false, null) at the same indentation are packed into lines of the width, as the R
 * formatter packs a data vector
 */
export function packLiterals(code, width = 80) {
  const out = [];
  let run = null;
  const flush = () => {
    if (!run) return;
    let line = run.ind;
    for (const item of run.items) {
      if (line.trim() && line.length + 1 + item.length > width) {
        out.push(line);
        line = run.ind + item;
      } else line += (line.trim() ? " " : "") + item;
    }
    out.push(line);
    run = null;
  };
  for (const l of code.split("\n")) {
    const m = LITERAL.exec(l);
    if (m && (!run || run.ind === m[1])) {
      run ??= { ind: m[1], items: [] };
      run.items.push(l.trim());
    } else {
      flush();
      if (m) run = { ind: m[1], items: [l.trim()] };
      else out.push(l);
    }
  }
  flush();
  return out.join("\n");
}

/**
 * The code formatted for lines of `width` characters (the width of its block, codeBlock() in util.js); the original
 * when it cannot be parsed or Prettier cannot be loaded
 */
export async function formatCode(lang, code, width = 80) {
  if (lang === "r") {
    try {
      return formatR(code, width);
    } catch {
      return code;
    }
  }
  try {
    const format = await loadPrettier();
    return packLiterals((await format(code, width)).replace(/\n+$/, ""), width);
  } catch {
    return code;
  }
}

/** The code as highlighted HTML, or null when highlight.js cannot be loaded */
export async function highlightCode(lang, code) {
  try {
    const hljs = await loadHighlight();
    return hljs.highlight(code, { language: lang === "r" ? "r" : "javascript", ignoreIllegals: true }).value;
  } catch {
    return null;
  }
}
