import configure from '../../src/groupOverview/configure.js';

describe('configuration', () => {
    const config = configure({});

    test('configure() accepts metric metadata object and returns config object', () => {
        const settings = Object.keys(config).sort();

        expect(settings).toEqual(
            [
                'GroupLevel',
                'ComparisonRiskScoreMetricID',
                'ComparisonRiskScoreLabel',
                'SiteRiskScoreMetricID',
                'SiteRiskScoreURL',
                'groupLabelKey',
                'groupParticipantCountKey',
                'groupTooltipKeys',
                'resultTooltipKeys',
                'groupClickCallback',
                'metricClickCallback',
            ].sort()
        );
    });

    test('ComparisonRiskScoreMetricID and ComparisonRiskScoreLabel default to null / a sensible label and can be overridden', () => {
        expect(config.ComparisonRiskScoreMetricID).toBeNull();
        expect(config.ComparisonRiskScoreLabel).toBe('Adjusted Risk Score');

        const overridden = configure({
            ComparisonRiskScoreMetricID: 'Analysis_srs0002',
            ComparisonRiskScoreLabel: 'Comparison Score',
        });
        expect(overridden.ComparisonRiskScoreMetricID).toBe('Analysis_srs0002');
        expect(overridden.ComparisonRiskScoreLabel).toBe('Comparison Score');
    });
});
