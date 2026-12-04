import getDefaultScales from '../util/getDefaultScales.js';
import { defined, themeFont } from './themeStyle.js';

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

    const { theme } = config;
    ['x', 'y'].forEach((axis) => {
        Object.assign(
            scales[axis].ticks,
            defined({
                color: theme.textColor,
                font: themeFont(theme, theme.fontSize),
            })
        );
        Object.assign(
            scales[axis].title,
            defined({
                color: theme.textColor,
                font: themeFont(theme, theme.titleFontSize),
            })
        );
        Object.assign(scales[axis].grid, defined({ color: theme.gridColor }));
    });

    return scales;
}
