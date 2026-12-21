// Plot data (rStats.js/plot, from 1.21.0): the values R's plots draw, as arrays of rows for any JavaScript plotting
// library (Observable Plot, Vega-Lite and ECharts take rows; fromRows in /descriptive turns them into columns for
// Plotly). Not in dist/rstats.js, as the other areas from 1.7.0 on.

export type { PlotRow, PlotMeta, PlotData } from "../plot/types.js";
export {
  survPlotData, cumincPlotData, rocPlotData, type SurvPlotDataOptions, type SurvStepRow, survTableData, coxphForestData,
  type SurvTableDataOptions,
} from "../plot/survival.js";
export {
  forestPlotData, funnelPlotData, netgraphData, labbePlotData, baujatPlotData, type ForestPlotDataOptions,
  type FunnelPlotDataOptions, type NetgraphInput, type LabbePlotDataOptions,
} from "../plot/meta.js";
export { qqPlotData, densityPlotData, boxplotData, ecdfPlotData, histPlotData } from "../plot/distribution.js";
export {
  lmDiagnosticsData, coefPlotData, predictionBandData, acfPlotData, forecastPlotData, type LmDiagnosticsDataOptions,
  type ForecastPlotDataOptions,
} from "../plot/models.js";
export { dendrogramData, biplotData, type DendrogramDataOptions, type BiplotDataOptions } from "../plot/multivariate.js";
export { emmipData, emmPlotData, type EmmipDataOptions, type EmmPlotDataOptions } from "../plot/emmeans.js";
export { ordinalProbData, type OrdinalProbDataOptions, type OrdinalProbRow } from "../plot/ordinal.js";
export { blandAltmanPlotData, qccPlotData, cusumPlotData, ewmaPlotData } from "../plot/quality.js";
