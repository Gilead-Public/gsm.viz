/**
 * @jest-environment jsdom
 */

import bars from '../../src/bars.js';

global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

const data = [
    { category: 'A', value: 10 },
    { category: 'B', value: 20 },
    { category: 'C', value: 30 },
];
const spec = { mapping: { x: 'category', y: 'value' } };

function makeChart(specOverrides = {}) {
    const container = document.createElement('div');
    return bars(container, data, { ...spec, ...specOverrides });
}

function simulateClick(chart, datasetIndex, index) {
    const activeElements = [{ datasetIndex, index }];
    chart.options.onClick({}, activeElements, chart);
}

function simulateHover(chart, datasetIndex, index) {
    const target = { style: { cursor: '' } };
    const event = { native: { target } };
    const activeElements = index !== undefined ? [{ datasetIndex, index }] : [];
    chart.options.onHover(event, activeElements, chart);
    return target;
}

describe('bars callbacks', () => {
    describe('onClick', () => {
        test('calls spec.callbacks.onClick with the clicked point', () => {
            const onClick = jest.fn();
            const chart = makeChart({ callbacks: { onClick } });
            simulateClick(chart, 0, 1);
            expect(onClick).toHaveBeenCalledTimes(1);
            const [point] = onClick.mock.calls[0];
            expect(point.x).toBe('B');
            expect(point.y).toBe(20);
        });

        test('passes the event as the second argument', () => {
            const onClick = jest.fn();
            const chart = makeChart({ callbacks: { onClick } });
            const event = { type: 'click' };
            chart.options.onClick(
                event,
                [{ datasetIndex: 0, index: 0 }],
                chart
            );
            const [, receivedEvent] = onClick.mock.calls[0];
            expect(receivedEvent).toBe(event);
        });

        test('point includes _datum referencing the original data row', () => {
            const onClick = jest.fn();
            const chart = makeChart({ callbacks: { onClick } });
            simulateClick(chart, 0, 0);
            const [point] = onClick.mock.calls[0];
            expect(point._datum).toEqual({ category: 'A', value: 10 });
        });

        test('does not call onClick when clicking empty space (no activeElements)', () => {
            const onClick = jest.fn();
            const chart = makeChart({ callbacks: { onClick } });
            chart.options.onClick({}, [], chart);
            expect(onClick).not.toHaveBeenCalled();
        });

        test('does not throw when no callbacks are provided', () => {
            const chart = makeChart();
            expect(() => chart.options.onClick({}, [], chart)).not.toThrow();
            expect(() =>
                chart.options.onClick(
                    {},
                    [{ datasetIndex: 0, index: 0 }],
                    chart
                )
            ).not.toThrow();
        });
    });

    describe('onHover', () => {
        test('calls spec.callbacks.onHover with the hovered point', () => {
            const onHover = jest.fn();
            const chart = makeChart({ callbacks: { onHover } });
            simulateHover(chart, 0, 2);
            expect(onHover).toHaveBeenCalledTimes(1);
            const [point] = onHover.mock.calls[0];
            expect(point.x).toBe('C');
            expect(point.y).toBe(30);
        });

        test('passes the event as the second argument to onHover', () => {
            const onHover = jest.fn();
            const chart = makeChart({ callbacks: { onHover } });
            const target = { style: { cursor: '' } };
            const event = { native: { target } };
            chart.options.onHover(
                event,
                [{ datasetIndex: 0, index: 0 }],
                chart
            );
            const [, receivedEvent] = onHover.mock.calls[0];
            expect(receivedEvent).toBe(event);
        });

        test('sets cursor to pointer when hovering a bar with onHover callback', () => {
            const chart = makeChart({ callbacks: { onHover: jest.fn() } });
            const target = simulateHover(chart, 0, 0);
            expect(target.style.cursor).toBe('pointer');
        });

        test('sets cursor to pointer when hovering a bar with onClick callback (no onHover)', () => {
            const chart = makeChart({ callbacks: { onClick: jest.fn() } });
            const target = simulateHover(chart, 0, 0);
            expect(target.style.cursor).toBe('pointer');
        });

        test('resets cursor to default when not hovering a bar', () => {
            const chart = makeChart({ callbacks: { onHover: jest.fn() } });
            const target = simulateHover(chart, undefined, undefined);
            expect(target.style.cursor).toBe('default');
        });

        test('does not call onHover when not hovering a bar', () => {
            const onHover = jest.fn();
            const chart = makeChart({ callbacks: { onHover } });
            simulateHover(chart, undefined, undefined);
            expect(onHover).not.toHaveBeenCalled();
        });

        test('does not throw when no callbacks are provided', () => {
            const chart = makeChart();
            const target = { style: { cursor: '' } };
            const event = { native: { target } };
            expect(() =>
                chart.options.onHover(
                    event,
                    [{ datasetIndex: 0, index: 0 }],
                    chart
                )
            ).not.toThrow();
            expect(() => chart.options.onHover(event, [], chart)).not.toThrow();
        });

        test('does not set cursor when no callbacks are provided', () => {
            const chart = makeChart();
            const target = { style: { cursor: '' } };
            const event = { native: { target } };
            chart.options.onHover(
                event,
                [{ datasetIndex: 0, index: 0 }],
                chart
            );
            expect(target.style.cursor).toBe('');
        });

        test('does not throw when event.native is null', () => {
            const chart = makeChart({ callbacks: { onClick: jest.fn() } });
            const event = { native: null };
            expect(() =>
                chart.options.onHover(
                    event,
                    [{ datasetIndex: 0, index: 0 }],
                    chart
                )
            ).not.toThrow();
        });

        test('does not throw when event.native is undefined', () => {
            const chart = makeChart({ callbacks: { onHover: jest.fn() } });
            const event = {};
            expect(() =>
                chart.options.onHover(
                    event,
                    [{ datasetIndex: 0, index: 0 }],
                    chart
                )
            ).not.toThrow();
        });
    });

    describe('multi-series', () => {
        const multiData = [
            { category: 'A', value: 10, group: 'X' },
            { category: 'A', value: 5, group: 'Y' },
            { category: 'B', value: 20, group: 'X' },
        ];

        test('onClick receives point with _fill from the correct dataset', () => {
            const onClick = jest.fn();
            const container = document.createElement('div');
            const chart = bars(container, multiData, {
                mapping: { x: 'category', y: 'value', fill: 'group' },
                callbacks: { onClick },
            });
            // Dataset 0 = 'X' group
            chart.options.onClick({}, [{ datasetIndex: 0, index: 0 }], chart);
            const [point] = onClick.mock.calls[0];
            expect(point._fill).toBe('X');
        });
    });
});

describe('bars zero-value bars (#564)', () => {
    function attachedContainer() {
        const container = document.createElement('div');
        document.body.appendChild(container);
        return container;
    }

    afterEach(() => {
        document.body.innerHTML = '';
    });

    const zeroData = [
        { category: 'A', value: 0 },
        { category: 'B', value: 20 },
    ];

    function valueLength(chart, index) {
        const element = chart.getDatasetMeta(0).data[index];
        return chart.options.indexAxis === 'y'
            ? Math.abs(element.width)
            : Math.abs(element.height);
    }

    test.each(['vertical', 'horizontal'])(
        'a %s zero-value bar keeps a hit area by default',
        (orientation) => {
            const chart = bars(attachedContainer(), zeroData, {
                ...spec,
                orientation,
            });
            expect(valueLength(chart, 0)).toBeGreaterThan(1);

            const element = chart.getDatasetMeta(0).data[0];
            const { x, y } = element.getCenterPoint();
            expect(element.inRange(x, y)).toBe(true);
        }
    );

    test.each([
        ['stack', 'vertical', true],
        ['stack', 'horizontal', true],
        ['fill', 'vertical', true],
        ['fill', 'horizontal', true],
        ['stack', 'vertical', false],
        ['fill', 'horizontal', false],
    ])(
        'zero observations follow visible groups (%s, %s, dynamic %s)',
        (position, orientation, dynamicCategoryAxis) => {
            const onClick = jest.fn();
            const chart = bars(
                sizedContainer(),
                [
                    { category: 'A', value: 0, group: 'X' },
                    { category: 'A', value: 5, group: 'Y' },
                    { category: 'B', value: 2, group: 'X' },
                ],
                {
                    mapping: { x: 'category', y: 'value', fill: 'group' },
                    position,
                    orientation,
                    theme: { dynamicCategoryAxis, animation: false },
                    callbacks: { onClick },
                }
            );
            const x = chart.data.datasets.findIndex((ds) => ds.label === 'X');
            const y = chart.data.datasets.findIndex((ds) => ds.label === 'Y');
            const categoryKey = orientation === 'horizontal' ? 'y' : 'x';
            const zeroIndex = () =>
                chart.data.datasets[x].data.findIndex(
                    (point) => point[categoryKey] === 'A' && point._datum
                );
            const zeroLength = () => {
                const element = chart.getDatasetMeta(x).data[zeroIndex()];
                return Math.abs(
                    orientation === 'horizontal'
                        ? element.width
                        : element.height
                );
            };
            const toggleY = () =>
                chart.options.plugins.legend.onClick(
                    {},
                    { datasetIndex: y },
                    { chart }
                );
            const expectSuppressed = () => {
                const index = zeroIndex();
                expect(index).toBeGreaterThanOrEqual(0);
                const element = chart.getDatasetMeta(x).data[index];
                expect(element.skip).toBe(true);
                expect(
                    chart.data.datasets[x].data[index][
                        orientation === 'horizontal' ? 'x' : 'y'
                    ]
                ).toBe(0);
                expect(
                    chart.getDatasetMeta(x).controller.getParsed(index)[
                        orientation === 'horizontal' ? 'x' : 'y'
                    ]
                ).toBeNull();
                expect(
                    chart.options.plugins.tooltip.filter({
                        raw: chart.data.datasets[x].data[index],
                        element,
                    })
                ).toBe(false);
            };

            expectSuppressed();

            toggleY();
            expect(chart.data.labels).toContain('A');
            expect(zeroIndex()).toBeGreaterThanOrEqual(0);
            expect(zeroLength()).toBeGreaterThan(1);
            const element = chart.getDatasetMeta(x).data[zeroIndex()];
            const center = element.getCenterPoint();
            const active = chart.getElementsAtEventForMode(
                { native: {}, ...center },
                'nearest',
                { intersect: true, includeInvisible: true },
                false
            );
            expect(active).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        datasetIndex: x,
                        index: zeroIndex(),
                    }),
                ])
            );
            chart.options.onClick({}, active, chart);
            expect(onClick).toHaveBeenCalledWith(
                expect.objectContaining({
                    _datum: { category: 'A', value: 0, group: 'X' },
                }),
                expect.anything()
            );

            toggleY();
            expectSuppressed();
            chart.destroy();
        }
    );

    test('zero-only groups survive data updates while other groups are hidden', () => {
        const chartSpec = {
            mapping: { x: 'category', y: 'value', fill: 'group' },
            theme: { dynamicCategoryAxis: true },
        };
        const rows = [
            { category: 'A', value: 0, group: 'X' },
            { category: 'A', value: 5, group: 'Y' },
        ];
        const chart = bars(sizedContainer(), rows, chartSpec);
        const toggleY = () => {
            const datasetIndex = chart.data.datasets.findIndex(
                (ds) => ds.label === 'Y'
            );
            chart.options.plugins.legend.onClick(
                {},
                { datasetIndex },
                { chart }
            );
        };
        toggleY();
        chart.helpers.updateData(chart, rows, chartSpec);
        const x = chart.data.datasets.findIndex((ds) => ds.label === 'X');
        expect(chart.data.labels).toContain('A');
        expect(chart.data.datasets[x].data[0]._datum).toEqual(rows[0]);
        expect(chart.getDatasetMeta(x).data[0].skip).not.toBe(true);
        expect(
            Math.abs(chart.getDatasetMeta(x).data[0].height)
        ).toBeGreaterThan(1);
        toggleY();
        expect(chart.getDatasetMeta(x).data[0].skip).toBe(true);
        chart.helpers.updateSpec(chart, { position: 'dodge' });
        expect(chart.getDatasetMeta(x).data[0].skip).not.toBe(true);
        expect(
            Math.abs(chart.getDatasetMeta(x).data[0].height)
        ).toBeGreaterThan(1);
        chart.destroy();
    });

    test('alignment placeholders for absent groups stay empty', () => {
        const chart = bars(
            sizedContainer(),
            [
                { category: 'A', value: 10, group: 'X' },
                { category: 'B', value: 10, group: 'X' },
                { category: 'A', value: 10, group: 'Y' },
                { category: 'C', value: 10, group: 'Y' },
                { category: 'B', value: 10, group: 'Z' },
            ],
            {
                mapping: { x: 'category', y: 'value', fill: 'group' },
                theme: { dynamicCategoryAxis: true },
                callbacks: { onClick: jest.fn(), onHover: jest.fn() },
            }
        );
        const datasetIndex = (label) =>
            chart.data.datasets.findIndex((ds) => ds.label === label);
        chart.options.plugins.legend.onClick(
            {},
            { datasetIndex: datasetIndex('Z') },
            { chart }
        );

        // 'Y' has no row for 'B', so it gets an alignment placeholder there.
        const y = datasetIndex('Y');
        const b = chart.data.datasets[y].data.findIndex((p) => p.x === 'B');
        expect(chart.data.datasets[y].data[b]._placeholder).toBe(true);
        const element = chart.getDatasetMeta(y).data[b];
        expect(Math.abs(element.height) || 0).toBeLessThan(1);

        // Clicks, hovers, and tooltips ignore the placeholder.
        const active = [{ datasetIndex: y, index: b }];
        chart.options.onClick({}, active, chart);
        chart.options.onHover({}, active, chart);
        const { callbacks } = chart.data._spec_;
        expect(callbacks.onClick).not.toHaveBeenCalled();
        expect(callbacks.onHover).not.toHaveBeenCalled();
        const tooltipItem = { raw: chart.data.datasets[y].data[b] };
        expect(chart.options.plugins.tooltip.filter(tooltipItem)).toBe(false);
    });
    test('theme.minBarLength: 0 restores zero-length bars', () => {
        const chart = bars(attachedContainer(), zeroData, {
            ...spec,
            theme: { minBarLength: 0 },
        });
        expect(valueLength(chart, 0)).toBeLessThan(1);
    });
});

// jsdom has no layout, so report a fixed container size to Chart.js.
function sizedContainer() {
    const container = document.createElement('div');
    container.getBoundingClientRect = () => ({
        width: 400,
        height: 300,
        top: 0,
        left: 0,
        right: 400,
        bottom: 300,
    });
    document.body.appendChild(container);
    return container;
}

describe('bars outside total labels (#565)', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    test.each([
        ['vertical', 'y'],
        ['horizontal', 'x'],
    ])(
        'a %s chart extends its value axis past the tallest bar',
        (orientation, valueAxis) => {
            const chart = bars(
                sizedContainer(),
                [
                    { category: 'A', value: 100 },
                    { category: 'B', value: 40 },
                ],
                {
                    ...spec,
                    orientation,
                    annotations: { labels: { total: { display: true } } },
                }
            );
            const scale = chart.scales[valueAxis];
            expect(scale.max).toBeGreaterThan(100);
            const end = scale.getPixelForValue(100);
            const edge = orientation === 'horizontal' ? scale.right : scale.top;
            expect(Math.abs(edge - end)).toBeGreaterThanOrEqual(12);
        }
    );
});

describe('bars outside total labels at creation (#565)', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    test('label callbacks that read the chart area do not break creation', () => {
        const usesChartArea = (context) => context.chart.chartArea.width;
        const chart = bars(
            sizedContainer(),
            [
                { category: 'A', value: 100 },
                { category: 'B', value: 40 },
            ],
            {
                ...spec,
                annotations: {
                    labels: {
                        total: {
                            display: true,
                            font: (context) => ({
                                size: usesChartArea(context) > 0 ? 12 : 10,
                            }),
                            formatter: (value, context) =>
                                usesChartArea(context) > 0 ? `${value}` : '',
                        },
                    },
                },
            }
        );
        expect(chart.scales.y.max).toBeGreaterThan(100);
    });

    test('labels revealed by a later resize get space on that update', () => {
        const manyBars = Array.from({ length: 20 }, (_, i) => ({
            category: `C${i}`,
            value: i === 0 ? 100 : 10,
        }));
        const chart = bars(sizedContainer(), manyBars, {
            ...spec,
            annotations: {
                labels: {
                    total: {
                        display: true,
                        formatter: () => 'a total label far wider than its bar',
                    },
                },
            },
        });
        expect(chart.scales.y.max).toBe(100);

        // Wide enough that every bar is thicker than the label.
        chart.resize(2000, 300);
        expect(chart.scales.y.max).toBeGreaterThan(100);
    });
    test('labels hidden to avoid category overlap reserve no space', () => {
        const manyBars = Array.from({ length: 20 }, (_, i) => ({
            category: `C${i}`,
            value: i === 0 ? 100 : 10,
        }));
        const total = {
            display: true,
            formatter: () => 'a total label far wider than its bar',
        };
        const render = (avoidCategoryOverlap) =>
            bars(sizedContainer(), manyBars, {
                ...spec,
                annotations: {
                    labels: { total: { ...total, avoidCategoryOverlap } },
                },
            });

        expect(render(true).scales.y.max).toBe(100);
        expect(render(false).scales.y.max).toBeGreaterThan(100);
    });
});
