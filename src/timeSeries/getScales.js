import getDefaultScales from '../util/getDefaultScales.js';

export default function getScales(config) {
    const scales = getDefaultScales();

    // x
    scales.x.title.text = config.xLabel;
    scales.x.type = config.xType;

    // y
    scales.y.title.text = config.yLabel;
    scales.y.type = config.yType;

    if (config.metricFormatter)
        scales.y.ticks.callback = config.metricFormatter;

    return scales;
}
