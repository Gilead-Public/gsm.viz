import Chart from 'chart.js/auto';
import ChartDataLabels from 'chartjs-plugin-datalabels';

import validateSpec from './bars/validateSpec.js';
import mergeSpec from './bars/mergeSpec.js';
import structureData from './bars/structureData.js';
import getScales from './bars/getScales.js';
import { totalLabelSpacePlugin } from './bars/reserveTotalLabelSpace.js';
import getPlugins from './bars/getPlugins.js';
import addCanvas from './util/addCanvas.js';
import displayWhiteBackground from './util/displayWhiteBackground.js';
import nCategoriesToggle from './bars/getPlugins/nCategoriesToggle.js';
import positionToggle from './bars/getPlugins/positionToggle.js';
import suppressZeroSegments from './bars/suppressZeroSegments.js';

// update methods
import updateData from './bars/updateData.js';
import updateSpec from './bars/updateSpec.js';
import exportImage from './bars/exportImage.js';

// selection
import {
    selectCategory,
    selectSegment,
    clearSelection,
    getSelection,
    selectionLegendPlugin,
} from './bars/selection.js';

// event callbacks
import onClick from './bars/onClick.js';
import onHover from './bars/onHover.js';

/**
 * Render a bar chart using a ggplot2-inspired spec.
 *
 * @param {(Node|string)} element - DOM element or selector
 * @param {Array}  data - array of data objects
 * @param {Object} spec - chart specification
 * @param {Object} spec.mapping - aesthetic mappings (x, y, fill)
 * @param {string} [spec.orientation='vertical'] - 'vertical' or 'horizontal'
 * @param {Object} [spec.scales] - axis scale configuration
 * @param {Object} [spec.labels] - title, subtitle, axis labels
 * @param {Object} [spec.theme] - theme overrides
 *
 * @returns {Object} Chart.js chart instance
 */
export default function bars(element = 'body', data = [], spec = {}) {
    // Validate inputs.
    validateSpec(data, spec);

    // Resolve string selectors to DOM nodes.
    let el = element;
    if (typeof el === 'string') {
        el = document.querySelector(el);
        if (!el) {
            throw new Error(
                `bars: could not find element matching "${element}"`
            );
        }
    }

    // Merge user spec with defaults.
    const merged = mergeSpec(data, spec);

    // Add or select canvas element.
    // Reuse stable no-op listeners so addCanvas() can remove them on re-render.
    el._gsmVizBarsHoverCallbackWrapper ??= () => {};
    el._gsmVizBarsClickCallbackWrapper ??= () => {};
    const canvas = addCanvas(el, {
        maintainAspectRatio: merged.theme.maintainAspectRatio,
        hoverCallbackWrapper: el._gsmVizBarsHoverCallbackWrapper,
        clickCallbackWrapper: el._gsmVizBarsClickCallbackWrapper,
    });

    // Transform data into Chart.js datasets.
    const { datasets, labels, nExcluded, nRowsExcluded } =
        structureData(merged);

    // Make exclusion counts available to getPlugins for auto-caption generation.
    merged._nExcluded = nExcluded;
    merged._nRowsExcluded = nRowsExcluded;

    // Build Chart.js configuration.
    const scalesConfig = getScales(merged);

    const options = {
        animation: merged.theme.animation,
        indexAxis: scalesConfig._indexAxis,
        maintainAspectRatio: merged.theme.maintainAspectRatio,
        onClick,
        onHover,
        plugins: getPlugins(merged),
        scales: {
            x: scalesConfig.x,
            y: scalesConfig.y,
        },
    };

    // Instantiate Chart.js chart.
    const chart = new Chart(canvas, {
        type: 'bar',
        data: {
            datasets,
            labels,
            _allLabels_: [...labels],
            _spec_: merged,
        },
        options,
        plugins: [
            suppressZeroSegments(),
            ChartDataLabels,
            displayWhiteBackground(),
            nCategoriesToggle(),
            positionToggle(),
            selectionLegendPlugin(),
            totalLabelSpacePlugin,
        ],
    });

    // Attach chart to canvas element.
    canvas.chart = chart;

    // Reset any previously applied dynamic sizing before re-evaluating.
    // This ensures switching orientation or disabling dynamicSizing restores
    // the CSS-controlled container dimensions.
    el.style.height = '';
    el.style.width = '';

    // Apply dynamic container dimension when enabled (set after Chart.js init).
    // Two-pass approach: measure Chart.js overhead from the initial render, then
    // set the corrected container size so the chart area is exactly
    // numCategories × pxPerCategory — giving consistent per-bar space across
    // charts with different legends, titles, and axis configurations.
    if (merged.theme.dynamicSizing) {
        const numCategories = labels.length;
        const pxPerCategory = merged.theme.pxPerCategory;

        if (merged.orientation === 'horizontal') {
            const area = chart.chartArea;
            const chartAreaHeight = area ? area.bottom - area.top : 0;
            const overhead =
                chartAreaHeight > 0 ? chart.height - chartAreaHeight : 0;
            const corrected = numCategories * pxPerCategory + overhead;
            el.style.height = corrected + 'px';
        } else {
            const area = chart.chartArea;
            const chartAreaWidth = area ? area.right - area.left : 0;
            const overhead =
                chartAreaWidth > 0 ? chart.width - chartAreaWidth : 0;
            const corrected = numCategories * pxPerCategory + overhead;
            el.style.width = corrected + 'px';
        }
    }

    // Attach update helpers.
    chart.helpers = {
        updateData,
        updateSpec,
        exportImage,
        selectCategory,
        selectSegment,
        clearSelection,
        getSelection,
    };

    return chart;
}
