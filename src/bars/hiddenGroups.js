import initializeDynamicCategoryData from './getPlugins/initializeDynamicCategoryData.js';
import getVisibleCategories from './getPlugins/getVisibleCategories.js';
import getAllLabels from './getPlugins/getAllLabels.js';
import refreshDynamicCategoryData from './getPlugins/refreshDynamicCategoryData.js';

/**
 * Capture the labels of fill groups currently hidden via the legend, before
 * an update replaces the chart's datasets.
 *
 * @param {Object} chart - Chart.js instance
 * @returns {Set} hidden dataset labels
 */
export function getHiddenGroups(chart) {
    return new Set(
        chart.data.datasets
            .filter((_, i) => !chart.isDatasetVisible(i))
            .map((ds) => ds.label)
    );
}

/**
 * Re-hide fill groups (matched by dataset label) after the chart's datasets
 * and spec have been replaced, and re-filter the dynamic category axis so
 * categories with no visible data stay off the axis. Labels missing from the
 * new datasets are ignored.
 *
 * @param {Object} chart - Chart.js instance with new datasets and _spec_
 * @param {Set} hiddenLabels - labels returned by getHiddenGroups
 */
export function restoreHiddenGroups(chart, hiddenLabels) {
    const { datasets } = chart.data;
    const spec = chart.data._spec_;

    datasets.forEach((ds, i) => {
        if (hiddenLabels.has(ds.label)) {
            chart.setDatasetVisibility(i, false);
        }
    });

    if (spec.theme?.dynamicCategoryAxis && hiddenLabels.size > 0) {
        const catKey = spec.orientation === 'horizontal' ? 'y' : 'x';
        const valKey = catKey === 'x' ? 'y' : 'x';
        initializeDynamicCategoryData(datasets);
        const visibleCats = getVisibleCategories(chart, catKey);
        chart.data.labels = getAllLabels(chart, visibleCats).filter((cat) =>
            visibleCats.has(cat)
        );
        refreshDynamicCategoryData(chart, chart.data.labels, catKey, valKey);
    }
}
