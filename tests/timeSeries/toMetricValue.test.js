import toMetricValue from '../../src/timeSeries/toMetricValue.js';

describe('toMetricValue', () => {
    test.each([
        [0, 0],
        ['0', 0],
        [0.037, 0.037],
        ['0.037', 0.037],
        [-1.5, -1.5],
        ['-1.5', -1.5],
        [' 2 ', 2],
        ['1e-3', 0.001],
    ])('keeps the usable value %p as %p', (value, expected) => {
        expect(toMetricValue(value)).toBe(expected);
    });

    test.each([
        null,
        undefined,
        '',
        '   ',
        'NA',
        'abc',
        NaN,
        Infinity,
        -Infinity,
        'Infinity',
        true,
        {},
        [],
    ])('treats %p as missing', (value) => {
        expect(toMetricValue(value)).toBeNull();
    });
});
