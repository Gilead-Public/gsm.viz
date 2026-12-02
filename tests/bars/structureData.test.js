import structureData from '../../src/bars/structureData.js';
import defaults from '../../src/bars/defaults.js';

describe('bars/structureData', () => {
    describe('single series (no fill mapping)', () => {
        const spec = {
            data: [
                { site: 'B', score: 20 },
                { site: 'A', score: 10 },
                { site: 'C', score: 30 },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
        };

        test('returns a single dataset', () => {
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(1);
        });

        test('dataset data contains parsed x/y values', () => {
            const result = structureData(spec);
            const data = result.datasets[0].data;
            expect(data).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ x: 'A', y: 10 }),
                    expect.objectContaining({ x: 'B', y: 20 }),
                    expect.objectContaining({ x: 'C', y: 30 }),
                ])
            );
        });

        test('categories are sorted alphanumerically by default', () => {
            const result = structureData(spec);
            expect(result.labels).toEqual(['A', 'B', 'C']);
        });

        test('data is ordered to match category order', () => {
            const result = structureData(spec);
            const data = result.datasets[0].data;
            expect(data.map((d) => d.x)).toEqual(['A', 'B', 'C']);
        });
    });

    describe('explicit category order', () => {
        const spec = {
            data: [
                { site: 'B', score: 20 },
                { site: 'A', score: 10 },
                { site: 'C', score: 30 },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: { order: ['C', 'A', 'B'] }, y: {} },
        };

        test('respects explicit category order', () => {
            const result = structureData(spec);
            expect(result.labels).toEqual(['C', 'A', 'B']);
        });

        test('data is ordered to match explicit order', () => {
            const result = structureData(spec);
            const data = result.datasets[0].data;
            expect(data.map((d) => d.x)).toEqual(['C', 'A', 'B']);
        });

        test('categories in data but not in order are appended alphanumerically', () => {
            const specPartial = {
                ...spec,
                data: [
                    ...spec.data,
                    { site: 'D', score: 40 },
                    { site: 'E', score: 50 },
                ],
                scales: { x: { order: ['C'] }, y: {} },
            };
            const result = structureData(specPartial);
            expect(result.labels).toEqual(['C', 'A', 'B', 'D', 'E']);
        });

        test('order values with no matching data are dropped', () => {
            const specExtra = {
                ...spec,
                scales: {
                    x: { order: ['Z', 'C', 'A', 'B'] },
                    y: {},
                },
            };
            const result = structureData(specExtra);
            expect(result.labels).toEqual(['C', 'A', 'B']);
        });
    });

    describe('multi-series (fill mapping)', () => {
        const spec = {
            data: [
                { site: 'A', score: 10, group: 'X' },
                { site: 'A', score: 5, group: 'Y' },
                { site: 'B', score: 20, group: 'X' },
                { site: 'B', score: 15, group: 'Y' },
            ],
            mapping: { x: 'site', y: 'score', fill: 'group' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
        };

        test('creates one dataset per unique fill value', () => {
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(2);
        });

        test('datasets are labeled by their fill value', () => {
            const result = structureData(spec);
            const labels = result.datasets.map((ds) => ds.label);
            expect(labels).toEqual(['X', 'Y']);
        });

        test('each dataset contains data only for its fill value', () => {
            const result = structureData(spec);
            const xDataset = result.datasets.find((ds) => ds.label === 'X');
            expect(xDataset.data).toHaveLength(2);
            expect(xDataset.data.every((d) => d._fill === 'X')).toBe(true);
        });
    });

    describe('coercion and metadata', () => {
        test('coerces y values to numbers', () => {
            const spec = {
                data: [{ cat: 'A', val: '42' }],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets[0].data[0].y).toBe(42);
        });

        test('treats falsy y values as 0', () => {
            const spec = {
                data: [
                    { cat: 'A', val: null },
                    { cat: 'B', val: undefined },
                    { cat: 'C', val: '' },
                ],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const ys = result.datasets[0].data.map((d) => d.y);
            expect(ys).toEqual([0, 0, 0]);
        });

        test('preserves original datum as _datum', () => {
            const datum = { cat: 'A', val: 10, extra: 'info' };
            const spec = {
                data: [datum],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets[0].data[0]._datum).toBe(datum);
        });
    });

    describe('empty data', () => {
        test('returns empty datasets and labels for empty data', () => {
            const spec = {
                data: [],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(1);
            expect(result.datasets[0].data).toEqual([]);
            expect(result.labels).toEqual([]);
        });
    });

    describe('alphanumeric sorting', () => {
        test('sorts numerically-prefixed categories correctly', () => {
            const spec = {
                data: [
                    { cat: '10-Site', val: 1 },
                    { cat: '2-Site', val: 2 },
                    { cat: '1-Site', val: 3 },
                ],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.labels).toEqual(['1-Site', '10-Site', '2-Site']);
        });
    });

    describe('count mode (no y mapping)', () => {
        test('counts rows per category when y mapping is omitted', () => {
            const spec = {
                data: [
                    { cat: 'A' },
                    { cat: 'A' },
                    { cat: 'B' },
                    { cat: 'B' },
                    { cat: 'B' },
                ],
                mapping: { x: 'cat' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(1);
            const data = result.datasets[0].data;
            expect(data.find((d) => d.x === 'A').y).toBe(2);
            expect(data.find((d) => d.x === 'B').y).toBe(3);
        });

        test('counts rows per category per fill group', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'Y' },
                    { cat: 'B', grp: 'X' },
                ],
                mapping: { x: 'cat', fill: 'grp' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(2);
            const xDataset = result.datasets.find((ds) => ds.label === 'X');
            const yDataset = result.datasets.find((ds) => ds.label === 'Y');
            expect(xDataset.data.find((d) => d.x === 'A').y).toBe(2);
            expect(xDataset.data.find((d) => d.x === 'B').y).toBe(1);
            expect(yDataset.data.find((d) => d.x === 'A').y).toBe(1);
        });

        test('respects explicit category order in count mode', () => {
            const spec = {
                data: [{ cat: 'B' }, { cat: 'A' }, { cat: 'B' }],
                mapping: { x: 'cat' },
                orientation: 'vertical',
                scales: { x: { order: ['B', 'A'] }, y: {} },
            };
            const result = structureData(spec);
            expect(result.labels).toEqual(['B', 'A']);
            expect(result.datasets[0].data.map((d) => d.x)).toEqual(['B', 'A']);
        });

        test('preserves _datum array in count mode', () => {
            const d1 = { cat: 'A', extra: 1 };
            const d2 = { cat: 'A', extra: 2 };
            const spec = {
                data: [d1, d2],
                mapping: { x: 'cat' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets[0].data[0]._datum).toEqual([d1, d2]);
        });
    });

    describe('horizontal orientation', () => {
        test('swaps x/y in data points when orientation is horizontal', () => {
            const spec = {
                data: [
                    { site: 'A', score: 10 },
                    { site: 'B', score: 20 },
                ],
                mapping: { x: 'site', y: 'score' },
                orientation: 'horizontal',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const data = result.datasets[0].data;
            expect(data[0]).toEqual(expect.objectContaining({ x: 10, y: 'A' }));
            expect(data[1]).toEqual(expect.objectContaining({ x: 20, y: 'B' }));
        });

        test('swaps x/y in count mode with horizontal orientation', () => {
            const spec = {
                data: [{ cat: 'A' }, { cat: 'A' }, { cat: 'B' }],
                mapping: { x: 'cat' },
                orientation: 'horizontal',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const data = result.datasets[0].data;
            expect(data[0]).toEqual(expect.objectContaining({ x: 2, y: 'A' }));
            expect(data[1]).toEqual(expect.objectContaining({ x: 1, y: 'B' }));
        });

        test('keeps x/y unchanged when orientation is vertical', () => {
            const spec = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets[0].data[0]).toEqual(
                expect.objectContaining({ x: 'A', y: 10 })
            );
        });
    });

    describe('fill order (scales.fill.order)', () => {
        const spec = {
            data: [
                { cat: 'A', grp: 'Z', val: 1 },
                { cat: 'A', grp: 'Y', val: 2 },
                { cat: 'A', grp: 'X', val: 3 },
            ],
            mapping: { x: 'cat', y: 'val', fill: 'grp' },
            orientation: 'vertical',
            scales: { x: {}, y: {}, fill: { order: ['X', 'Y', 'Z'] } },
        };

        test('reorders datasets according to scales.fill.order', () => {
            const result = structureData(spec);
            expect(result.datasets.map((ds) => ds.label)).toEqual([
                'X',
                'Y',
                'Z',
            ]);
        });

        test('drops fill order values with no matching data', () => {
            const specExtra = {
                ...spec,
                scales: {
                    x: {},
                    y: {},
                    fill: { order: ['W', 'X', 'Y', 'Z'] },
                },
            };
            const result = structureData(specExtra);
            expect(result.datasets.map((ds) => ds.label)).toEqual([
                'X',
                'Y',
                'Z',
            ]);
        });

        test('fill values not in fill.order are excluded (not appended)', () => {
            // When fill.order is provided it acts as an allowlist: only the listed
            // fill values are rendered. Values present in data but absent from
            // fill.order are dropped rather than appended at the end.
            const specPartial = {
                ...spec,
                scales: {
                    x: {},
                    y: {},
                    fill: { order: ['Z'] },
                },
            };
            const result = structureData(specPartial);
            expect(result.datasets).toHaveLength(1);
            expect(result.datasets[0].label).toBe('Z');
        });

        test('palette colors follow fill order', () => {
            const specWithPalette = {
                ...spec,
                scales: {
                    x: {},
                    y: {},
                    fill: {
                        order: ['X', 'Y', 'Z'],
                        palette: ['#ff0000', '#00ff00', '#0000ff'],
                    },
                },
            };
            const result = structureData(specWithPalette);
            expect(result.datasets[0].backgroundColor).toBe('#ff0000');
            expect(result.datasets[0].label).toBe('X');
            expect(result.datasets[2].backgroundColor).toBe('#0000ff');
            expect(result.datasets[2].label).toBe('Z');
        });

        test('assigns palette colors by fill.order position when some fill values are absent from data', () => {
            // fill.order has 5 slots; data only has 3 of the 5 fill values.
            // Colors must track the value's position in fill.order, not the
            // dataset's position in the (shorter) reordered array.
            const specMissing = {
                data: [
                    { cat: 'A', grp: 'Z', val: 1 },
                    { cat: 'A', grp: 'X', val: 3 },
                    // "Y" is absent from data
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: {
                        order: ['X', 'Y', 'Z'],
                        palette: ['#ff0000', '#00ff00', '#0000ff'],
                    },
                },
            };
            const result = structureData(specMissing);
            // Only X and Z datasets should be present
            expect(result.datasets).toHaveLength(2);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const zDs = result.datasets.find((ds) => ds.label === 'Z');
            // X is at fill.order index 0 → palette[0] = #ff0000
            expect(xDs.backgroundColor).toBe('#ff0000');
            // Z is at fill.order index 2 → palette[2] = #0000ff
            expect(zDs.backgroundColor).toBe('#0000ff');
        });
    });

    describe('flag color alignment', () => {
        const FLAG_ORDER = ['-2', '-1', '0', '1', '2'];
        // Red, Amber, Green, Amber, Red — symmetric traffic-light palette
        const FLAG_PALETTE = [
            '#FF5859',
            '#FEAA02',
            '#3DAF06',
            '#FEAA02',
            '#FF5859',
        ];

        test('all five flag values present → correct traffic-light colors', () => {
            const spec = {
                data: FLAG_ORDER.map((flag) => ({ cat: 'A', flag })),
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            const byFlag = Object.fromEntries(
                result.datasets.map((ds) => [ds.label, ds.backgroundColor])
            );
            expect(byFlag['-2']).toBe('#FF5859'); // red
            expect(byFlag['-1']).toBe('#FEAA02'); // amber
            expect(byFlag['0']).toBe('#3DAF06'); // green
            expect(byFlag['1']).toBe('#FEAA02'); // amber
            expect(byFlag['2']).toBe('#FF5859'); // red
        });

        test('all five flag values present → datasets ordered -2 to 2 (legend order)', () => {
            const spec = {
                // Data intentionally in reverse order to verify reordering.
                data: [...FLAG_ORDER]
                    .reverse()
                    .map((flag) => ({ cat: 'A', flag })),
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            expect(result.datasets.map((ds) => ds.label)).toEqual([
                '-2',
                '-1',
                '0',
                '1',
                '2',
            ]);
        });

        test('only some flag values present → each flag still gets its designated color', () => {
            // Only flags -2, 0, and 2 appear in the data (no amber rows).
            const spec = {
                data: [
                    { cat: 'A', flag: '-2' },
                    { cat: 'B', flag: '0' },
                    { cat: 'C', flag: '2' },
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(3);
            const byFlag = Object.fromEntries(
                result.datasets.map((ds) => [ds.label, ds.backgroundColor])
            );
            expect(byFlag['-2']).toBe('#FF5859'); // red  (fill.order index 0)
            expect(byFlag['0']).toBe('#3DAF06'); // green (fill.order index 2)
            expect(byFlag['2']).toBe('#FF5859'); // red  (fill.order index 4)
        });

        test('only some flag values present → datasets ordered by fill.order (legend order)', () => {
            // Data arrives in scrambled order; only -2, 0, 2 present.
            const spec = {
                data: [
                    { cat: 'C', flag: '2' },
                    { cat: 'A', flag: '-2' },
                    { cat: 'B', flag: '0' },
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            expect(result.datasets.map((ds) => ds.label)).toEqual([
                '-2',
                '0',
                '2',
            ]);
        });

        test('numeric flag labels match string fill.order (type coercion)', () => {
            // Caller passes numeric flag values; fill.order uses strings.
            // reorderDatasets must coerce to string for comparison.
            const spec = {
                data: [
                    { cat: 'C', flag: 2 },
                    { cat: 'A', flag: -2 },
                    { cat: 'B', flag: 0 },
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            // Should be ordered by fill.order even though labels are numbers
            expect(result.datasets.map((ds) => String(ds.label))).toEqual([
                '-2',
                '0',
                '2',
            ]);
            // Colors must still align
            const byFlag = Object.fromEntries(
                result.datasets.map((ds) => [
                    String(ds.label),
                    ds.backgroundColor,
                ])
            );
            expect(byFlag['-2']).toBe('#FF5859'); // red
            expect(byFlag['0']).toBe('#3DAF06'); // green
            expect(byFlag['2']).toBe('#FF5859'); // red
        });
    });

    describe('unknown fill-value filtering (fill.order provided)', () => {
        const FLAG_ORDER = ['-2', '-1', '0', '1', '2'];
        const FLAG_PALETTE = [
            '#FF5859',
            '#FEAA02',
            '#3DAF06',
            '#FEAA02',
            '#FF5859',
        ];

        test('rows with fill values absent from fill.order are excluded', () => {
            const spec = {
                data: [
                    { cat: 'A', flag: '-2' },
                    { cat: 'B', flag: '' }, // unknown — should be dropped
                    { cat: 'C', flag: '0' },
                    { cat: 'D', flag: null }, // unknown — should be dropped
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { order: FLAG_ORDER } },
            };
            const result = structureData(spec);
            const labels = result.datasets.map((ds) => String(ds.label));
            expect(labels).not.toContain('');
            expect(labels).not.toContain('null');
            expect(labels).toContain('-2');
            expect(labels).toContain('0');
        });

        test('unknown fill values do not appear in the legend (dataset list)', () => {
            const spec = {
                data: [
                    { cat: 'A', flag: '2' },
                    { cat: 'A', flag: '' },
                    { cat: 'B', flag: '0' },
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { order: FLAG_ORDER } },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(2); // "0" and "2" only
        });

        test('count mode: unknown fill rows are excluded from counts', () => {
            // "A" has 2 valid flag rows and 1 unknown; count should be 2, not 3.
            const spec = {
                data: [
                    { cat: 'A', flag: '-2' },
                    { cat: 'A', flag: '-2' },
                    { cat: 'A', flag: '' }, // should not count
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { order: FLAG_ORDER } },
            };
            const result = structureData(spec);
            const ds = result.datasets.find((d) => String(d.label) === '-2');
            expect(
                ds.data.find((p) => p.x === 'A' || p.y === 'A')
            ).toBeTruthy();
            const point =
                ds.data.find((p) => p.x === 'A') ??
                ds.data.find((p) => p.y === 'A');
            // Only the 2 valid rows should be counted
            expect(point.x === 'A' ? point.y : point.x).toBe(2);
        });

        test('colors and order are unaffected by the presence of unknown fill values', () => {
            const spec = {
                data: [
                    { cat: 'C', flag: '2' },
                    { cat: 'A', flag: '' }, // unknown
                    { cat: 'B', flag: '-2' },
                ],
                mapping: { x: 'cat', fill: 'flag' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { order: FLAG_ORDER, palette: FLAG_PALETTE },
                },
            };
            const result = structureData(spec);
            expect(result.datasets.map((ds) => ds.label)).toEqual(['-2', '2']);
            const byFlag = Object.fromEntries(
                result.datasets.map((ds) => [ds.label, ds.backgroundColor])
            );
            expect(byFlag['-2']).toBe('#FF5859'); // red (index 0)
            expect(byFlag['2']).toBe('#FF5859'); // red (index 4)
        });

        test('no filtering when fill.order is absent', () => {
            // Without fill.order, all fill values (including "") should be kept.
            const spec = {
                data: [
                    { cat: 'A', group: 'X' },
                    { cat: 'B', group: '' },
                    { cat: 'C', group: 'Y' },
                ],
                mapping: { x: 'cat', fill: 'group' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets).toHaveLength(3); // X, "", Y all kept
        });
    });

    describe('fill palette', () => {
        const spec = {
            data: [
                { site: 'A', score: 10, group: 'X' },
                { site: 'B', score: 20, group: 'Y' },
                { site: 'C', score: 30, group: 'Z' },
            ],
            mapping: { x: 'site', y: 'score', fill: 'group' },
            orientation: 'vertical',
            scales: {
                x: {},
                y: {},
                fill: { palette: ['#ff0000', '#00ff00', '#0000ff'] },
            },
        };

        test('assigns palette colors to datasets as backgroundColor', () => {
            const result = structureData(spec);
            expect(result.datasets[0].backgroundColor).toBe('#ff0000');
            expect(result.datasets[1].backgroundColor).toBe('#00ff00');
            expect(result.datasets[2].backgroundColor).toBe('#0000ff');
        });

        test('cycles palette when more groups than colors', () => {
            const specCycle = {
                ...spec,
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#ff0000', '#00ff00'] },
                },
            };
            const result = structureData(specCycle);
            expect(result.datasets[0].backgroundColor).toBe('#ff0000');
            expect(result.datasets[1].backgroundColor).toBe('#00ff00');
            expect(result.datasets[2].backgroundColor).toBe('#ff0000');
        });

        test('does not set backgroundColor when no palette is provided (raw structureData call)', () => {
            const specNoPalette = {
                ...spec,
                scales: { x: {}, y: {} },
            };
            const result = structureData(specNoPalette);
            expect(result.datasets[0].backgroundColor).toBeUndefined();
        });

        test('uses first palette color as backgroundColor on single series without fill', () => {
            const specNoFill = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#ff0000'] },
                },
            };
            const result = structureData(specNoFill);
            expect(result.datasets[0].backgroundColor).toBe('#ff0000');
        });

        test('does not set backgroundColor on single series when no palette provided', () => {
            const specNoFillNoPalette = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(specNoFillNoPalette);
            expect(result.datasets[0].backgroundColor).toBeUndefined();
        });

        test('applies default palette when fill is mapped but no explicit palette is given (simulating mergeSpec)', () => {
            const specWithDefaultPalette = {
                data: [
                    { site: 'A', score: 10, group: 'X' },
                    { site: 'B', score: 20, group: 'Y' },
                    { site: 'C', score: 30, group: 'Z' },
                ],
                mapping: { x: 'site', y: 'score', fill: 'group' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: defaults.scales.fill.palette },
                },
            };
            const result = structureData(specWithDefaultPalette);
            expect(result.datasets[0].backgroundColor).toBe(
                defaults.scales.fill.palette[0]
            );
            expect(result.datasets[1].backgroundColor).toBe(
                defaults.scales.fill.palette[1]
            );
            expect(result.datasets[2].backgroundColor).toBe(
                defaults.scales.fill.palette[2]
            );
        });

        test('explicit palette overrides default palette', () => {
            const specExplicit = {
                data: [
                    { site: 'A', score: 10, group: 'X' },
                    { site: 'B', score: 20, group: 'Y' },
                ],
                mapping: { x: 'site', y: 'score', fill: 'group' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#aabbcc', '#ddeeff'] },
                },
            };
            const result = structureData(specExplicit);
            expect(result.datasets[0].backgroundColor).toBe('#aabbcc');
            expect(result.datasets[1].backgroundColor).toBe('#ddeeff');
        });
    });

    describe('borders', () => {
        test('ungrouped chart with palette sets borderWidth to 1', () => {
            const spec = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { palette: ['#4e79a7'] } },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderWidth).toBe(1);
        });

        test('ungrouped chart with palette sets borderRadius to 2', () => {
            const spec = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { palette: ['#4e79a7'] } },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderRadius).toBe(2);
        });

        test('ungrouped chart with palette sets borderColor to a darker shade', () => {
            const spec = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {}, fill: { palette: ['#4e79a7'] } },
            };
            const result = structureData(spec);
            expect(typeof result.datasets[0].borderColor).toBe('string');
            expect(result.datasets[0].borderColor).not.toBe('#4e79a7');
        });

        test('grouped chart with palette sets borderWidth to 1 on all datasets', () => {
            const spec = {
                data: [
                    { site: 'A', score: 10, grp: 'X' },
                    { site: 'B', score: 20, grp: 'Y' },
                ],
                mapping: { x: 'site', y: 'score', fill: 'grp' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#ff0000', '#00ff00'] },
                },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderWidth).toBe(1);
            expect(result.datasets[1].borderWidth).toBe(1);
        });

        test('grouped chart with palette sets borderRadius to 2 on all datasets', () => {
            const spec = {
                data: [
                    { site: 'A', score: 10, grp: 'X' },
                    { site: 'B', score: 20, grp: 'Y' },
                ],
                mapping: { x: 'site', y: 'score', fill: 'grp' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#ff0000', '#00ff00'] },
                },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderRadius).toBe(2);
            expect(result.datasets[1].borderRadius).toBe(2);
        });

        test('grouped chart with palette sets borderColor to a darker shade of each fill color', () => {
            const spec = {
                data: [
                    { site: 'A', score: 10, grp: 'X' },
                    { site: 'B', score: 20, grp: 'Y' },
                ],
                mapping: { x: 'site', y: 'score', fill: 'grp' },
                orientation: 'vertical',
                scales: {
                    x: {},
                    y: {},
                    fill: { palette: ['#ff0000', '#00ff00'] },
                },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderColor).not.toBe('#ff0000');
            expect(result.datasets[1].borderColor).not.toBe('#00ff00');
        });

        test('no border properties when no palette provided', () => {
            const spec = {
                data: [{ site: 'A', score: 10 }],
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            expect(result.datasets[0].borderWidth).toBeUndefined();
            expect(result.datasets[0].borderColor).toBeUndefined();
            expect(result.datasets[0].borderRadius).toBeUndefined();
        });
    });

    describe("position='fill' (within-category percentage normalization)", () => {
        describe('value mode', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X', val: 25 },
                    { cat: 'A', grp: 'Y', val: 75 },
                    { cat: 'B', grp: 'X', val: 40 },
                    { cat: 'B', grp: 'Y', val: 60 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'vertical',
                position: 'fill',
                scales: { x: {}, y: {} },
            };

            test('normalizes y values to percentage of category total', () => {
                const result = structureData(spec);
                const xDs = result.datasets.find((ds) => ds.label === 'X');
                const yDs = result.datasets.find((ds) => ds.label === 'Y');
                // cat A: total=100, X=25% Y=75%
                expect(xDs.data.find((d) => d.x === 'A').y).toBeCloseTo(25);
                expect(yDs.data.find((d) => d.x === 'A').y).toBeCloseTo(75);
                // cat B: total=100, X=40% Y=60%
                expect(xDs.data.find((d) => d.x === 'B').y).toBeCloseTo(40);
                expect(yDs.data.find((d) => d.x === 'B').y).toBeCloseTo(60);
            });

            test('stores original value as _rawY on each data point', () => {
                const result = structureData(spec);
                const xDs = result.datasets.find((ds) => ds.label === 'X');
                expect(xDs.data.find((d) => d.x === 'A')._rawY).toBe(25);
                expect(xDs.data.find((d) => d.x === 'B')._rawY).toBe(40);
            });

            test('category totals sum to 100 across all fill groups', () => {
                const result = structureData(spec);
                const cats = ['A', 'B'];
                for (const cat of cats) {
                    const total = result.datasets.reduce((sum, ds) => {
                        const pt = ds.data.find((d) => d.x === cat);
                        return sum + (pt ? pt.y : 0);
                    }, 0);
                    expect(total).toBeCloseTo(100);
                }
            });

            test('percentages are proportional to raw values', () => {
                // cat A: X=25 (25%), Y=75 (75%) — ratio 1:3
                const result = structureData(spec);
                const xDs = result.datasets.find((ds) => ds.label === 'X');
                const yDs = result.datasets.find((ds) => ds.label === 'Y');
                const xA = xDs.data.find((d) => d.x === 'A').y;
                const yA = yDs.data.find((d) => d.x === 'A').y;
                expect(yA / xA).toBeCloseTo(3);
            });
        });

        describe('count mode', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'Y' },
                    { cat: 'B', grp: 'X' },
                    { cat: 'B', grp: 'Y' },
                    { cat: 'B', grp: 'Y' },
                    { cat: 'B', grp: 'Y' },
                ],
                mapping: { x: 'cat', fill: 'grp' },
                orientation: 'vertical',
                position: 'fill',
                scales: { x: {}, y: {} },
            };

            test('normalizes counts to percentage of category total', () => {
                const result = structureData(spec);
                const xDs = result.datasets.find((ds) => ds.label === 'X');
                const yDs = result.datasets.find((ds) => ds.label === 'Y');
                // cat A: X=2 (66.7%), Y=1 (33.3%)
                expect(xDs.data.find((d) => d.x === 'A').y).toBeCloseTo(
                    (2 / 3) * 100
                );
                expect(yDs.data.find((d) => d.x === 'A').y).toBeCloseTo(
                    (1 / 3) * 100
                );
                // cat B: X=1 (25%), Y=3 (75%)
                expect(xDs.data.find((d) => d.x === 'B').y).toBeCloseTo(25);
                expect(yDs.data.find((d) => d.x === 'B').y).toBeCloseTo(75);
            });

            test('category totals sum to 100 in count mode', () => {
                const result = structureData(spec);
                for (const cat of ['A', 'B']) {
                    const total = result.datasets.reduce((sum, ds) => {
                        const pt = ds.data.find((d) => d.x === cat);
                        return sum + (pt ? pt.y : 0);
                    }, 0);
                    expect(total).toBeCloseTo(100);
                }
            });
        });

        describe('single-series (no fill mapping)', () => {
            test('each bar normalizes to 100% when there is only one series', () => {
                const spec = {
                    data: [
                        { cat: 'A', val: 10 },
                        { cat: 'B', val: 50 },
                    ],
                    mapping: { x: 'cat', y: 'val' },
                    orientation: 'vertical',
                    position: 'fill',
                    scales: { x: {}, y: {} },
                };
                const result = structureData(spec);
                result.datasets[0].data.forEach((d) => {
                    expect(d.y).toBeCloseTo(100);
                });
            });
        });

        describe('zero-total categories', () => {
            test('y remains 0 when all values for a category are 0', () => {
                const spec = {
                    data: [
                        { cat: 'A', grp: 'X', val: 0 },
                        { cat: 'A', grp: 'Y', val: 0 },
                        { cat: 'B', grp: 'X', val: 10 },
                        { cat: 'B', grp: 'Y', val: 90 },
                    ],
                    mapping: { x: 'cat', y: 'val', fill: 'grp' },
                    orientation: 'vertical',
                    position: 'fill',
                    scales: { x: {}, y: {} },
                };
                const result = structureData(spec);
                result.datasets.forEach((ds) => {
                    const ptA = ds.data.find((d) => d.x === 'A');
                    expect(ptA.y).toBe(0);
                });
            });
        });

        describe('horizontal orientation', () => {
            test('percentage values are preserved after axis swap', () => {
                const spec = {
                    data: [
                        { cat: 'A', grp: 'X', val: 30 },
                        { cat: 'A', grp: 'Y', val: 70 },
                    ],
                    mapping: { x: 'cat', y: 'val', fill: 'grp' },
                    orientation: 'horizontal',
                    position: 'fill',
                    scales: { x: {}, y: {} },
                };
                const result = structureData(spec);
                const xDs = result.datasets.find((ds) => ds.label === 'X');
                const yDs = result.datasets.find((ds) => ds.label === 'Y');
                // After horizontal swap: x=percentage, y=category
                expect(xDs.data.find((d) => d.y === 'A').x).toBeCloseTo(30);
                expect(yDs.data.find((d) => d.y === 'A').x).toBeCloseTo(70);
            });
        });
    });

    describe("stat='percent' with position='dodge'", () => {
        test('normalizes y values to percentage with dodge position', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X', val: 25 },
                    { cat: 'A', grp: 'Y', val: 75 },
                    { cat: 'B', grp: 'X', val: 40 },
                    { cat: 'B', grp: 'Y', val: 60 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'vertical',
                position: 'dodge',
                stat: 'percent',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const yDs = result.datasets.find((ds) => ds.label === 'Y');
            expect(xDs.data.find((d) => d.x === 'A').y).toBeCloseTo(25);
            expect(yDs.data.find((d) => d.x === 'A').y).toBeCloseTo(75);
        });

        test('stores _rawY when stat is percent and position is dodge', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X', val: 25 },
                    { cat: 'A', grp: 'Y', val: 75 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'vertical',
                position: 'dodge',
                stat: 'percent',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            expect(xDs.data.find((d) => d.x === 'A')._rawY).toBe(25);
        });

        test('normalizes count mode with stat percent and dodge', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'X' },
                    { cat: 'A', grp: 'Y' },
                ],
                mapping: { x: 'cat', fill: 'grp' },
                orientation: 'vertical',
                position: 'dodge',
                stat: 'percent',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const yDs = result.datasets.find((ds) => ds.label === 'Y');
            expect(xDs.data.find((d) => d.x === 'A').y).toBeCloseTo(
                (2 / 3) * 100
            );
            expect(yDs.data.find((d) => d.x === 'A').y).toBeCloseTo(
                (1 / 3) * 100
            );
        });

        test('does not normalize when stat is count (default)', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X', val: 25 },
                    { cat: 'A', grp: 'Y', val: 75 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'vertical',
                position: 'dodge',
                stat: 'count',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            expect(xDs.data.find((d) => d.x === 'A').y).toBe(25);
            expect(xDs.data.find((d) => d.x === 'A')._rawY).toBeUndefined();
        });

        test('works with horizontal orientation', () => {
            const spec = {
                data: [
                    { cat: 'A', grp: 'X', val: 30 },
                    { cat: 'A', grp: 'Y', val: 70 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'grp' },
                orientation: 'horizontal',
                position: 'dodge',
                stat: 'percent',
                scales: { x: {}, y: {} },
            };
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            expect(xDs.data.find((d) => d.y === 'A').x).toBeCloseTo(30);
        });
    });
});

describe('bars/structureData — scales.fill.colors named map', () => {
    const COLORS = {
        Completed: '#4e79a7',
        Discontinued: '#e15759',
        Ongoing: '#59a14f',
    };

    const data = [
        { site: 'A', disposition: 'Completed' },
        { site: 'A', disposition: 'Ongoing' },
        { site: 'B', disposition: 'Discontinued' },
    ];

    const baseSpec = {
        data,
        mapping: { x: 'site', fill: 'disposition' },
        orientation: 'vertical',
        scales: { x: {}, y: {} },
    };

    test('assigns backgroundColor from colors map by name', () => {
        const spec = {
            ...baseSpec,
            scales: { x: {}, y: {}, fill: { colors: COLORS } },
        };
        const result = structureData(spec);
        const byName = Object.fromEntries(
            result.datasets.map((ds) => [ds.label, ds.backgroundColor])
        );
        expect(byName['Completed']).toBe('#4e79a7');
        expect(byName['Discontinued']).toBe('#e15759');
        expect(byName['Ongoing']).toBe('#59a14f');
    });

    test('orders datasets according to keys of colors map', () => {
        const spec = {
            ...baseSpec,
            scales: { x: {}, y: {}, fill: { colors: COLORS } },
        };
        const result = structureData(spec);
        expect(result.datasets.map((ds) => ds.label)).toEqual([
            'Completed',
            'Discontinued',
            'Ongoing',
        ]);
    });

    test('acts as an allowlist: fill values not in colors map are excluded', () => {
        const dataWithExtra = [
            ...data,
            { site: 'C', disposition: 'Screen Failure' },
        ];
        const spec = {
            ...baseSpec,
            data: dataWithExtra,
            scales: { x: {}, y: {}, fill: { colors: COLORS } },
        };
        const result = structureData(spec);
        const labels = result.datasets.map((ds) => ds.label);
        expect(labels).not.toContain('Screen Failure');
    });

    test('colors takes precedence over separately provided palette + order', () => {
        const spec = {
            ...baseSpec,
            scales: {
                x: {},
                y: {},
                fill: {
                    colors: COLORS,
                    order: ['Ongoing', 'Completed', 'Discontinued'],
                    palette: ['#000000', '#111111', '#222222'],
                },
            },
        };
        const result = structureData(spec);
        const byName = Object.fromEntries(
            result.datasets.map((ds) => [ds.label, ds.backgroundColor])
        );
        // colors wins — original COLORS map values used, COLORS key order wins
        expect(byName['Completed']).toBe('#4e79a7');
        expect(byName['Discontinued']).toBe('#e15759');
        expect(byName['Ongoing']).toBe('#59a14f');
        expect(result.datasets.map((ds) => ds.label)).toEqual([
            'Completed',
            'Discontinued',
            'Ongoing',
        ]);
    });

    test('applies darkenHex border when colors map is used', () => {
        const spec = {
            ...baseSpec,
            scales: { x: {}, y: {}, fill: { colors: COLORS } },
        };
        const result = structureData(spec);
        result.datasets.forEach((ds) => {
            expect(ds.borderWidth).toBe(1);
            expect(ds.borderRadius).toBe(2);
            expect(typeof ds.borderColor).toBe('string');
        });
    });

    test('empty colors map ({}) does not set backgroundColor (no NaN from %0)', () => {
        const spec = {
            ...baseSpec,
            scales: { x: {}, y: {}, fill: { colors: {} } },
        };
        // All rows are excluded (empty allowlist), no datasets
        const result = structureData(spec);
        result.datasets.forEach((ds) => {
            expect(ds.backgroundColor).toBeUndefined();
        });
    });
});

describe('bars/structureData – nCategories', () => {
    const data = [
        { site: 'A', score: 5 },
        { site: 'B', score: 30 },
        { site: 'C', score: 10 },
        { site: 'D', score: 20 },
        { site: 'E', score: 1 },
    ];

    const baseSpec = {
        data,
        mapping: { x: 'site', y: 'score' },
        orientation: 'vertical',
        scales: { x: {}, y: {}, fill: {} },
    };

    describe("sort='total' (default)", () => {
        test('limits labels to top N by total', () => {
            const spec = {
                ...baseSpec,
                nCategories: 3,
                scales: { ...baseSpec.scales, x: { sort: 'total' } },
            };
            const result = structureData(spec);
            expect(result.labels).toHaveLength(3);
            expect(result.labels).toEqual(['B', 'D', 'C']);
        });

        test('filters dataset data to limited categories', () => {
            const spec = {
                ...baseSpec,
                nCategories: 3,
                scales: { ...baseSpec.scales, x: { sort: 'total' } },
            };
            const result = structureData(spec);
            const xValues = result.datasets[0].data.map((d) => d.x);
            expect(xValues).not.toContain('A');
            expect(xValues).not.toContain('E');
        });

        test('returns correct nExcluded', () => {
            const spec = {
                ...baseSpec,
                nCategories: 3,
                scales: { ...baseSpec.scales, x: { sort: 'total' } },
            };
            const result = structureData(spec);
            expect(result.nExcluded).toBe(2);
        });

        test('defaults to total sort when scales.x.sort is not set', () => {
            const spec = { ...baseSpec, nCategories: 2 };
            const result = structureData(spec);
            expect(result.labels).toEqual(['B', 'D']);
        });
    });

    describe("sort='alphanumeric'", () => {
        test('limits labels to first N in alphanumeric order', () => {
            const spec = {
                ...baseSpec,
                nCategories: 3,
                scales: { ...baseSpec.scales, x: { sort: 'alphanumeric' } },
            };
            const result = structureData(spec);
            expect(result.labels).toEqual(['A', 'B', 'C']);
        });

        test('returns correct nExcluded', () => {
            const spec = {
                ...baseSpec,
                nCategories: 2,
                scales: { ...baseSpec.scales, x: { sort: 'alphanumeric' } },
            };
            const result = structureData(spec);
            expect(result.nExcluded).toBe(3);
        });
    });

    describe('no-op when nCategories not set', () => {
        test('returns nExcluded of 0', () => {
            const result = structureData(baseSpec);
            expect(result.nExcluded).toBe(0);
        });

        test('returns all categories', () => {
            const result = structureData(baseSpec);
            expect(result.labels).toHaveLength(5);
        });
    });
});

describe('bars/structureData – dynamicCategoryAxis y-filter', () => {
    test('excludes categories where all y values are missing when dynamicCategoryAxis is true', () => {
        const spec = {
            data: [
                { site: 'A', score: 10 },
                { site: 'B', score: null },
                { site: 'C', score: 30 },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: true },
        };
        const { labels } = structureData(spec);
        expect(labels).not.toContain('B');
        expect(labels).toContain('A');
        expect(labels).toContain('C');
    });

    test('excludes categories where all y values are empty strings when dynamicCategoryAxis is true', () => {
        const spec = {
            data: [
                { site: 'A', score: '10' },
                { site: 'B', score: '' },
                { site: 'C', score: '30' },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: true },
        };
        const { labels } = structureData(spec);
        expect(labels).not.toContain('B');
        expect(labels).toContain('A');
        expect(labels).toContain('C');
    });

    test('keeps a category when it has at least one finite y value among mixed rows', () => {
        const spec = {
            data: [
                { site: 'A', score: null },
                { site: 'A', score: 5 },
                { site: 'B', score: null },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: true },
        };
        const { labels } = structureData(spec);
        expect(labels).toContain('A');
        expect(labels).not.toContain('B');
    });

    test('does NOT filter missing-y categories when dynamicCategoryAxis is false', () => {
        const spec = {
            data: [
                { site: 'A', score: 10 },
                { site: 'B', score: null },
                { site: 'C', score: 30 },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: false },
        };
        const { labels } = structureData(spec);
        expect(labels).toContain('B');
    });

    test('does NOT filter categories when dynamicCategoryAxis is true but no yKey is set (count mode)', () => {
        const spec = {
            data: [{ site: 'A' }, { site: 'B' }, { site: 'C' }],
            mapping: { x: 'site' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: true },
        };
        const { labels } = structureData(spec);
        expect(labels).toContain('A');
        expect(labels).toContain('B');
        expect(labels).toContain('C');
    });

    test('dataset points do not include missing-y rows when dynamicCategoryAxis is true', () => {
        const spec = {
            data: [
                { site: 'A', score: 10 },
                { site: 'B', score: null },
                { site: 'C', score: 30 },
            ],
            mapping: { x: 'site', y: 'score' },
            orientation: 'vertical',
            scales: { x: {}, y: {} },
            theme: { dynamicCategoryAxis: true },
        };
        const { datasets } = structureData(spec);
        const xs = datasets[0].data.map((d) => d.x);
        expect(xs).not.toContain('B');
    });
});

describe('bars/structureData – scales.x.sortDir', () => {
    const data = [
        { site: 'A', score: 10 },
        { site: 'B', score: 30 },
        { site: 'C', score: 20 },
    ];

    describe('alphanumeric sort', () => {
        test('default (no sortDir) gives ascending alphanumeric order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: {}, y: {} },
            };
            const { labels } = structureData(spec);
            expect(labels).toEqual(['A', 'B', 'C']);
        });

        test('sortDir asc gives ascending alphanumeric order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sortDir: 'asc' }, y: {} },
            };
            const { labels } = structureData(spec);
            expect(labels).toEqual(['A', 'B', 'C']);
        });

        test('sortDir desc reverses alphanumeric to descending order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sortDir: 'desc' }, y: {} },
            };
            const { labels } = structureData(spec);
            expect(labels).toEqual(['C', 'B', 'A']);
        });

        test('datasets are ordered to match the reversed category order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sortDir: 'desc' }, y: {} },
            };
            const { datasets } = structureData(spec);
            expect(datasets[0].data.map((d) => d.x)).toEqual(['C', 'B', 'A']);
        });
    });

    describe('total sort', () => {
        test('sort=total with default sortDir gives descending-total order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'total' }, y: {} },
            };
            const { labels } = structureData(spec);
            // B(30) > C(20) > A(10)
            expect(labels).toEqual(['B', 'C', 'A']);
        });

        test('sort=total + sortDir=desc gives descending-total order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'total', sortDir: 'desc' }, y: {} },
            };
            const { labels } = structureData(spec);
            expect(labels).toEqual(['B', 'C', 'A']);
        });

        test('sort=total + sortDir=asc gives ascending-total order', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'total', sortDir: 'asc' }, y: {} },
            };
            const { labels } = structureData(spec);
            // A(10) < C(20) < B(30)
            expect(labels).toEqual(['A', 'C', 'B']);
        });

        test('sort=total works in count mode (no yKey)', () => {
            const countData = [
                { site: 'A' },
                { site: 'B' },
                { site: 'B' },
                { site: 'C' },
                { site: 'C' },
                { site: 'C' },
            ];
            const spec = {
                data: countData,
                mapping: { x: 'site' },
                orientation: 'vertical',
                scales: { x: { sort: 'total' }, y: {} },
            };
            const { labels } = structureData(spec);
            // C(3) > B(2) > A(1)
            expect(labels).toEqual(['C', 'B', 'A']);
        });
    });

    describe('sort + nCategories', () => {
        const rankData = [
            { site: 'A', score: 10 },
            { site: 'B', score: 50 },
            { site: 'C', score: 30 },
            { site: 'D', score: 20 },
        ];

        test('sort=total + nCategories selects top N in descending-total order', () => {
            const spec = {
                data: rankData,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'total' }, y: {} },
                nCategories: 2,
            };
            const { labels } = structureData(spec);
            // Top 2: B(50), C(30)
            expect(labels).toEqual(['B', 'C']);
        });

        test('sort=total + sortDir=asc + nCategories displays top N in ascending-total order', () => {
            const spec = {
                data: rankData,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'total', sortDir: 'asc' }, y: {} },
                nCategories: 2,
            };
            const { labels } = structureData(spec);
            // Top 2 by total: B(50), C(30); displayed asc: C, B
            expect(labels).toEqual(['C', 'B']);
        });

        test('alphanumeric + sortDir=desc + nCategories takes first N from reversed list', () => {
            const spec = {
                data: rankData,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: { x: { sort: 'alphanumeric', sortDir: 'desc' }, y: {} },
                nCategories: 2,
            };
            const { labels } = structureData(spec);
            // Desc alphanumeric: D, C, B, A — first 2: D, C
            expect(labels).toEqual(['D', 'C']);
        });
    });

    describe('explicit order takes precedence over sortDir', () => {
        test('sortDir is ignored when scales.x.order is set', () => {
            const spec = {
                data,
                mapping: { x: 'site', y: 'score' },
                orientation: 'vertical',
                scales: {
                    x: { order: ['C', 'A', 'B'], sortDir: 'desc' },
                    y: {},
                },
            };
            const { labels } = structureData(spec);
            expect(labels).toEqual(['C', 'A', 'B']);
        });
    });

    describe("position='layer' (layered bars with tapered widths)", () => {
        const spec = {
            data: [
                { cat: 'A', grp: 'X', val: 25 },
                { cat: 'A', grp: 'Y', val: 75 },
                { cat: 'A', grp: 'Z', val: 50 },
                { cat: 'B', grp: 'X', val: 40 },
                { cat: 'B', grp: 'Y', val: 60 },
                { cat: 'B', grp: 'Z', val: 30 },
            ],
            mapping: { x: 'cat', y: 'val', fill: 'grp' },
            orientation: 'vertical',
            position: 'layer',
            scales: {
                x: {},
                y: {},
                fill: { palette: ['#aaa', '#bbb', '#ccc'] },
            },
        };

        test('first fill group (X) gets widest bar and is at highest index (drawn in back)', () => {
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const zDs = result.datasets.find((ds) => ds.label === 'Z');
            expect(xDs.barPercentage).toBeCloseTo(0.9);
            expect(zDs.barPercentage).toBeCloseTo(0.3);
            // X should be at the end (drawn first/behind by Chart.js)
            expect(result.datasets[result.datasets.length - 1].label).toBe('X');
            expect(result.datasets[0].label).toBe('Z');
        });

        test('assigns ascending barPercentage (narrowest in front, widest in back)', () => {
            const result = structureData(spec);
            const widths = result.datasets.map((ds) => ds.barPercentage);
            for (let i = 1; i < widths.length; i++) {
                expect(widths[i]).toBeGreaterThan(widths[i - 1]);
            }
        });

        test('sets categoryPercentage to 1.0 on all datasets', () => {
            const result = structureData(spec);
            result.datasets.forEach((ds) => {
                expect(ds.categoryPercentage).toBe(1.0);
            });
        });

        test('preserves y values (no normalization)', () => {
            const result = structureData(spec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const ptA = xDs.data.find((d) => d.x === 'A');
            expect(ptA.y).toBe(25);
        });

        test('ensures borderWidth is at least 1', () => {
            const result = structureData(spec);
            result.datasets.forEach((ds) => {
                expect(ds.borderWidth).toBeGreaterThanOrEqual(1);
            });
        });

        test('works with horizontal orientation', () => {
            const horizSpec = { ...spec, orientation: 'horizontal' };
            const result = structureData(horizSpec);
            const xDs = result.datasets.find((ds) => ds.label === 'X');
            const zDs = result.datasets.find((ds) => ds.label === 'Z');
            expect(xDs.barPercentage).toBeCloseTo(0.9);
            expect(zDs.barPercentage).toBeCloseTo(0.3);
        });

        test('single fill group gets barPercentage of 0.9', () => {
            const singleSpec = {
                data: [
                    { cat: 'A', val: 10 },
                    { cat: 'B', val: 20 },
                ],
                mapping: { x: 'cat', y: 'val' },
                orientation: 'vertical',
                position: 'layer',
                scales: { x: {}, y: {} },
            };
            const result = structureData(singleSpec);
            expect(result.datasets[0].barPercentage).toBeCloseTo(0.9);
        });
    });
});

describe('bars/structureData – theme.minBarLength (#564)', () => {
    const spec = {
        data: [
            { cat: 'A', val: 0 },
            { cat: 'B', val: 5 },
            { cat: 'A', val: 0, grp: 'Y' },
        ],
        mapping: { x: 'cat', y: 'val' },
        orientation: 'vertical',
        scales: { x: {}, y: {} },
    };

    test('applies the minimum bar length to every dataset', () => {
        const result = structureData({
            ...spec,
            mapping: { x: 'cat', y: 'val', fill: 'grp' },
            theme: { minBarLength: 2 },
        });
        expect(result.datasets.length).toBeGreaterThan(1);
        result.datasets.forEach((ds) => expect(ds.minBarLength).toBe(2));
    });

    test('passes a zero minimum through so zero-value bars can be suppressed', () => {
        const result = structureData({ ...spec, theme: { minBarLength: 0 } });
        expect(result.datasets[0].minBarLength).toBe(0);
    });

    test.each(['stack', 'fill'])(
        'omits explicit zero segments only when their stack category has nonzero data (%s)',
        (position) => {
            const result = structureData({
                data: [
                    { cat: 'A', group: 'SAE', val: 0 },
                    { cat: 'A', group: 'AE', val: 5 },
                    { cat: 'B', group: 'SAE', val: 0 },
                    { cat: 'B', group: 'AE', val: 0 },
                ],
                mapping: { x: 'cat', y: 'val', fill: 'group' },
                orientation: 'vertical',
                position,
                scales: { x: {}, y: {}, fill: {} },
                theme: { minBarLength: 2 },
            });
            const points = result.datasets.flatMap((dataset) => dataset.data);

            expect(points).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        x: 'A',
                        _datum: expect.objectContaining({ val: 5 }),
                    }),
                ])
            );
            expect(
                points.filter(
                    (point) => point.x === 'A' && point._datum.val === 0
                )
            ).toHaveLength(0);
            expect(
                points.filter(
                    (point) => point.x === 'B' && point._datum.val === 0
                )
            ).toHaveLength(2);
        }
    );
});
