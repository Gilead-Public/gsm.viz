import { format } from 'd3';
import isStudyMetric from './isStudyMetric.js';

const NUMERIC_SCALES = ['linear', 'logarithmic'];

export default function compileMetricFormat(config) {
    const { metricFormat } = config;

    if (metricFormat === null) return null;

    if (typeof metricFormat !== 'string')
        throw new Error(
            `timeSeries: metricFormat must be a d3 format string, but received ${typeof metricFormat}.`
        );

    let formatter;
    try {
        formatter = format(metricFormat);
    } catch {
        throw new Error(
            `timeSeries: metricFormat "${metricFormat}" is not a valid d3 format specifier.`
        );
    }

    if (!isStudyMetric(config)) return null;

    // A category axis passes tick indices, not values, to the tick callback.
    if (!NUMERIC_SCALES.includes(config.yType))
        throw new Error(
            `timeSeries: metricFormat needs a numeric y-axis (yType 'linear' or 'logarithmic'), but yType is "${config.yType}".`
        );

    return formatter;
}
