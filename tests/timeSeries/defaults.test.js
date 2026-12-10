/**
 * @jest-environment jsdom
 */

// Characterization: today's output without any of the #645 options. These pass
// before the change and guard that charts without the new options don't change.

import { ascending } from 'd3';
import { Ticks } from 'chart.js';

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import { interval, studyConfig, studyRow } from './fixtures/study.js';
import {
    backgroundColor,
    findDataset,
    legendItem,
    lineOptions,
    pointOptions,
    render,
    selectedLine,
    tooltipLabel,
} from './helpers.js';

const MetricID = 'kri0001';
const SITE_ID = '61';
const siteResults = results.filter((d) => d.MetricID === MetricID);
const siteMetric = metricMetadata.find((d) => d.MetricID === MetricID);
const FLAG_ENTRIES = [
    ['Green Flag', '#3DAF06'],
    ['Amber Flag', '#FEAA02'],
    ['Red Flag', '#FF5859'],
    ['No Flag', '#828282'],
];

const isDistribution = (dataset) =>
    ['boxplot', 'violin'].includes(dataset.type);

function siteChart(overrides = {}) {
    return render(
        siteResults,
        { ...siteMetric, selectedGroupIDs: [SITE_ID], ...overrides },
        null,
        null,
        null
    );
}

describe('site-level chart without the new options', () => {
    const chart = siteChart();
    const line = selectedLine(chart);

    test('shows the legend with distribution, flag and selected-site entries', () => {
        expect(chart.options.plugins.legend.display).toBe(true);
        expect(chart.legend.legendItems.map((item) => item.text)).toEqual([
            'Site Distribution',
            ...FLAG_ENTRIES.map(([text]) => text),
            `Site ${SITE_ID}`,
        ]);
        FLAG_ENTRIES.forEach(([text, color]) =>
            expect(legendItem(chart, text).fillStyle).toBe(color)
        );
        expect(legendItem(chart, `Site ${SITE_ID}`)).toMatchObject({
            strokeStyle: 'rgba(0,0,0,.5)',
            lineWidth: 3,
            pointStyle: 'line',
        });
    });

    test('draws the selected line in translucent black', () => {
        const options = lineOptions(chart, line);

        expect(`${options.borderColor}`).toBe('rgba(0, 0, 0, 0.5)');
        expect(`${options.backgroundColor}`).toBe('rgba(0, 0, 0, 0.5)');
        expect(options.borderWidth).toBe(3);
        expect(options.spanGaps).toBe(true);
    });

    test('draws flag-coloured points with a thin black border', () => {
        expect(line.data[0].Flag).toBe('1');
        expect(pointOptions(chart, line, 0)).toMatchObject({
            backgroundColor: 'rgba(254, 170, 2, 0.75)',
            borderColor: 'black',
            borderWidth: 1,
            radius: 3,
        });
    });

    test('coerces y values to numbers', () => {
        const rows = siteResults
            .filter((d) => d.GroupID === SITE_ID)
            .sort((a, b) => ascending(a.SnapshotDate, b.SnapshotDate));

        expect(line.data.map((d) => d.y)).toEqual(rows.map((d) => +d.Score));
    });

    test('leaves y-axis ticks unformatted and the background white', () => {
        expect(chart.options.scales.y.ticks.callback).toBe(
            Ticks.formatters.numeric
        );
        expect(backgroundColor(chart)).toBe('white');
    });

    test('shows the result fields in the tooltip', () => {
        const title = chart.options.plugins.tooltip.callbacks.title([
            {
                dataset: line,
                dataIndex: 0,
                raw: line.data[0],
                label: line.data[0].SnapshotDate,
            },
        ]);

        expect(title).toBe(`Site ${SITE_ID} on 2003-12-01`);
        expect(tooltipLabel(chart, line, 0)).toEqual([
            'Adjusted Z-Score: 2.22',
            'Adverse Event Rate: 0.00',
            'Adverse Events: 1',
            'Days on Study: 1,007',
        ]);
    });

    test('uses the shared tooltip aesthetics', () => {
        const tooltip = chart.options.plugins.tooltip;

        expect(tooltip.backgroundColor).toBe('rgba(255,255,255,.85)');
        expect(tooltip.bodyColor).toBe('black');
        expect(tooltip.titleColor).toBe('black');
        expect(tooltip.borderColor).toBe('black');
        expect(tooltip.bodyFont).toMatchObject({
            family: 'roboto',
            size: 12,
            weight: 'bold',
        });
        expect(tooltip.titleFont).toMatchObject({
            family: 'roboto',
            lineHeight: 1.5,
            size: 16,
            weight: 'bold',
        });
    });

    test('draws a box plot by default', () => {
        expect(findDataset(chart, (d) => d.type === 'boxplot')).toBeDefined();
        expect(findDataset(chart, (d) => d.type === 'violin')).toBeUndefined();
    });

    test('draws no distribution with "none"', () => {
        expect(
            findDataset(
                siteChart({ distributionDisplay: 'none' }),
                isDistribution
            )
        ).toBeUndefined();
    });
});

describe('study-level chart without the new options', () => {
    test('shows the legend with the selected-study entry first', () => {
        const chart = render(
            [studyRow('2024-01-01', 0.04), studyRow('2024-02-01', 0.05)],
            studyConfig()
        );

        expect(chart.legend.legendItems.map((item) => item.text)).toEqual([
            'Study STUDY001',
            'Study Distribution',
            ...FLAG_ENTRIES.map(([text]) => text),
        ]);
        expect(legendItem(chart, 'Study STUDY001')).toMatchObject({
            strokeStyle: 'rgba(0,0,0,.5)',
            lineWidth: 1,
            pointStyle: 'line',
        });
    });

    test('a Score chart coerces a missing value to 0 and joins the line', () => {
        const rows = [
            studyRow('2024-01-01', 0.04, { Score: 1.5 }),
            studyRow('2024-02-01', 0.05, { Score: null }),
            studyRow('2024-03-01', 0.06, { Score: 2.5 }),
        ];
        const chart = render(rows, studyConfig({ y: 'Score' }));
        const line = selectedLine(chart);

        expect(line.data.map((d) => d.y)).toEqual([1.5, 0, 2.5]);
        expect(lineOptions(chart, line).spanGaps).toBe(true);
    });

    test('a chart with a complete interval shows it to three decimals', () => {
        const chart = render(
            [studyRow('2024-01-01', 0.037)],
            studyConfig(),
            null,
            interval('2024-01-01', 0.02, 0.05)
        );
        const average = findDataset(
            chart,
            (dataset) => dataset.purpose === 'aggregate'
        );

        expect(tooltipLabel(chart, average, 0)).toEqual([
            'Eligibility: 0.037',
            'Confidence Interval: (0.020, 0.050)',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });
});
