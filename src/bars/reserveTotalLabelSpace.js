import { toFont } from 'chart.js/helpers';
import {
    TOTAL_LABEL_OFFSET,
    isLastVisibleDatasetForCategory,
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

// Where the bar carrying the category's total label ends on the value axis.
function getBarEnd(chart, scale, context) {
    const valueKey = scale.axis;
    const point = context.dataset.data[context.dataIndex];
    if (!scale.options?.stacked) return Number(point?.[valueKey]) || 0;

    const categoryKey = valueKey === 'x' ? 'y' : 'x';
    const category = point?.[categoryKey];
    return chart.data.datasets.reduce((end, dataset, i) => {
        if (dataset._backup_ || !chart.isDatasetVisible(i)) return end;
        const match = dataset.data.find((p) => p?.[categoryKey] === category);
        const value = Number(match?.[valueKey]) || 0;
        return value > 0 ? end + value : end;
    }, 0);
}

/**
 * Build a value-scale `afterBuildTicks` hook that extends the axis maximum so
 * outside total labels are not clipped at the chart edge (#565). Each label is
 * formatted and measured exactly as the datalabels plugin will draw it, and
 * the maximum grows only as far as the widest (or tallest) label requires.
 * Ticks are left as built, so a percent axis still ends its ticks at 100%.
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
                if (!isLastVisibleDatasetForCategory(context)) return;

                const end = getBarEnd(chart, scale, context);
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
                if (needed >= length) return;

                requiredMax = Math.max(
                    requiredMax,
                    fromAxis(
                        axisMin +
                            ((toAxis(end) - axisMin) * length) /
                                (length - needed)
                    )
                );
            });
        });

        if (requiredMax > max) {
            scale.max = requiredMax;
        }
    };
}
