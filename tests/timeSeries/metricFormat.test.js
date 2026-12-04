/**
 * @jest-environment jsdom
 */

import { format } from 'd3';
import { Ticks } from 'chart.js';

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import configure from '../../src/timeSeries/configure.js';
import { studyConfig, studyRow } from './fixtures/study.js';
import { render, renderSized, selectedLine, tooltipLabel } from './helpers.js';

const rows = () => [
    studyRow('2024-01-01', 0.037, { lowerCI: 0.02, upperCI: 0.05 }),
    studyRow('2024-02-01', 0.041),
];

const ticks = (chart) => chart.options.scales.y.ticks.callback;
const firstLabel = (chart) => tooltipLabel(chart, selectedLine(chart), 0);

describe('metricFormat in a Study metric chart', () => {
    test('is compiled once into a formatter on the config', () => {
        const config = configure(
            studyConfig({ metricFormat: '.1%' }),
            rows(),
            null,
            null
        );

        expect(config.metricFormatter(0.037)).toBe('3.7%');
    });

    test('labels the drawn y-axis ticks with rates', () => {
        const chart = renderSized(rows(), studyConfig({ metricFormat: '.1%' }));
        const drawn = chart.scales.y.ticks;
        const values = drawn.map((tick) => tick.value);

        expect(drawn.length).toBeGreaterThan(2);
        expect(Math.max(...values)).toBeGreaterThanOrEqual(0.041);
        expect(Math.max(...values)).toBeLessThan(0.1);
        drawn.forEach((tick) =>
            expect(tick.label).toBe(format('.1%')(tick.value))
        );
    });

    test('is accepted on a logarithmic y-axis', () => {
        const chart = renderSized(
            rows(),
            studyConfig({ metricFormat: '.1%', yType: 'logarithmic' })
        );

        chart.scales.y.ticks.forEach((tick) =>
            expect(tick.label).toBe(format('.1%')(tick.value))
        );
    });

    test('formats the tooltip metric and interval, not the counts', () => {
        const chart = render(rows(), studyConfig({ metricFormat: '.1%' }));

        expect(firstLabel(chart)).toEqual([
            'Eligibility: 3.7%',
            'Confidence Interval: (2.0%, 5.0%)',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });

    test('updateData applies a replaced format and restores the default when removed', () => {
        const chart = render(rows(), studyConfig({ metricFormat: '.1%' }));

        chart.helpers.updateData(
            chart,
            rows(),
            studyConfig({ metricFormat: '.2%' })
        );
        expect(ticks(chart)(0.05)).toBe('5.00%');
        expect(firstLabel(chart)[0]).toBe('Eligibility: 3.70%');

        chart.helpers.updateData(chart, rows(), studyConfig());
        expect(ticks(chart)).toBe(Ticks.formatters.numeric);
        expect(firstLabel(chart).slice(0, 2)).toEqual([
            'Eligibility: 0.037',
            'Confidence Interval: (0.020, 0.050)',
        ]);
    });
});

describe('metricFormat validation', () => {
    test.each(['not a format', 5, {}])('rejects %p', (metricFormat) => {
        expect(() =>
            configure(studyConfig({ metricFormat }), rows(), null, null)
        ).toThrow(/metricFormat/);
    });

    test('rejects a categorical y-axis, whose ticks are indices', () => {
        expect(() =>
            render(
                rows(),
                studyConfig({ metricFormat: '.1%', yType: 'category' })
            )
        ).toThrow(/metricFormat needs a numeric y-axis/);
    });

    test('rejects an invalid format outside Study metric mode too', () => {
        expect(() =>
            configure(
                studyConfig({ y: 'Score', metricFormat: 'not a format' }),
                rows(),
                null,
                null
            )
        ).toThrow(/metricFormat/);
    });
});

describe('metricFormat outside Study metric mode', () => {
    test('has no effect on a Study Score chart', () => {
        const chart = render(
            rows().map((row) => ({ ...row, Score: 1.5 })),
            studyConfig({ y: 'Score', metricFormat: '.1%' })
        );

        expect(chart.data.config.metricFormatter).toBeNull();
        expect(ticks(chart)).toBe(Ticks.formatters.numeric);
        expect(firstLabel(chart)[0]).toBe('Score: 0.037');
    });

    test('has no effect on a Site Metric chart', () => {
        const metric = metricMetadata.find((d) => d.MetricID === 'kri0001');
        const chart = render(
            results.filter((d) => d.MetricID === 'kri0001'),
            {
                ...metric,
                y: 'Metric',
                selectedGroupIDs: ['61'],
                metricFormat: '.1%',
            }
        );

        expect(chart.data.config.metricFormatter).toBeNull();
        expect(ticks(chart)).toBe(Ticks.formatters.numeric);
        expect(firstLabel(chart)).toEqual([
            'Adjusted Z-Score: 2.22',
            'Adverse Event Rate: 0.00',
            'Adverse Events: 1',
            'Days on Study: 1,007',
        ]);
    });
});
