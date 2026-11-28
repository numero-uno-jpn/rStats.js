// The area tabs (from 2026-11-28): models, survival and diagnosis, meta-analysis, multivariate analysis, time series
// and causal inference. Each has a card saying what the area covers and where its functions are imported from, and
// the area's example cards (demo/examples.json, compared with R). Before, these examples were all on the tests tab.
// The Models tab also runs aov, TukeyHSD and lm on the user's data (the section moved from the tests tab).

import { exampleSection } from "./examples.js";
import { moreSection } from "./tests.js";
import { h } from "./util.js";

const DOCS = "https://numero-uno-jpn.github.io/rStats.js";

/** Per area: the subpaths its functions come from and a document to read next */
export const AREAS = {
  models: { entries: ["@numero-uno-jpn/rstats", "@numero-uno-jpn/rstats/mixed", "@numero-uno-jpn/rstats/regression", "@numero-uno-jpn/rstats/emmeans"], doc: "docs/r-functions.html" },
  survival: { entries: ["@numero-uno-jpn/rstats"], doc: "docs/r-functions.html" },
  meta: { entries: ["@numero-uno-jpn/rstats"], doc: "docs/r-functions.html" },
  multivariate: { entries: ["@numero-uno-jpn/rstats/multivariate"], doc: "docs/r-functions.html" },
  timeseries: { entries: ["@numero-uno-jpn/rstats/timeseries"], doc: "docs/r-functions.html" },
  causal: { entries: ["@numero-uno-jpn/rstats/causal"], doc: "docs/r-functions.html" },
};

export function createAreaTab(ctx, id) {
  const area = AREAS[id];
  const section = id === "models" && ctx.lib.aov ? moreSection(ctx, "models", { i18n: "tests.kind.models" }) : null;
  const intro = h(
    "div",
    { class: "card area-intro", "data-testid": `area-${id}` },
    h("h2", { class: "card-title", i18n: `tab.${id}` }),
    h("p", { class: "hint", i18n: `area.${id}.intro` }),
    h("p", { class: "hint" }, h("span", { i18n: "area.importFrom" }), " ", ...area.entries.flatMap((e, i) => [i ? ", " : "", h("code", { text: e })])),
    h("p", { class: "hint" }, h("a", { href: `${DOCS}/${area.doc}`, i18n: "area.functions" }), " · ", h("a", { href: `${DOCS}/api/`, i18n: "area.api" })),
  );
  const el = h("div", { class: "tab-body" }, intro, section ? h("div", { class: "sub-panel" }, section.el) : null, exampleSection(ctx, id));
  return { el, update: () => section?.update() };
}
