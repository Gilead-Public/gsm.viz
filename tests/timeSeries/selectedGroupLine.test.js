/**
 * @jest-environment jsdom
 */

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import { STUDY_ID, studyConfig, studyRow } from './fixtures/study.js';
import { lineOptions, render, selectedLine } from './helpers.js';

const DATES = [
    '2024-01-01',
    '2024-02-01',
    '2024-03-01',
    '2024-04-01',
    '2024-05-01',
    '2024-06-01',
    '2024-07-01',
    '2024-08-01',
];
const METRICS = [0.04, null, 0, '0', '', '   ', 'NA', '0.05'];
const EXPECTED = [0.04, null, 0, 0, null, null, null, 0.05];

const studyRows = (values, field = 'Metric') =>
    values.map((value, i) =>
        studyRow(DATES[i], 0.04, { Score: 1, [field]: value })
    );

function pointSkips(chart, dataset) {
    return chart
        .getDatasetMeta(chart.data.datasets.indexOf(dataset))
        .data.map((point) => point.skip);
}

describe('selected line in Study metric mode', () => {
    test('keeps unusable values missing and zero as zero', () => {
        const chart = render(studyRows(METRICS), studyConfig());
        const line = selectedLine(chart);

        expect(line.data.map((d) => d.y)).toEqual(EXPECTED);
        expect(pointSkips(chart, line)).toEqual(
            EXPECTED.map((value) => value === null)
        );
    });

    test('breaks the line at missing values', () => {
        const chart = render(studyRows(METRICS), studyConfig());

        expect(lineOptions(chart, selectedLine(chart)).spanGaps).toBe(false);
    });

    test('keeps the gaps after the selection is cleared and restored', () => {
        const chart = render(studyRows(METRICS), studyConfig());

        chart.helpers.updateSelectedGroupIDs([]);
        expect(selectedLine(chart)).toBeUndefined();

        chart.helpers.updateSelectedGroupIDs([STUDY_ID]);
        const line = selectedLine(chart);

        expect(line.data.map((d) => d.y)).toEqual(EXPECTED);
        expect(lineOptions(chart, line).spanGaps).toBe(false);
    });
});

describe('other datasets in a Study metric chart', () => {
    test('hold no data without flags, a distribution or thresholds', () => {
        const chart = render(
            studyRows([0.04, null, 0.05]),
            studyConfig({ distributionDisplay: 'none' })
        );
        const line = selectedLine(chart);

        chart.data.datasets
            .filter((dataset) => dataset !== line)
            .forEach((dataset) => expect(dataset.data ?? []).toEqual([]));
    });
});

describe('selected line outside Study metric mode', () => {
    test('a Study Numerator chart still draws a missing value as 0', () => {
        const chart = render(
            studyRows([5, null, 7], 'Numerator'),
            studyConfig({ y: 'Numerator' })
        );
        const line = selectedLine(chart);

        expect(line.data.map((d) => d.y)).toEqual([5, 0, 7]);
        expect(lineOptions(chart, line).spanGaps).toBe(true);
    });

    test('a Site Metric chart still draws a missing value as 0', () => {
        const metric = metricMetadata.find((d) => d.MetricID === 'kri0001');
        const rows = results
            .filter((d) => d.MetricID === 'kri0001' && d.GroupID === '61')
            .slice(0, 3)
            .map((d, i) => ({ ...d, Metric: i === 1 ? null : d.Metric }));
        const chart = render(rows, {
            ...metric,
            y: 'Metric',
            selectedGroupIDs: ['61'],
        });
        const line = selectedLine(chart);

        expect(line.data[1].y).toBe(0);
        expect(lineOptions(chart, line).spanGaps).toBe(true);
    });
});
