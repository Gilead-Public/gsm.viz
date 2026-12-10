import reserveTotalLabelSpace from './reserveTotalLabelSpace.js';
import truncateLabel from './truncateLabel.js';

/**
 * Build Chart.js scales configuration from the merged spec.
 *
 * In vertical orientation, the user's x mapping → Chart.js x axis (category),
 * and the user's y mapping → Chart.js y axis (value).
 *
 * In horizontal orientation (coord_flip), axes are swapped:
 * user's x mapping → Chart.js y axis, user's y mapping → Chart.js x axis.
 *
 * Axis labels default to the mapping variable name when not explicitly set.
 * Set a label to null or '' to disable it.
 *
 * @param {Object} spec - merged spec
 * @returns {Object} Chart.js scales config plus _indexAxis
 */
export default function getScales(spec) {
    const { orientation, position, scales: specScales, mapping } = spec;
    const horizontal = orientation === 'horizontal';
    const stacked = position === 'stack' || position === 'fill';
    const percent = spec.stat === 'percent' || position === 'fill';

    const xLabel =
        specScales.x.label !== undefined ? specScales.x.label : mapping?.x;
    const yLabel =
        specScales.y.label !== undefined ? specScales.y.label : mapping?.y;

    const percentageTicks = { callback: (v) => `${v}%` };

    // Without a pinned max, Chart.js fits the axis to visible stacks, so it
    // rescales on legend toggle. The cap absorbs float drift in normalized
    // sums (e.g. 100.00000000000001), which would otherwise tick up to 120%.
    const percentMax =
        specScales.y.max !== undefined
            ? {}
            : spec.theme?.dynamicValueAxis
            ? {
                  afterDataLimits: (scale) => {
                      scale.max = Math.min(scale.max, 100);
                  },
              }
            : { max: 100 };

    // Build category axis ticks config from spec.scales.x.ticks
    const specTicks = specScales.x.ticks || {};
    const categoryTicks = {};

    if (spec.theme?.dynamicSizing) {
        categoryTicks.autoSkip = false;
    }

    if (specTicks.maxLength) {
        const maxLen = specTicks.maxLength;
        categoryTicks.callback = function (value) {
            const label = this.getLabelForValue(value);
            return truncateLabel(label, maxLen);
        };
    }

    if (specTicks.rotation !== undefined) {
        categoryTicks.maxRotation = specTicks.rotation;
        categoryTicks.minRotation = specTicks.rotation;
    }

    const categoryScale = {
        type: specScales.x.type,
        grid: { display: !!specScales.x.grid },
        title: {
            display: !!xLabel,
            text: xLabel,
        },
        ...(Object.keys(categoryTicks).length > 0
            ? { ticks: categoryTicks }
            : {}),
        ...(stacked ? { stacked: true } : {}),
    };

    const totalLabels = spec.annotations?.labels?.total;
    const reserveLabelSpace =
        !!totalLabels?.display &&
        (totalLabels.placement ?? 'outside') === 'outside' &&
        specScales.y.max === undefined;

    const valueScale = {
        type: specScales.y.type,
        title: {
            display: !!yLabel,
            text: yLabel,
        },
        ...(specScales.y.min !== undefined
            ? { min: specScales.y.min }
            : { beginAtZero: true }),
        ...(specScales.y.max !== undefined ? { max: specScales.y.max } : {}),
        ...(stacked ? { stacked: true } : {}),
        ...(percent
            ? {
                  ...percentMax,
                  ticks: percentageTicks,
              }
            : {}),
        ...(reserveLabelSpace
            ? { afterBuildTicks: reserveTotalLabelSpace(spec) }
            : {}),
    };

    return {
        x: horizontal ? valueScale : categoryScale,
        y: horizontal ? categoryScale : valueScale,
        _indexAxis: horizontal ? 'y' : 'x',
    };
}
