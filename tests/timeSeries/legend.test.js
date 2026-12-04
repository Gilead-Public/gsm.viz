/**
 * @jest-environment jsdom
 */

import results from '../../examples/data/results.json';
import metricMetadata from '../../examples/data/metricMetadata.json';

import configure from '../../src/timeSeries/configure.js';
import { STUDY_ID, studyConfig, studyRow } from './fixtures/study.js';
import { renderSized } from './helpers.js';

const siteMetric = metricMetadata.find((d) => d.MetricID === 'kri0001');
const siteResults = results.filter((d) => d.MetricID === 'kri0001');
const studyRows = () => [
    studyRow('2024-01-01', 0.037),
    studyRow('2024-02-01', 0.041),
];

const charts = {
    Site: (overrides = {}) =>
        renderSized(siteResults, {
            ...siteMetric,
            selectedGroupIDs: ['61'],
            ...overrides,
        }),
    Study: (overrides = {}) => renderSized(studyRows(), studyConfig(overrides)),
};

describe.each(Object.keys(charts))('%s legend', (level) => {
    test('is shown and takes space by default', () => {
        const chart = charts[level]();

        expect(chart.options.plugins.legend.display).toBe(true);
        expect(chart.legend.height).toBeGreaterThan(0);
    });

    test('is hidden and takes no space with displayLegend: false', () => {
        const chart = charts[level]({ displayLegend: false });

        expect(chart.options.plugins.legend.display).toBe(false);
        expect(chart.legend.height).toBe(0);
    });
});

describe('displayLegend through the update helpers', () => {
    test('updateData hides the legend and shows it again when the option is removed', () => {
        const chart = charts.Study();

        chart.helpers.updateData(
            chart,
            studyRows(),
            studyConfig({ displayLegend: false })
        );
        expect(chart.options.plugins.legend.display).toBe(false);
        expect(chart.legend.height).toBe(0);

        chart.helpers.updateData(chart, studyRows(), studyConfig());
        expect(chart.options.plugins.legend.display).toBe(true);
        expect(chart.legend.height).toBeGreaterThan(0);
    });

    test('updateSelectedGroupIDs keeps the legend hidden', () => {
        const chart = charts.Study({ displayLegend: false });

        chart.helpers.updateSelectedGroupIDs([]);
        chart.helpers.updateSelectedGroupIDs([STUDY_ID]);

        expect(chart.options.plugins.legend.display).toBe(false);
    });
});

describe('displayLegend validation', () => {
    test.each(['false', 0, {}])('rejects %p', (displayLegend) => {
        expect(() =>
            configure(studyConfig({ displayLegend }), studyRows(), null, null)
        ).toThrow(/displayLegend must be a boolean/);
    });

    test('treats null as unset, like the other options', () => {
        const config = configure(
            studyConfig({ displayLegend: null }),
            studyRows(),
            null,
            null
        );

        expect(config.displayLegend).toBe(true);
    });
});
