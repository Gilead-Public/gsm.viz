/**
 * @jest-environment jsdom
 */

import { studyConfig, studyRow } from './fixtures/study.js';
import { render, selectedLine, tooltipLabel } from './helpers.js';

describe('study tooltip with bounds on the result row', () => {
    test('shows a blank bound as missing and a zero bound as zero', () => {
        const chart = render(
            [studyRow('2024-01-01', 0.037, { lowerCI: '', upperCI: 0 })],
            studyConfig(),
            null,
            null
        );

        expect(tooltipLabel(chart, selectedLine(chart), 0)).toEqual([
            'Eligibility: 0.037',
            'Confidence Interval: (—, 0.000)',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });

    test('omits the interval when the row has none', () => {
        const chart = render([studyRow('2024-01-01', 0.037)], studyConfig());

        expect(tooltipLabel(chart, selectedLine(chart), 0)).toEqual([
            'Eligibility: 0.037',
            'Number of ineligible participants: 37',
            'All enrolled: 988',
        ]);
    });
});
