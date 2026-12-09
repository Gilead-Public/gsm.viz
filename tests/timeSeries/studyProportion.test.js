/**
 * @jest-environment jsdom
 */

// Acceptance test for #645: a study-level proportion over time, as a
// percentage, with gaps, styled by the caller, through the public entry point.

import { format } from 'd3';

import { STUDY_ID, studyConfig, studyRow } from './fixtures/study.js';
import {
    backgroundColor,
    lineOptions,
    renderSized,
    selectedLine,
} from './helpers.js';

const DATES = [
    '2024-01-01',
    '2024-02-01',
    '2024-03-01',
    '2024-04-01',
    '2024-05-01',
];
const POSITIVE = 0;
const GAP = 1;
const ZERO = 2;

const rows = () => [
    studyRow(DATES[0], 0.037, { Numerator: 37, Denominator: 988 }),
    studyRow(DATES[1], null, { Numerator: 0, Denominator: 0 }),
    studyRow(DATES[2], 0, { Numerator: 0, Denominator: 1000 }),
    studyRow(DATES[3], '0.052', { Numerator: 52, Denominator: 1000 }),
    studyRow(DATES[4], 0.041, { Numerator: 41, Denominator: 1000 }),
];

const THEME = {
    lineColor: '#0e6e64',
    textColor: '#55605b',
    gridColor: '#dde3e0',
    fontFamily: '"Source Sans 3", sans-serif',
    fontSize: 11,
    tooltip: {
        backgroundColor: '#1b1f1d',
        borderColor: '#3a403d',
        textColor: '#f1f4f2',
    },
    backgroundColor: 'transparent',
};

const render = () =>
    renderSized(
        rows(),
        studyConfig({
            metricFormat: '.1%',
            displayLegend: false,
            distributionDisplay: 'none',
            theme: THEME,
        }),
        null,
        null
    );

function lineIndex(chart) {
    return chart.data.datasets.indexOf(selectedLine(chart));
}

function pointElement(chart, index) {
    return chart.getDatasetMeta(lineIndex(chart)).data[index];
}

function hitsAt(chart, x, y) {
    const { mode, intersect } = chart.tooltip.options;

    return chart
        .getElementsAtEventForMode(
            { type: 'mousemove', x, y, native: null },
            mode,
            { intersect },
            true
        )
        .map(({ datasetIndex, index }) => ({ datasetIndex, index }));
}

function tooltipFor(chart, index) {
    const { x, y } = pointElement(chart, index);

    chart.tooltip.setActiveElements(
        [{ datasetIndex: lineIndex(chart), index }],
        { x, y }
    );

    return {
        title: chart.tooltip.title,
        lines: chart.tooltip.body.flatMap((item) => item.lines),
    };
}

function expectStudyProportion(chart) {
    expect(chart.scales.x.getLabels()).toEqual(DATES);

    const gap = pointElement(chart, GAP);
    const zero = pointElement(chart, ZERO);
    expect(gap.skip).toBe(true);
    expect(zero.skip).toBe(false);
    expect(lineOptions(chart, selectedLine(chart)).spanGaps).toBe(false);

    const zeroPixel = chart.scales.y.getPixelForValue(0);
    expect(zero.y).toBeCloseTo(zeroPixel);
    expect(hitsAt(chart, gap.x, zeroPixel)).toEqual([]);
    expect(hitsAt(chart, zero.x, zeroPixel)).toEqual([
        { datasetIndex: lineIndex(chart), index: ZERO },
    ]);

    expect(tooltipFor(chart, POSITIVE)).toEqual({
        title: [`Study ${STUDY_ID} on ${DATES[0]}`],
        lines: [
            'Eligibility: 3.7%',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ],
    });
    expect(tooltipFor(chart, ZERO)).toEqual({
        title: [`Study ${STUDY_ID} on ${DATES[2]}`],
        lines: [
            'Eligibility: 0.0%',
            'Number of ineligible participants: 0',
            'All enrolled: 1,000',
        ],
    });

    const ticks = chart.scales.y.ticks;
    expect(ticks.length).toBeGreaterThan(2);
    ticks.forEach((tick) => expect(tick.label).toBe(format('.1%')(tick.value)));

    expect(chart.legend.options.display).toBe(false);
    expect(chart.legend.height).toBe(0);
    expect(
        chart.data.datasets.filter((dataset) =>
            ['boxplot', 'violin'].includes(dataset.type)
        )
    ).toEqual([]);

    expect(`${lineOptions(chart, selectedLine(chart)).borderColor}`).toBe(
        THEME.lineColor
    );
    expect(chart.scales.y.options.ticks.color).toBe(THEME.textColor);
    expect(chart.scales.y.options.grid.color).toBe(THEME.gridColor);
    expect(chart.tooltip.options.backgroundColor).toBe(
        THEME.tooltip.backgroundColor
    );
    expect(chart.tooltip.options.bodyColor).toBe(THEME.tooltip.textColor);
    expect(backgroundColor(chart)).toBe('transparent');
}

describe('study-level proportion over time', () => {
    test('draws a percentage line with a gap, a real zero and the caller theme', () => {
        expectStudyProportion(render());
    });

    test('keeps the gap, format and theme after clearing and reselecting the study', () => {
        const chart = render();

        chart.helpers.updateSelectedGroupIDs([]);
        expect(selectedLine(chart)).toBeUndefined();

        chart.helpers.updateSelectedGroupIDs([STUDY_ID]);
        expectStudyProportion(chart);
    });
});
