// The area tabs: models, survival and diagnosis, meta-analysis, multivariate analysis, time series, smoothing, causal
// inference, and sample size and power. Each has a card saying what the area covers and where its functions are
// imported from, a form for its most used functions (demo/areaForms.js) and the area's example cards
// (demo/examples.json, compared with R). The Models tab also runs aov, TukeyHSD and lm on the user's data, and has the
// forms of emmeans, lmer, polr and multinom. The Sample size and power tab has a form for each menu of EZR and
// ReactiveStat (demo/powerForms.js) and the analysis guide's chapter 15 as its document.

import { exampleSection } from "./examples.js";
import { moreSection } from "./tests.js";
import { h, table } from "./util.js";
import { t } from "./i18n.js";
import { createAreaForms } from "./areaForms.js";
import { POWER_MENUS } from "./powerForms.js";

const DOCS = "https://numero-uno-jpn.github.io/rStats.js";

/** Per area: the subpaths its functions come from and a document to read next (and, for some, a chapter of the guide) */
export const AREAS = {
  models: { entries: ["@numero-uno-jpn/rstats", "@numero-uno-jpn/rstats/mixed", "@numero-uno-jpn/rstats/regression", "@numero-uno-jpn/rstats/emmeans"], doc: "docs/r-functions.html" },
  survival: { entries: ["@numero-uno-jpn/rstats"], doc: "docs/r-functions.html" },
  meta: { entries: ["@numero-uno-jpn/rstats"], doc: "docs/r-functions.html" },
  multivariate: { entries: ["@numero-uno-jpn/rstats/multivariate"], doc: "docs/r-functions.html" },
  timeseries: { entries: ["@numero-uno-jpn/rstats/timeseries"], doc: "docs/r-functions.html" },
  smoothing: { entries: ["@numero-uno-jpn/rstats/smoothing"], doc: "docs/r-functions.html" },
  causal: { entries: ["@numero-uno-jpn/rstats/causal"], doc: "docs/r-functions.html" },
  power: { entries: ["@numero-uno-jpn/rstats"], doc: "docs/r-functions.html", guide: "docs/guide/15-sample-size.html" },
};

/**
 * The menus of EZR and ReactiveStat and the form of the Sample size and power tab that covers each (the table of the
 * guide's chapter 15, section 7). A row names the form, so the reader finds the menu they know
 */
function powerMenus() {
  return table(
    ["power.menu.ezr", "power.menu.rs", "power.menu.form"].map((k) => t(k)),
    POWER_MENUS.map(({ form, ezr, rs }) => [ezr ? t(`power.ezr.${ezr}`) : "—", rs.join(t("power.menu.sep")), t(`forms.${form}.title`)]),
    { testid: "power-menus", className: "data-table power-menus" },
  );
}

export function createAreaTab(ctx, id) {
  const area = AREAS[id];
  // (a table of words in the page's language: drawn again when the language changes)
  const menus = id === "power" ? h("div", { "data-testid": "power-menus-host" }, powerMenus()) : null;
  const section = id === "models" && ctx.lib.aov ? moreSection(ctx, "models", { i18n: "tests.kind.models" }) : null;
  const intro = h(
    "div",
    { class: "card area-intro", "data-testid": `area-${id}` },
    h("h2", { class: "card-title", i18n: `tab.${id}` }),
    h("p", { class: "hint", i18n: `area.${id}.intro` }),
    h("p", { class: "hint" }, h("span", { i18n: "area.importFrom" }), " ", ...area.entries.flatMap((e, i) => [i ? ", " : "", h("code", { text: e })])),
    h("p", { class: "hint" }, area.guide ? [h("a", { href: `${DOCS}/${area.guide}`, i18n: `area.${id}.guide` }), " · "] : null, h("a", { href: `${DOCS}/${area.doc}`, i18n: "area.functions" }), " · ", h("a", { href: `${DOCS}/api/`, i18n: "area.api" })),
    menus,
  );
  const forms = createAreaForms(ctx, id);
  const el = h("div", { class: "tab-body" }, intro, section ? h("div", { class: "sub-panel" }, section.el) : null, forms ? h("div", { class: "sub-panel" }, forms.el) : null, exampleSection(ctx, id));
  return {
    el,
    update: () => {
      if (menus) menus.replaceChildren(powerMenus());
      section?.update();
      forms?.update();
    },
  };
}
