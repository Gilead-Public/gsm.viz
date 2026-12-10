# groupOverview

Renders a sortable, filterable HTML table that summarises metric results
across all groups (sites or countries). Each row is one group; each column is
one KRI metric. Cells are colour-coded by flag status and include sparkline
thumbnails. Clicking a cell or group row fires configurable callbacks.

---

## Signature

```js
gsmViz.groupOverview(element, results, config, groupMetadata, metricMetadata);
```

| Parameter        | Type             | Default  | Description                                                 |
| ---------------- | ---------------- | -------- | ----------------------------------------------------------- |
| `element`        | `Node \| string` | `'body'` | DOM element or CSS selector in which to render the table    |
| `results`        | `Array`          | `[]`     | Analysis results — one object per group ID per metric ID    |
| `config`         | `Object`         | `null`   | Table configuration (see [Config options](#config-options)) |
| `groupMetadata`  | `Array`          | `null`   | Optional group-level metadata (name, country, etc.)         |
| `metricMetadata` | `Array`          | `null`   | Optional metric-level metadata (label, description, etc.)   |

**Returns** an HTML table element with an `updateTable` method attached.

---

## Config options

All properties are optional and merged with the defaults shown below.

| Key                           | Type           | Default                                        | Description                                                                                                                                                              |
| ----------------------------- | -------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GroupLevel`                  | `string`       | `'Site'`                                       | Group level label — drives table heading and row labels                                                                                                                  |
| `groupLabelKey`               | `string\|null` | `null`                                         | Field in `groupMetadata` used as the group display label                                                                                                                 |
| `groupParticipantCountKey`    | `string`       | `'ParticipantCount'`                           | Field holding participant count                                                                                                                                          |
| `groupTooltipKeys`            | `Array\|null`  | `null`                                         | Extra fields shown in the group tooltip                                                                                                                                  |
| `resultTooltipKeys`           | `Array`        | `['Score','Metric','Numerator','Denominator']` | Fields shown in the metric cell tooltip                                                                                                                                  |
| `SiteRiskScoreMetricID`       | `string`       | `'Analysis_srs0001'`                           | Metric ID used to compute the site risk score column                                                                                                                     |
| `SiteRiskScoreURL`            | `string`       | _(Gilead docs URL)_                            | Link target for the site risk score column header                                                                                                                        |
| `ComparisonRiskScoreMetricID` | `string\|null` | `null`                                         | Metric ID used to compute an optional comparison risk score column, shown alongside the site risk score (Site-level only, added when the metric is present in `results`) |
| `ComparisonRiskScoreLabel`    | `string`       | `'Adjusted Risk Score'`                        | Column header label for the comparison risk score column                                                                                                                 |

### Risk score columns

The **Risk Score** and comparison (`ComparisonRiskScoreLabel`) columns are
each shown only when _all_ of the following are true:

-   `config.GroupLevel` is `'Site'` (neither column is ever shown for
    country-level or other group levels).
-   `results` contains at least one row whose `MetricID` matches the
    corresponding config option — `SiteRiskScoreMetricID` for the Risk Score
    column, `ComparisonRiskScoreMetricID` for the comparison column. A column
    is omitted entirely (not rendered with empty cells) when no matching row is
    present, or when `ComparisonRiskScoreMetricID` is left as its default
    (`null`).

The two columns are independent: the comparison column can be shown or
hidden without affecting the Risk Score column, and vice versa. The
presence check is evaluated against the full `results` array passed when the
table was first created — `updateTable(results)` re-renders with whatever
subset of rows is passed in, but a previously-shown Risk Score or comparison
column stays visible (with its cells left blank for any group missing a
matching row) rather than disappearing, so toggling data in and out via
`updateTable` does not shift or misalign the other columns. To fully hide a
column (not just its data), create a new table instance with results that
omit the corresponding metric rows (see the "Show adjusted risk score"
control in the Site example, which re-creates the table rather than calling
`updateTable` so the comparison column itself is hidden when unchecked).

Result rows for `SiteRiskScoreMetricID` and `ComparisonRiskScoreMetricID` are
excluded from each group's red/amber/green flag counts and from the signal
tooltips of other metric cells, since they represent an overall score rather
than an individual KRI signal.

### Callbacks

| Key                   | Signature         | Default behaviour    |
| --------------------- | ----------------- | -------------------- |
| `groupClickCallback`  | `(datum) => void` | `console.log(datum)` |
| `metricClickCallback` | `(datum) => void` | `console.log(datum)` |

---

## Helper methods

After instantiation the table exposes `table.updateTable`:

| Method                                                        | Description                                     |
| ------------------------------------------------------------- | ----------------------------------------------- |
| `updateTable(results, config, groupMetadata, metricMetadata)` | Re-render the table with updated data or config |

---

## Usage

```html
<script src="path/to/index.js"></script>

<div id="table"></div>

<script>
    const table = gsmViz.default.groupOverview(
        document.getElementById('table'),
        results,
        {
            GroupLevel: 'Site',
            groupClickCallback: function (datum) {
                console.log('Selected site:', datum.GroupID);
            },
            metricClickCallback: function (datum) {
                console.log('Selected metric cell:', datum);
            },
        },
        groupMetadata,
        metricMetadata
    );
</script>
```

### Updating the table

```js
// Re-render with a new snapshot of results
table.updateTable(newResults, table.config, groupMetadata, metricMetadata);
```

---

## Live examples

-   [Group Overview — Site](../groupOverview/site ':ignore')
-   [Group Overview — Country](../groupOverview/country ':ignore')
