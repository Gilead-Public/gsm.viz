/**
 * @jest-environment jsdom
 */

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import configure from '../../src/timeSeries/configure.js';
import { STUDY_ID, studyConfig, studyRow } from './fixtures/study.js';
import {
    findDataset,
    legendItem,
    lineOptions,
    pointOptions,
    render,
    selectedLine,
} from './helpers.js';

const TEAL = '#0e6e64';
const NAVY = '#123456';
const NO_FLAG_FILL = 'rgba(130, 130, 130, 0.75)';

const studyRows = () => [
    studyRow('2024-01-01', 0.037),
    studyRow('2024-02-01', 0.041),
];
const studyChart = (theme) => render(studyRows(), studyConfig({ theme }));
const siteChart = (theme) =>
    render(
        results.filter((d) => d.MetricID === 'kri0001'),
        {
            ...metricMetadata.find((d) => d.MetricID === 'kri0001'),
            selectedGroupIDs: ['61'],
            theme,
        }
    );
const checkedTheme = (theme) =>
    configure(studyConfig({ theme }), studyRows(), null, null).theme;

describe('theme validation', () => {
    test.each([undefined, null])('treats %p as no theme', (theme) => {
        expect(checkedTheme(theme)).toEqual({});
    });

    test('copies the theme rather than keeping the caller object', () => {
        const theme = { lineColor: TEAL };
        const checked = checkedTheme(theme);

        expect(checked).toEqual(theme);
        expect(checked).not.toBe(theme);
    });

    test('treats a null or undefined key as unset', () => {
        expect(checkedTheme({ lineColor: null, lineWidth: undefined })).toEqual(
            {}
        );
    });

    test.each(['teal', 5, [], new Map()])('rejects the theme %p', (theme) => {
        expect(() => checkedTheme(theme)).toThrow(
            /theme must be a plain object/
        );
    });

    test('rejects an object with a custom prototype, whose keys would be lost', () => {
        expect(() => checkedTheme(Object.create({ lineColor: TEAL }))).toThrow(
            /theme must be a plain object/
        );
    });

    test('rejects a class instance', () => {
        class Theme {
            constructor() {
                this.lineColor = TEAL;
            }
        }

        expect(() => checkedTheme(new Theme())).toThrow(
            /theme must be a plain object/
        );
    });

    test('accepts an object without a prototype', () => {
        const theme = Object.assign(Object.create(null), { lineColor: TEAL });

        expect(checkedTheme(theme)).toEqual({ lineColor: TEAL });
    });

    test('rejects an unknown key and lists the allowed ones', () => {
        expect(() => checkedTheme({ colour: TEAL })).toThrow(
            /theme\.colour is not a theme option\. Use one of: lineColor, lineWidth, pointColor, pointRadius, textColor, gridColor, fontFamily, fontSize, titleFontSize, tooltip, backgroundColor/
        );
    });

    test('rejects inherited object keys as unknown', () => {
        expect(() => checkedTheme({ toString: TEAL })).toThrow(
            /theme\.toString is not a theme option/
        );
    });

    test.each([
        ['lineColor', 5],
        ['lineColor', '  '],
        ['pointColor', {}],
        ['lineWidth', -1],
        ['lineWidth', '2'],
        ['lineWidth', NaN],
        ['pointRadius', -0.5],
        ['pointRadius', Infinity],
    ])('rejects theme.%s = %p', (key, value) => {
        expect(() => checkedTheme({ [key]: value })).toThrow(
            new RegExp(`theme\\.${key} must be`)
        );
    });

    test('accepts zero widths and radii', () => {
        expect(checkedTheme({ lineWidth: 0, pointRadius: 0 })).toEqual({
            lineWidth: 0,
            pointRadius: 0,
        });
    });
});

describe('selected-line theme', () => {
    test('lineColor colours the line and keeps flag-coloured points', () => {
        const chart = studyChart({ lineColor: TEAL });
        const line = selectedLine(chart);
        const options = lineOptions(chart, line);

        expect(`${options.borderColor}`).toBe(TEAL);
        expect(`${options.backgroundColor}`).toBe(TEAL);
        expect(pointOptions(chart, line, 0)).toMatchObject({
            backgroundColor: NO_FLAG_FILL,
            borderColor: 'black',
        });
    });

    test('lineWidth sets the line width only, not the point borders', () => {
        const chart = studyChart({ lineWidth: 1.5 });
        const line = selectedLine(chart);

        expect(lineOptions(chart, line).borderWidth).toBe(1.5);
        expect(pointOptions(chart, line, 0).borderWidth).toBe(1);
    });

    test('pointColor fills and outlines the points and leaves the line', () => {
        const chart = studyChart({ pointColor: NAVY });
        const line = selectedLine(chart);

        expect(pointOptions(chart, line, 0)).toMatchObject({
            backgroundColor: NAVY,
            borderColor: NAVY,
        });
        expect(`${lineOptions(chart, line).borderColor}`).toBe(
            'rgba(0, 0, 0, 0.5)'
        );
    });

    test('pointRadius sets the point size', () => {
        const chart = studyChart({ pointRadius: 5 });

        expect(pointOptions(chart, selectedLine(chart), 1).radius).toBe(5);
    });
});

describe('selected-line legend swatch', () => {
    test.each([
        ['Study', studyChart, `Study ${STUDY_ID}`],
        ['Site', siteChart, 'Site 61'],
    ])('follows lineColor and lineWidth in the %s legend', (_, chart, text) => {
        expect(
            legendItem(chart({ lineColor: TEAL, lineWidth: 2 }), text)
        ).toMatchObject({
            strokeStyle: TEAL,
            fillStyle: TEAL,
            lineWidth: 2,
        });
    });
});

describe('swatch dataset without a theme', () => {
    test('keeps its default shape', () => {
        const swatch = findDataset(
            studyChart(),
            (dataset) => dataset.label === `Study ${STUDY_ID}`
        );

        expect('legendLineWidth' in swatch).toBe(false);
    });
});

describe('theme through the update helpers', () => {
    test('updateData replaces the theme and restores the defaults without one', () => {
        const chart = studyChart({ lineColor: TEAL, pointRadius: 5 });

        chart.helpers.updateData(
            chart,
            studyRows(),
            studyConfig({ theme: { lineColor: NAVY } })
        );
        let line = selectedLine(chart);
        expect(`${lineOptions(chart, line).borderColor}`).toBe(NAVY);
        expect(pointOptions(chart, line, 0).radius).toBe(3);

        chart.helpers.updateData(chart, studyRows(), studyConfig());
        line = selectedLine(chart);
        expect(`${lineOptions(chart, line).borderColor}`).toBe(
            'rgba(0, 0, 0, 0.5)'
        );
        expect(legendItem(chart, `Study ${STUDY_ID}`)).toMatchObject({
            strokeStyle: 'rgba(0,0,0,.5)',
            lineWidth: 1,
        });
    });

    test('updateSelectedGroupIDs keeps the theme', () => {
        const chart = studyChart({ lineColor: TEAL, pointRadius: 5 });

        chart.helpers.updateSelectedGroupIDs([]);
        chart.helpers.updateSelectedGroupIDs([STUDY_ID]);
        const line = selectedLine(chart);

        expect(`${lineOptions(chart, line).borderColor}`).toBe(TEAL);
        expect(pointOptions(chart, line, 0).radius).toBe(5);
    });
});
