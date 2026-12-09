import formatResultTooltipContent from '../../src/util/formatResultTooltipContent.js';

const config = {
    GroupLevel: 'Study',
    dataType: 'continuous',
    yLabel: 'Eligibility',
    Numerator: 'Number of ineligible participants',
    Denominator: 'All enrolled',
};

function content(bounds, overrides = {}) {
    const datum = { Metric: 0.037, Numerator: 37, Denominator: 988, ...bounds };

    return formatResultTooltipContent(
        { dataset: { type: 'line', data: [datum] }, dataIndex: 0 },
        { ...config, ...overrides }
    );
}

describe('study-level result tooltip', () => {
    test('shows a complete interval to three decimals', () => {
        expect(content({ lowerCI: 0.02, upperCI: 0.05 })).toEqual([
            'Eligibility: 0.037',
            'Confidence Interval: (0.020, 0.050)',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });

    test.each([
        ['absent', {}],
        ['null', { lowerCI: null, upperCI: null }],
        ['undefined', { lowerCI: undefined, upperCI: undefined }],
    ])('omits the interval when both bounds are %s', (_, bounds) => {
        expect(content(bounds)).toEqual([
            'Eligibility: 0.037',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });

    test('shows a dash for a single missing bound', () => {
        expect(content({ lowerCI: null, upperCI: 0.05 })[1]).toBe(
            'Confidence Interval: (—, 0.050)'
        );
        expect(content({ lowerCI: 0.02 })[1]).toBe(
            'Confidence Interval: (0.020, —)'
        );
    });

    test('shows a zero bound as a value', () => {
        expect(content({ lowerCI: 0, upperCI: 0.05 })[1]).toBe(
            'Confidence Interval: (0.000, 0.050)'
        );
    });

    test('uses the metric formatter for the value and bounds, not the counts', () => {
        const metricFormatter = (value) => `${(value * 100).toFixed(1)}%`;

        expect(
            content({ lowerCI: 0.02, upperCI: null }, { metricFormatter })
        ).toEqual([
            'Eligibility: 3.7%',
            'Confidence Interval: (2.0%, —)',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });
});
