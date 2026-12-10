# NEWS

## gsm.viz 2.5.0 (Release Candidate)

### New: `points` Module

- Add the generic `points(element, data, spec)` entry point with strict numeric x/y mappings, optional stable row keys, responsive Chart.js scatter rendering, linear axis labels, chart title/caption labels, and an accessible canvas text alternative (#559, #567, #568, #569).
- Add ordered categorical color mappings, named and fallback palettes, legend titles, stable empty ordered groups, and a neutral missing-value level to `points` (#570).
- Add linear/logarithmic point axes with fixed ranges, automatic begin-at-zero behavior, explicit breaks and labels, and strict positive log-domain validation (#571).
- Add row-aware tooltip templates and formatters, Chart.js tooltip callback precedence, and point-only click/hover callbacks with source-row payloads (#572).
- Add continuous point size and opacity mappings with area-correct radius scaling, clamped alpha ranges, equal-domain handling, and deterministic hover radii (#573).
- Add discrete point shapes, named and ordered shape scales, actual color/shape combination legends, neutral missing markers, and encoded-value accessibility text (#574).
- Add x/y reference lines and strict external auxiliary line layers with grouped styling, automatic-domain participation, and interaction-safe legend controls (#575).
- Add selective point labels with source-field text, static/field/predicate filtering, formatter payloads, and configurable positioning and typography (#576).
- Add keyed point and color-group selection with click/multiple modes, programmatic helpers, persistent tooltip identity, undimmed legends, and keyboard/live-status accessibility (#577).
- Add in-place `updateData` and deep partial `updateSpec` helpers with full-pipeline rebuilds, typed hidden-group restoration, dynamic plugin/keyboard lifecycle handling, and deliberate stale-selection cleanup (#578).
- Add optional x/y zoom and pan controls plus an opaque PNG export helper with deterministic title- or axis-derived filenames to `points` (#579).
- Add `facetPoints(element, data, spec)` for ordered and explicitly empty point-chart small multiples with independently fixed/free numeric axes, global composite legends, typed legend synchronization, keyed hover/selection, facet-aware callbacks, and safe full-grid rerendering (#580, #581).
- Add optional `scales.size.domain` and `scales.opacity.domain` to `points` for fixed continuous aesthetic domains, and keep numeric and string color levels such as `1` and `'1'` distinct in explicit color orders (#581).
- Qualify Status Tracker, Premature Deaths, and `Visualize_Scatter` migration contracts; add facet-specific auxiliary curves that reject unmatched facet rows and cross-facet child updates, explicit facet context in accessible summaries, combined edge regressions, and a non-thresholded 10,000-point render/update benchmark (#582).

### New: `metricOverview` Module

- Add `metricOverview(element, data, spec)`: one metric's value, numerator and denominator for one group, labelled from its `Reporting_Metrics` row and shown as given in its `Reporting_Results` row, never recalculated. The spec chooses the study, group level, group and snapshot, the list fields, labels, d3-format number formats and the text for unavailable values and the empty state. A `header` layout gives the bar-chart header (metric name, percent, numerator / denominator), and its builder is exported for reuse by other widgets. The header takes keyboard focus and shows the numerator and denominator labels while focused (#618).

### New: `metricDistribution` Module

- Add the `metricDistribution(element, data, spec)` widget, which displays one metric's `Reporting_Distributions` rows at one group as Layout A horizontal bars under the `metricOverview` header (configurable through `spec.header`): sections per source and variable (numerator first by default), bars by descending count with "Not recorded" last, a top-N limit collapsing the rest into "+ k more", one value per bar by default (counts for reason sections, one percentage of a named population for status sections) with business labels, status colours with a neutral fallback, automatic footnotes, and empty and missing states. The widget never sums rows (#619).

### `bars`

- Add `theme.dynamicValueAxis` so the value axis of `fill` and percent bar charts fits the visible categories instead of a fixed 0–100% (#606).
- Give zero-value bars a 2px minimum length so they stay visible and can be hovered and clicked; stacked categories hide zero segments beside visible nonzero data to avoid slivers, restoring them when legend groups are hidden. Set `theme.minBarLength: 0` to restore zero-length bars (#564).
- Extend the value axis so outside total labels on the longest bar are no longer clipped at the chart edge (#565).
- Keep fill groups hidden via the legend hidden after `updateData`, including dynamic category axis filtering (#616).
- Re-run the total-label layout pass after a resize even when the same labels stay displayed, so a layout-dependent `font` or `formatter` callback is remeasured against the chart's new size instead of clipping (#644).
- Fix the `avoidCategoryOverlap` datalabel heuristic: compare label height (not width) to bar height on horizontal bars; stop reusing a stale cached datalabel text across renders so an active-state-dependent `formatter` updates on hover; normalize string `lineHeight` forms (`'normal'`, `'16px'`, `'150%'`) the same way Chart.js's `toFont()` does; resolve scriptable (function) `font` values before measuring height; and measure multi-line `formatter` results (arrays or embedded newlines) as that many lines instead of one (#650).

### `groupOverview`

- Add an optional comparison risk score column (`ComparisonRiskScoreMetricID`, `ComparisonRiskScoreLabel`) shown alongside the Site-level Risk Score column when the metric is present in `results`, so current and action-weighted site risk scores can be rendered side by side (#620).
- Fix the default `SiteRiskScoreURL` (and its fallback in the risk score tooltip), which still pointed at the pre-rename `gilead-biostats.github.io` host, to `gilead-public.github.io` (#566).

### `timeSeries`

- Add `metricFormat`, a d3 format (e.g. `'.1%'`) for the y-axis ticks and the tooltip's metric value and interval bounds in Study metric charts (`GroupLevel: 'Study'`, `y: 'Metric'`). It needs a numeric y-axis and has no effect on other charts; an invalid specifier throws (#645).
- Add `displayLegend` (default `true`); `false` hides the legend (#645).
- Document `distributionDisplay: 'none'` as the way to draw no distribution (#645).
- Add `theme` to style the selected line, points and legend swatch, text, grid, fonts, tooltip and background, including `backgroundColor: 'transparent'`. Unknown keys and wrong types throw (#645).
- **Behaviour change:** a Study tooltip leaves out the confidence-interval line when both bounds are missing, instead of showing "(NaN, NaN)", and shows `—` for one missing bound. A blank or non-finite bound counts as missing instead of being shown as 0.000 (#645).
- **Behaviour change:** in a Study metric chart, a missing `Metric` leaves a gap in the selected line instead of being drawn as 0. The selected line in Study charts of `Score` or `Numerator`, and in Site and Country charts, still draws missing values as before (#645).
- Correct the documented `updateData` signature, which takes the chart as its first argument, and add a light and dark Study proportion example (#645).

### Examples & Documentation

- Rework the `points` examples into a tabbed page: a `scatterPlot`-equivalent scatter demo, a `facetPoints` demo faceted by `MetricID` with fixed/free scales and linked site selection, and a Gapminder-style bubble chart with a year slider and a selectable size metric (#612).

### Infrastructure & Chores

- Migrate GitHub Pages deployment from the legacy branch-based build to the GitHub Actions-based Pages deployment, resolving consistently failing Pages builds that left the live site and PR previews serving stale content (#649).

## gsm.viz 2.4.1

### Bug Fixes

- **bars**: Apply segment label `minSize` guards to both the value-axis length and category-axis thickness, preventing labels from overflowing thin bars (#547)

### Infrastructure & Chores

- Consolidate `AGENTS.md` guidance into `.github/copilot-instructions.md` and keep `CLAUDE.md` linked to the shared instructions (#549)

## gsm.viz 2.4.0 (Release Candidate)

### New: `bars` Module

A brand-new ggplot2-aligned declarative bar chart module (`bars`) that reproduces disparate bar chart implementations across the `gsm` ecosystem, including most functionality in the existing, KRI-specific `barChart` module (#502, #482). Highlights include:

- **Spec-driven API** — define charts with a declarative `spec` object (fill, position, scales, labels, theme, tooltip, etc.)
- **Position modes** — `stack` (default), `fill` (within-category percentage normalization), `dodge` (side-by-side), and layered positioning
- **Stat modes** — `count` (default) and `percent`
- **Dynamic category axis** — legend-driven axis subsetting that hides categories with no visible data (#503)
- **Dynamic sizing** — automatically adjusts chart height based on category count
- **Dense legend** — compact legend with tooltip on hover (#494)
- **Zoom support** — optional `chartjs-plugin-zoom` integration (#524)
- **Tick truncation & rotation** — automatic categorical tick label truncation and rotation for long labels (#531)
- **Selection & highlight API** — programmatic selection/highlight with `selectCategories()`, `highlightCategories()`, and `clearSelection()` methods
- **Click & hover callbacks** — `onClick` and `onHover` hooks for interactive workflows (#488)
- **Reference lines** — generic annotation-based reference lines with customizable styles (#498)
- **Label annotations** — in-bar segment labels, total labels, and dynamic contrast coloring (#487)
- **Top-N limiting** — `spec.nCategories` to show only the top N categories (#493)
- **Captions** — user-defined chart footnotes via `labels.captions` and `labels.captionsOptions`
- **Export to PNG** — `exportImage()` helper for one-click PNG download (#499)
- **Tooltip formatting** — `tooltip.format` and `tooltip.formatter` convenience API with template string support (#489, #515)
- **Custom fill colors** — `scales.fill.colors` named color map (#496)
- **`updateData` / `updateSpec`** — update chart data or spec without full re-render

### New: `facetBars` Module

A new faceting layer for `bars` that renders multiple linked sub-charts (#492):

- **Faceted layout** — split data by a facet variable into separate sub-charts
- **Linked interactions** — hover highlight syncs across all facets
- **Configurable scales** — `facet.scales.x.free` toggles between constant and free category domains
- **Per-facet ordering** — function-based x-axis order per facet panel
- **Chart height control** — `facet.chartHeight` option for sub-chart sizing
- **Selection sync** — selection state synchronized across faceted charts
- **Global category computation** — consistent category ordering across facets

### New: Bar Chart Builder

An interactive UI for constructing `bars` specifications:

- Visual controls for position, fill, sort, scales, tooltip, and export
- Live spec preview with JSON export
- Zoom control integration

### New: Documentation Site

- Docsify-based documentation deployed to gh-pages
- Collapsible navigation sidebar across all example pages
- Module documentation differentiating between metric and generic chart modules

### Enhancements

- **scatterPlot**: Generate scatter bounds on demand with backwards compatibility (#473)
- **examples**: KRI Facet, Retention, and Prevalence chart demonstrations
- **examples**: Side-by-side hover table and click-to-scatter workflows

### Bug Fixes

- **bars**: Preserve legend colors during selection
- **bars**: Harden `truncateLabel` against negative/NaN `maxLength`
- **bars**: Filter unknown fill values when `fill.order` is provided
- **bars**: Coerce labels to string in `reorderDatasets` for type-safe fill ordering
- **bars**: Disable dynamic contrast color for `segment.placement='end'`
- **bars**: Empty dataset data on hide to prevent CategoryScale re-adding labels
- **bars**: Reset container dimensions on every render for `dynamicSizing`
- **facetBars**: Guard `setActiveElements` against undefined chart elements
- **facetBars**: Re-apply `chartHeight` after `bars()` clears container height
- **facetBars**: Restore key variable in `computeGlobalCategories` function-order loop
- **facetBars**: Pin category axis min/max for constant x domain
- **facetBars**: Resolve function `scales.x.order` in `computeGlobalScales`
- **facetBars**: Skip global category injection when `dynamicCategoryAxis` is true
- **scatterPlot**: Generate scatter bounds on demand with backwards compatibility (#473)
- Remove stray `console.log` calls

### Infrastructure & Chores

- Add Husky pre-commit hook to rebundle on every commit
- OS/platform-agnostic npm scripts in `package.json`
- AI agent framework with TDD-first skills (`.agent/`)
- Issue templates for GitHub
- Remove unused React dependencies
- Dependency updates: lodash 4.18.1, esbuild 0.28.1, form-data 4.0.6, picomatch 2.3.2, minimatch 3.1.5, js-yaml 3.14.2, csvtojson 2.0.13, @babel/plugin-transform-modules-systemjs 7.29.4
