/**
 * @jest-environment jsdom
 */

import { Chart } from 'chart.js';
import { toFont } from 'chart.js/helpers';

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import configure from '../../src/timeSeries/configure.js';
import { STUDY_ID, studyConfig, studyRow } from './fixtures/study.js';
import { backgroundColor, legendItem, renderSized } from './helpers.js';

const FAMILY = '"Source Sans 3", sans-serif';
const TEXT = '#55605b';
const GRID = '#dde3e0';
const TOOLTIP = {
    backgroundColor: '#1b1f1d',
    borderColor: '#3a403d',
    textColor: '#f1f4f2',
};
const FULL_THEME = {
    textColor: TEXT,
    gridColor: GRID,
    fontFamily: FAMILY,
    fontSize: 11,
    titleFontSize: 13,
    tooltip: TOOLTIP,
    backgroundColor: 'transparent',
};

const studyRows = () => [
    studyRow('2024-01-01', 0.037, { Score: 1.5 }),
    studyRow('2024-02-01', 0.041, { Score: 2.5 }),
];
const chartWith = (theme, overrides = {}) =>
    renderSized(studyRows(), studyConfig({ theme, ...overrides }));
const checkedTheme = (theme) =>
    configure(studyConfig({ theme }), studyRows(), null, null).theme;

const fontOf = (font) => {
    const { family, size } = toFont(font);
    return { family, size };
};
const scaleOptions = (chart, axis) => chart.scales[axis].options;

describe('validation of the text, grid, tooltip and background keys', () => {
    test('accepts every theme key', () => {
        expect(
            checkedTheme({ ...FULL_THEME, lineColor: '#000', pointRadius: 2 })
        ).toEqual({ ...FULL_THEME, lineColor: '#000', pointRadius: 2 });
    });

    test('copies the nested tooltip object', () => {
        const theme = { tooltip: { ...TOOLTIP } };

        expect(checkedTheme(theme).tooltip).not.toBe(theme.tooltip);
    });

    test.each([
        ['textColor', 5],
        ['gridColor', ''],
        ['backgroundColor', []],
        ['fontFamily', ' '],
        ['fontSize', 0],
        ['fontSize', '11'],
        ['titleFontSize', -1],
        ['tooltip', 'dark'],
        ['tooltip', Object.create({ textColor: '#fff' })],
    ])('rejects theme.%s = %p', (key, value) => {
        expect(() => checkedTheme({ [key]: value })).toThrow(
            new RegExp(`theme\\.${key} must be`)
        );
    });

    test('rejects an unknown tooltip key and lists the allowed ones', () => {
        expect(() => checkedTheme({ tooltip: { color: '#fff' } })).toThrow(
            /theme\.tooltip\.color is not a theme option\. Use one of: backgroundColor, borderColor, textColor/
        );
    });

    test('rejects a tooltip colour of the wrong type', () => {
        expect(() => checkedTheme({ tooltip: { textColor: 1 } })).toThrow(
            /theme\.tooltip\.textColor must be a non-empty string/
        );
    });

    test('treats a null tooltip or tooltip key as unset', () => {
        expect(checkedTheme({ tooltip: null })).toEqual({});
        expect(checkedTheme({ tooltip: { textColor: null } })).toEqual({
            tooltip: {},
        });
    });
});

describe('axes', () => {
    test('keep Chart.js defaults without a theme', () => {
        const y = scaleOptions(chartWith(), 'y');

        expect(y.ticks.color).toBe(Chart.defaults.color);
        expect(fontOf(y.ticks.font)).toEqual(fontOf(Chart.defaults.font));
        expect(y.title.color).toBe(Chart.defaults.color);
        expect(y.grid.color).toBe(Chart.defaults.borderColor);
    });

    test.each(['x', 'y'])('style the %s axis text and grid', (axis) => {
        const scale = scaleOptions(chartWith(FULL_THEME), axis);

        expect(scale.ticks.color).toBe(TEXT);
        expect(fontOf(scale.ticks.font)).toEqual({ family: FAMILY, size: 11 });
        expect(scale.title.color).toBe(TEXT);
        expect(fontOf(scale.title.font)).toEqual({ family: FAMILY, size: 13 });
        expect(scale.grid.color).toBe(GRID);
    });

    test('keep the default sizes when only the family is set', () => {
        const y = scaleOptions(chartWith({ fontFamily: FAMILY }), 'y');

        expect(fontOf(y.ticks.font)).toEqual({
            family: FAMILY,
            size: Chart.defaults.font.size,
        });
    });
});

describe('legend and chart title', () => {
    test.each([
        ['Study', () => chartWith(FULL_THEME)],
        [
            'Site',
            () =>
                renderSized(
                    results.filter((d) => d.MetricID === 'kri0001'),
                    {
                        ...metricMetadata.find((d) => d.MetricID === 'kri0001'),
                        selectedGroupIDs: ['61'],
                        theme: FULL_THEME,
                    }
                ),
        ],
    ])('style the %s legend labels', (_, chart) => {
        const { labels } = chart().legend.options;

        expect(labels.color).toBe(TEXT);
        expect(fontOf(labels.font)).toEqual({ family: FAMILY, size: 11 });
    });

    test('styles each generated Study legend item, not just the legend-wide label options', () => {
        const chart = chartWith(FULL_THEME);

        expect(legendItem(chart, `Study ${STUDY_ID}`).fontColor).toBe(TEXT);
    });

    test('style the chart title', () => {
        const title = chartWith(FULL_THEME, { displayTitle: true }).titleBlock
            .options;

        expect(title.color).toBe(TEXT);
        expect(fontOf(title.font)).toEqual({ family: FAMILY, size: 13 });
    });
});

describe('tooltip', () => {
    test('uses the theme colours and sizes', () => {
        const tooltip = chartWith(FULL_THEME).tooltip.options;

        expect(tooltip.backgroundColor).toBe(TOOLTIP.backgroundColor);
        expect(tooltip.borderColor).toBe(TOOLTIP.borderColor);
        expect(tooltip.titleColor).toBe(TOOLTIP.textColor);
        expect(tooltip.bodyColor).toBe(TOOLTIP.textColor);
        expect(fontOf(tooltip.bodyFont)).toEqual({ family: FAMILY, size: 11 });
        expect(fontOf(tooltip.titleFont)).toEqual({ family: FAMILY, size: 13 });
    });

    test('keeps the size, weight and line height when only the family is set', () => {
        const tooltip = chartWith({ fontFamily: FAMILY }).tooltip.options;

        expect(tooltip.bodyFont).toMatchObject({
            family: FAMILY,
            size: 12,
            weight: 'bold',
        });
        expect(tooltip.titleFont).toMatchObject({
            family: FAMILY,
            size: 16,
            weight: 'bold',
            lineHeight: 1.5,
        });
    });
});

describe('background and threshold labels', () => {
    test('backgroundColor replaces the white background', () => {
        expect(
            backgroundColor(chartWith({ backgroundColor: 'transparent' }))
        ).toBe('transparent');
    });

    test('fontFamily reaches the threshold label and keeps its size', () => {
        const chart = renderSized(
            studyRows(),
            studyConfig({ y: 'Score', theme: { fontFamily: FAMILY } }),
            [-2, -1, 1, 2]
        );
        const [annotation] = chart.options.plugins.annotation.annotations;

        expect(fontOf(annotation.label.font)).toEqual({
            family: FAMILY,
            size: 12,
        });
    });
});

describe('text theme through the update helpers', () => {
    test('updateData replaces the theme and restores the defaults without one', () => {
        const chart = chartWith(FULL_THEME);

        chart.helpers.updateData(
            chart,
            studyRows(),
            studyConfig({ theme: { textColor: '#000000' } })
        );
        expect(scaleOptions(chart, 'y').ticks.color).toBe('#000000');
        expect(chart.tooltip.options.backgroundColor).toBe(
            'rgba(255,255,255,.85)'
        );
        expect(backgroundColor(chart)).toBe('white');

        chart.helpers.updateData(chart, studyRows(), studyConfig());
        expect(scaleOptions(chart, 'y').ticks.color).toBe(Chart.defaults.color);
        expect(chart.legend.options.labels.color).toBe(Chart.defaults.color);
    });

    test('updateSelectedGroupIDs keeps the theme', () => {
        const chart = chartWith(FULL_THEME);

        chart.helpers.updateSelectedGroupIDs([]);
        chart.helpers.updateSelectedGroupIDs([STUDY_ID]);

        expect(scaleOptions(chart, 'y').ticks.color).toBe(TEXT);
        expect(chart.tooltip.options.backgroundColor).toBe(
            TOOLTIP.backgroundColor
        );
        expect(backgroundColor(chart)).toBe('transparent');
    });
});
