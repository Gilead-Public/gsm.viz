import { toFont } from 'chart.js/helpers';
import {
    TOTAL_LABEL_OFFSET,
    isLargeEnoughForTotal,
    resolveLabelText,
} from './getPlugins/dataLabels.js';

// chartjs-plugin-datalabels pads each label's text box by 4px per side.
const LABEL_PADDING = 4;

function toTextLines(text) {
    return []
        .concat(text)
        .flatMap((line) =>
            line === undefined || line === null ? [] : String(line).split('\n')
        );
}

function measureLabel(ctx, lines, font, horizontal) {
    if (!horizontal) return lines.length * font.lineHeight;

    const previousFont = ctx.font;
    ctx.font = font.string;
    const width = Math.max(
        0,
        ...lines.map((line) => ctx.measureText(line).width)
    );
    ctx.font = previousFont;
    return width;
}

// Value-axis span of the bar carrying the category's total label. Stacked
// bars start where the visible segments before them end.
function getBarSpan(chart, scale, context) {
    const valueKey = scale.axis;
    const point = context.dataset.data[context.dataIndex];
    const value = Number(point?.[valueKey]) || 0;
    if (!scale.options?.stacked) return { start: 0, end: value };

    const categoryKey = valueKey === 'x' ? 'y' : 'x';
    const category = point?.[categoryKey];
    const start = chart.data.datasets
        .slice(0, context.datasetIndex)
        .reduce((sum, dataset, i) => {
            if (dataset._backup_ || !chart.isDatasetVisible(i)) return sum;
            const match = dataset.data.find(
                (p) => p?.[categoryKey] === category
            );
            const segment = Number(match?.[valueKey]) || 0;
            return segment > 0 ? sum + segment : sum;
        }, 0);
    return { start, end: start + Math.max(value, 0) };
}

// Calls `callback(context)` for every total label the datalabels plugin will
// display, using the same visibility rule as the renderer.
function forEachDisplayedTotal(chart, options, spec, callback) {
    chart.data.datasets.forEach((dataset, datasetIndex) => {
        if (dataset._backup_ || !chart.isDatasetVisible(datasetIndex)) return;

        dataset.data.forEach((_, dataIndex) => {
            const context = {
                active: false,
                chart,
                dataIndex,
                dataset,
                datasetIndex,
            };
            if (isLargeEnoughForTotal(context, options, spec)) {
                callback(context);
            }
        });
    });
}

const totalKey = (context) => `${context.datasetIndex}:${context.dataIndex}`;

function displayedTotalsKey(chart, options, spec) {
    const keys = [];
    forEachDisplayedTotal(chart, options, spec, (context) =>
        keys.push(totalKey(context))
    );
    return keys.join(',');
}

// Labels measured during each chart's latest layout. Chart.js lays out scales
// before it updates bar geometry, so the overlap check in that layout uses the
// previous render's bars (or none, on the first layout).
const PENDING = Symbol('pending');
const measuredTotals = new WeakMap();
const settlingCharts = new WeakSet();

/**
 * Chart.js plugin that re-runs layout once when the total labels displayed
 * with the chart's current bar geometry differ from those measured during
 * layout, e.g. on creation or after a resize or legend toggle that changes
 * bar thickness.
 */
export const totalLabelSpacePlugin = {
    id: 'gsmVizTotalLabelSpace',
    afterUpdate(chart) {
        const measured = measuredTotals.get(chart);
        measuredTotals.delete(chart);
        if (measured === undefined || settlingCharts.has(chart)) return;

        if (measured !== PENDING) {
            const spec = chart.data._spec_;
            const options = spec?.annotations?.labels?.total;
            if (!options) return;
            if (displayedTotalsKey(chart, options, spec) === measured) return;
        }

        settlingCharts.add(chart);
        try {
            chart.update('none');
        } finally {
            settlingCharts.delete(chart);
        }
    },
};

/**
 * Build a value-scale `afterBuildTicks` hook that extends the axis maximum so
 * outside total labels are not clipped at the chart edge (#565). Each label is
 * formatted and measured exactly as the datalabels plugin will draw it, and
 * the maximum grows only as far as the widest (or tallest) label requires.
 * Ticks are left as built, so a percent axis still ends its ticks at 100%.
 * Labels hidden to avoid category overlap reserve no space. Measurement waits
 * for a chart area, and `totalLabelSpacePlugin` re-runs layout once when the
 * displayed labels change after bar geometry is updated.
 *
 * @param {Object} spec - merged bars spec
 * @returns {Function} Chart.js scale callback
 */
export default function reserveTotalLabelSpace(spec) {
    return (scale) => {
        const chart = scale.chart;
        const options = spec.annotations?.labels?.total;
        if (!chart || !options) return;
        if (chart.isZoomedOrPanned?.()) return;
        if (!chart.chartArea) {
            measuredTotals.set(chart, PENDING);
            return;
        }

        const ctx = chart.ctx;
        if (!ctx || typeof ctx.measureText !== 'function') return;

        const horizontal = scale.isHorizontal();
        const length = horizontal ? scale.width : scale.height;
        const { min, max } = scale;
        if (!(length > 0) || !(max > min)) return;

        // Logarithmic axes place values by log10, so solve for the maximum in
        // that space; it is undefined when the axis includes zero.
        const logarithmic = scale.type === 'logarithmic';
        if (logarithmic && !(min > 0)) return;
        const toAxis = logarithmic ? Math.log10 : (value) => value;
        const fromAxis = logarithmic ? (value) => 10 ** value : toAxis;
        const axisMin = toAxis(min);

        let requiredMax = max;

        const measured = [];
        forEachDisplayedTotal(chart, options, spec, (context) => {
            measured.push(totalKey(context));
            const { start, end } = getBarSpan(chart, scale, context);
            if (!(end > min)) return;

            const font = toFont(
                (typeof options.font === 'function'
                    ? options.font(context)
                    : options.font) ?? {}
            );
            const lines = toTextLines(
                resolveLabelText(context, options, 'total', spec)
            );
            if (lines.length === 0) return;

            const needed =
                TOTAL_LABEL_OFFSET +
                2 * LABEL_PADDING +
                measureLabel(ctx, lines, font, horizontal);
            // Fit the label past the bar end, and past the start of a
            // segment that minBarLength may stretch beyond its value.
            const minBarLength = context.dataset.minBarLength ?? 0;
            const anchors = [[end, needed]];
            if (minBarLength > 0 && start > min) {
                anchors.push([start, needed + minBarLength]);
            }

            anchors.forEach(([value, px]) => {
                if (px >= length) return;
                requiredMax = Math.max(
                    requiredMax,
                    fromAxis(
                        axisMin +
                            ((toAxis(value) - axisMin) * length) / (length - px)
                    )
                );
            });
        });
        measuredTotals.set(chart, measured.join(','));

        if (requiredMax > max) {
            scale.max = requiredMax;
        }
    };
}
