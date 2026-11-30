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

// Charts whose first layout ran before Chart.js had a chart area or bar
// geometry, so their labels could not be measured yet.
const pendingCharts = new WeakSet();

export function needsTotalLabelSpace(chart) {
    return pendingCharts.has(chart);
}

/**
 * Re-run layout once for a chart whose total labels could not be measured on
 * its first layout. Called by `bars()` right after creating the chart.
 *
 * @param {Object} chart - Chart.js instance
 */
export function settleTotalLabelSpace(chart) {
    if (!pendingCharts.delete(chart)) return;
    chart.update('none');
}

/**
 * Build a value-scale `afterBuildTicks` hook that extends the axis maximum so
 * outside total labels are not clipped at the chart edge (#565). Each label is
 * formatted and measured exactly as the datalabels plugin will draw it, and
 * the maximum grows only as far as the widest (or tallest) label requires.
 * Ticks are left as built, so a percent axis still ends its ticks at 100%.
 * Labels hidden to avoid category overlap reserve no space. The first layout
 * has no chart area or bar geometry yet, so it is skipped and flagged for
 * `settleTotalLabelSpace`.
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
            pendingCharts.add(chart);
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

        chart.data.datasets.forEach((dataset, datasetIndex) => {
            if (dataset._backup_ || !chart.isDatasetVisible(datasetIndex)) {
                return;
            }

            dataset.data.forEach((_, dataIndex) => {
                const context = {
                    active: false,
                    chart,
                    dataIndex,
                    dataset,
                    datasetIndex,
                };
                if (!isLargeEnoughForTotal(context, options, spec)) return;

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
                const minBarLength = dataset.minBarLength ?? 0;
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
                                ((toAxis(value) - axisMin) * length) /
                                    (length - px)
                        )
                    );
                });
            });
        });

        if (requiredMax > max) {
            scale.max = requiredMax;
        }
    };
}
