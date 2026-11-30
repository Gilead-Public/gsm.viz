/**
 * @jest-environment jsdom
 */

import bars from '../../src/bars.js';
import updateData from '../../src/bars/updateData.js';

describe('bars/updateData legend visibility (#616)', () => {
    const spec = {
        mapping: { x: 'category', y: 'value', fill: 'group' },
    };
    const initialData = [
        { category: 'A', value: 10, group: 'X' },
        { category: 'A', value: 5, group: 'Y' },
        { category: 'B', value: 20, group: 'X' },
        { category: 'C', value: 15, group: 'Y' },
    ];
    const nextData = [
        { category: 'D', value: 4, group: 'Y' },
        { category: 'D', value: 8, group: 'X' },
        { category: 'E', value: 6, group: 'X' },
        { category: 'F', value: 3, group: 'Y' },
    ];

    function visibility(chart) {
        return chart.data.datasets.map((ds, i) => [
            ds.label,
            chart.isDatasetVisible(i),
        ]);
    }

    function indexOf(chart, label) {
        return chart.data.datasets.findIndex((ds) => ds.label === label);
    }

    function hide(chart, label) {
        chart.setDatasetVisibility(indexOf(chart, label), false);
        chart.update();
    }

    function hideViaLegend(chart, label) {
        const datasetIndex = indexOf(chart, label);
        chart.options.plugins.legend.onClick({}, { datasetIndex }, { chart });
    }

    test('keeps a hidden fill group hidden when the new data contain it', () => {
        const chart = bars(document.createElement('div'), initialData, spec);
        hide(chart, 'X');

        updateData(chart, nextData, spec);

        expect(visibility(chart)).toEqual(
            expect.arrayContaining([
                ['X', false],
                ['Y', true],
            ])
        );
    });

    test('re-filters the dynamic category axis for groups that stay hidden', () => {
        const dynamicSpec = { ...spec, theme: { dynamicCategoryAxis: true } };
        const chart = bars(
            document.createElement('div'),
            initialData,
            dynamicSpec
        );
        hideViaLegend(chart, 'X');
        expect(chart.data.labels).toEqual(['A', 'C']);

        updateData(chart, nextData, dynamicSpec);

        expect(visibility(chart)).toEqual(
            expect.arrayContaining([
                ['X', false],
                ['Y', true],
            ])
        );
        // E has only 'X' rows, so it stays off the axis while 'X' is hidden.
        expect(chart.data.labels).toEqual(['D', 'F']);
    });

    test('does not fail when a hidden group is absent from the new data', () => {
        const chart = bars(document.createElement('div'), initialData, spec);
        hide(chart, 'X');

        const onlyY = nextData.filter((d) => d.group === 'Y');
        expect(() => updateData(chart, onlyY, spec)).not.toThrow();
        expect(visibility(chart)).toEqual([['Y', true]]);
    });
});
