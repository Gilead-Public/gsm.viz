# timeSeries

Renders a time-series chart showing metric trends across snapshot dates.  
Supports continuous (score/numerator) and discrete (flag/risk-count) data
types, optional confidence-interval bands, threshold annotations, box-plot
or violin distribution overlays, and per-group line highlighting.

---

## Signature

```js
gsmViz.timeSeries(
    element,
    results,
    config,
    thresholds,
    intervals,
    groupMetadata
);
```

| Parameter       | Type             | Default | Description                                                      |
| --------------- | ---------------- | ------- | ---------------------------------------------------------------- |
| `element`       | `Node \| string` | —       | DOM element or CSS selector in which to render the chart         |
| `results`       | `Array`          | —       | Analysis results — one object per group ID per snapshot date     |
| `config`        | `Object`         | `null`  | Chart configuration (see [Config options](#config-options))      |
| `thresholds`    | `Array`          | `null`  | Optional threshold annotation values (may vary by snapshot date) |
| `intervals`     | `Array`          | `null`  | Optional confidence-interval data                                |
| `groupMetadata` | `Array`          | `null`  | Optional group-level metadata                                    |

**Returns** a Chart.js chart instance.

---

## Config options

All properties are optional and merged with the defaults shown below.

| Key                        | Type                  | Default                                        | Description                                                                                 |
| -------------------------- | --------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `x`                        | `string`              | `'SnapshotDate'`                               | Data field mapped to the x-axis                                                             |
| `xType`                    | `string`              | `'category'`                                   | Scale type for x-axis                                                                       |
| `xLabel`                   | `string`              | `'Snapshot Date'`                              | x-axis label                                                                                |
| `y`                        | `string`              | `'Score'`                                      | Data field mapped to the y-axis (`'Score'`, `'Numerator'`, `'Metric'`, or flag/risk fields) |
| `yType`                    | `string`              | `'linear'`                                     | Scale type for y-axis                                                                       |
| `yLabel`                   | `string`              | _(derived from `y` and `dataType`)_            | y-axis label                                                                                |
| `color`                    | `string`              | `'Flag'`                                       | Data field used to colour lines                                                             |
| `dataType`                 | `string`              | _(derived)_                                    | `'continuous'` or `'discrete'` — auto-detected from `y` field                               |
| `distributionDisplay`      | `string`              | `'boxplot'`                                    | Aggregate distribution overlay: `'boxplot'`, `'violin'`, or `'none'` for no distribution    |
| `metricFormat`             | `string\|null`        | `null`                                         | d3 format for ticks and tooltip values in Study metric charts, e.g. `'.1%'`                 |
| `discreteUnit`             | `string\|null`        | `null`                                         | Unit label for discrete data (`'Metric'` or `'Site'`)                                       |
| `aggregateLabel`           | `string`              | `'Study'`                                      | Label for the study-level aggregate series                                                  |
| `annotateThreshold`        | `boolean`             | _(true when thresholds provided)_              | Draw threshold annotation lines                                                             |
| `GroupLevel`               | `string`              | `'Site'`                                       | Group level label                                                                           |
| `groupLabelKey`            | `string`              | `'InvestigatorLastName'`                       | Field used as the group display label                                                       |
| `groupParticipantCountKey` | `string`              | `'ParticipantCount'`                           | Field holding participant count                                                             |
| `groupTooltipKeys`         | `Array\|null`         | `null`                                         | Extra fields shown in the group tooltip                                                     |
| `resultTooltipKeys`        | `Array`               | `['Score','Metric','Numerator','Denominator']` | Fields shown in the result tooltip                                                          |
| `selectedGroupIDs`         | `string\|Array\|null` | `null`                                         | Pre-selected group ID(s) to highlight                                                       |
| `displayLegend`            | `boolean`             | `true`                                         | Show the legend; `false` hides it, flag entries included                                    |
| `displayTitle`             | `boolean`             | `false`                                        | Show the auto-generated chart title                                                         |
| `maintainAspectRatio`      | `boolean`             | `false`                                        | Passed to Chart.js                                                                          |
| `theme`                    | `Object\|null`        | `null`                                         | Chart styling; see [Theme](#theme)                                                          |

### Callbacks

| Key             | Signature         | Default behaviour    |
| --------------- | ----------------- | -------------------- |
| `hoverCallback` | `(datum) => void` | no-op                |
| `clickCallback` | `(datum) => void` | `console.log(datum)` |

### Study-level tooltips

When `GroupLevel` is `'Study'`, a point's tooltip shows the metric value, its confidence interval, and the numerator and denominator. The interval bounds come from `lowerCI` and `upperCI` on the result row, or from the `intervals` argument (`LowCI` and `UpCI` rows), which replaces the row's own bounds.

-   A bound is present when it is a finite number or a numeric string, including `0`. A blank string, `'NA'`, `null`, or a non-finite value counts as missing.
-   When both bounds are missing, the tooltip leaves out the confidence-interval line.
-   When one bound is missing, it shows `—` in its place, for example `Confidence Interval: (—, 0.050)`.
-   A zero bound is shown as a value: `0.000`.
-   In a Study metric chart (`GroupLevel: 'Study'` and `y: 'Metric'`), `metricFormat` sets the format of the metric value and the bounds, for example `'.1%'` for `Eligibility: 3.7%`. The numerator and denominator keep their count format. Without it, values use three decimals. It needs a numeric y-axis (`yType` `'linear'` or `'logarithmic'`): with any other `yType` it throws, because a category axis would label its ticks with their positions, not rates. It has no effect on other charts, but an invalid specifier throws on any chart.

### Missing values in Study metric charts

In a Study metric chart (`GroupLevel: 'Study'` and `y: 'Metric'`), a snapshot whose `Metric` is missing leaves a gap in the selected line instead of being drawn as 0. A value counts as missing by the same rule as the interval bounds above, so `0` and `'0'` are drawn as 0. The snapshot stays on the x-axis. Other charts, including Study charts of `Score` or `Numerator`, keep converting values with `Number()` and joining the line across gaps, as before: `null` and blank strings are drawn as 0, and non-numeric strings such as `'NA'` become `NaN` and get no point.

Pass one row per snapshot. For the gap to have no point and no tooltip, other layers must not draw there:

-   set `distributionDisplay: 'none'`, because the distribution draws missing values as 0;
-   leave `Flag` as `null` on the rows, so no flagged points are drawn;
-   pass `null` for `intervals`. An empty array still switches the chart to its confidence-interval layout.

### Theme

`theme` styles the chart. Every key is optional, and an unset or `null` key keeps the default look. An unknown key, or a value of the wrong type, throws.

| Key               | Type         | Applies to                                                 | Default                                                    |
| ----------------- | ------------ | ---------------------------------------------------------- | ---------------------------------------------------------- |
| `lineColor`       | `string`     | The selected group's line and its legend swatch            | black at 50% opacity                                       |
| `lineWidth`       | `number` ≥ 0 | The selected group's line and its legend swatch            | line 3; swatch 3 in the Site legend, 1 in the Study legend |
| `pointColor`      | `string`     | The selected group's points, fill and border               | flag colour with a black border                            |
| `pointRadius`     | `number` ≥ 0 | The selected group's points                                | `3`                                                        |
| `textColor`       | `string`     | Tick labels, axis titles, legend labels and chart title    | Chart.js default                                           |
| `gridColor`       | `string`     | Grid lines; the axes have no border line                   | Chart.js default                                           |
| `fontFamily`      | `string`     | All chart text, including the tooltip and threshold labels | Chart.js default; `roboto` in the tooltip                  |
| `fontSize`        | `number` > 0 | Tick labels, legend labels and the tooltip body            | 12                                                         |
| `titleFontSize`   | `number` > 0 | Axis titles, the chart title and the tooltip title         | 12; 16 in the tooltip                                      |
| `tooltip`         | `Object`     | The tooltip box (see below)                                | translucent white box, black border and text               |
| `backgroundColor` | `string`     | Canvas background; `'transparent'` allowed                 | `'white'`                                                  |

`lineWidth` changes only the line: the points keep their 1-pixel border.

`tooltip` takes `backgroundColor`, `borderColor` and `textColor` (strings); other keys throw. Font keys merge into the existing fonts, so setting only `fontFamily` keeps the tooltip's bold weight, sizes and line height. Threshold labels take `fontFamily` and keep their size.

---

## Helper methods

After instantiation the chart exposes `chart.helpers`:

| Method                                                                     | Description                                                                |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `updateData(chart, results, config, thresholds, intervals, groupMetadata)` | Replace the underlying data and config and re-render; pass the chart first |
| `updateSelectedGroupIDs(groupIDs)`                                         | Highlight one or more groups without a full data reload                    |

`updateData` rebuilds the chart from the config it receives, so a `theme`, `metricFormat` or `displayLegend` left out of that config returns to its default. `updateSelectedGroupIDs` keeps the current config, including the theme, format and Study metric gaps. It rebuilds the datasets without the `intervals` data, so use it on charts drawn without intervals.

---

## Usage

```html
<script src="https://d3js.org/d3.v7.min.js"></script>
<script src="path/to/index.js"></script>

<div id="chart"></div>

<script>
    d3.csv('results.csv').then(function (results) {
        const chart = gsmViz.default.timeSeries(
            document.getElementById('chart'),
            results,
            {
                y: 'Score',
                displayTitle: true,
                clickCallback: function (datum) {
                    console.log('Clicked group:', datum.GroupID);
                },
            }
        );
    });
</script>
```

### Study-level proportion

One study's rate at each snapshot, as a percentage, with gaps where the rate is missing and the host's colours. Each row is the study's result for one snapshot, with `Metric: null` where the rate isn't usable and `Flag: null`. Each row's `GroupID` must match the ID in `selectedGroupIDs`; the study's `StudyID` alone doesn't select it, and the chart then draws no selected line.

```js
gsmViz.default.timeSeries(
    element,
    studyRows,
    {
        ...metricMetadata, // MetricID, Metric, Numerator, Denominator, …
        GroupLevel: 'Study',
        y: 'Metric',
        selectedGroupIDs: ['STUDY001'],
        distributionDisplay: 'none',
        displayLegend: false,
        metricFormat: '.1%',
        theme: {
            lineColor: '#0e6e64',
            textColor: '#55605b',
            gridColor: '#dde3e0',
            fontFamily: '"Source Sans 3", sans-serif',
            fontSize: 11,
            backgroundColor: 'transparent',
        },
    },
    null,
    null
);
```

### Updating the chart

```js
// Highlight a specific site
chart.helpers.updateSelectedGroupIDs('SITE-007');

// Reload with new snapshot data
chart.helpers.updateData(
    chart,
    newResults,
    chart.data.config,
    newThresholds,
    null,
    groupMetadata
);
```

---

## Live examples

-   [Time Series (continuous)](../timeSeriesContinuous/ ':ignore')
-   [Time Series (with confidence intervals)](../timeSeriesWithCI/ ':ignore')
-   [Time Series (Study proportion, light and dark)](../timeSeriesStudyProportion/ ':ignore')
