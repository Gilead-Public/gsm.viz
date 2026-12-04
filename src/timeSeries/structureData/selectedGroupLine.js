import { color as d3color, max } from 'd3';
import colorScheme from '../../util/colorScheme.js';
import falsy from '../../util/falsy.js';
import isStudyMetric from '../isStudyMetric.js';
import toMetricValue from '../toMetricValue.js';

export default function selectedGroupLine(data, config, labels) {
    if (config.selectedGroupIDs.length === 0) return [null];

    const keepGaps = isStudyMetric(config);

    const lineData = data
        .filter((d) => config.selectedGroupIDs.includes(d.GroupID))
        .map((d, i) => {
            const datum = { ...d };
            datum.x = datum[config.x];
            datum.y = keepGaps
                ? toMetricValue(datum[config.y])
                : +datum[config.y];
            return datum;
        });

    const { lineColor, lineWidth, pointColor, pointRadius } = config.theme;
    const defaultLineColor = d3color('black');
    defaultLineColor.opacity = 0.5;
    const lineStroke = lineColor ?? defaultLineColor;

    const datasets = config.selectedGroupIDs.map((GroupID) => {
        return {
            data: lineData.filter((d) => d.GroupID === GroupID),
            backgroundColor: function (d) {
                // line element
                if (d.element === undefined) {
                    return lineStroke;
                }

                // point elements
                if (pointColor !== undefined) return pointColor;

                const color = colorScheme.find((color) =>
                    falsy.includes(d.raw.Flag)
                        ? color.Flag.includes(d.raw?.Flag)
                        : color.Flag.includes(+d.raw?.Flag)
                );
                color.rgba.opacity = 0.75;

                return color.rgba + '';
            },
            borderColor: function (d) {
                return d.type === 'data' ? pointColor ?? 'black' : lineStroke;
            },
            label: '',
            pointStyle: 'circle',
            purpose: 'highlight',
            radius: pointRadius ?? 3,
            spanGaps: !keepGaps,
            ...(lineWidth !== undefined && { lineBorderWidth: lineWidth }),
            type: 'line',
        };
    });

    return datasets;
}
