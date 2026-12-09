import configure from '../../src/timeSeries/configure.js';
import mutate from '../../src/timeSeries/structureData/mutate.js';
import { interval, studyConfig, studyRow } from './fixtures/study.js';

function mutateRows(rows, intervals = null, overrides = {}) {
    const config = configure(studyConfig(overrides), rows, null, intervals);

    return mutate(rows, config, null, intervals, null).results;
}

describe('confidence-interval bounds on Study rows', () => {
    test.each([
        ['', null],
        ['   ', null],
        ['NA', null],
        [Infinity, null],
        [null, null],
        [0, 0],
        ['0', 0],
        ['0.02', 0.02],
    ])('a row bound of %p becomes %p', (value, expected) => {
        const [row] = mutateRows([
            studyRow('2024-01-01', 0.037, { lowerCI: value, upperCI: value }),
        ]);

        expect(row.lowerCI).toBe(expected);
        expect(row.upperCI).toBe(expected);
    });

    test('interval data still replaces the bounds on the row', () => {
        const [row] = mutateRows(
            [studyRow('2024-01-01', 0.037, { lowerCI: 0.5, upperCI: 0.6 })],
            [{ SnapshotDate: '2024-01-01', Param: 'LowCI', Value: '0.02' }]
        );

        expect(row.lowerCI).toBe(0.02);
        expect(row.upperCI).toBeNull();
    });

    test('interval bounds are normalised too', () => {
        const [row] = mutateRows(
            [studyRow('2024-01-01', 0.037)],
            interval('2024-01-01', '', 0)
        );

        expect(row.lowerCI).toBeNull();
        expect(row.upperCI).toBe(0);
    });

    test('rows without bounds gain no bound keys', () => {
        const [row] = mutateRows([studyRow('2024-01-01', 0.037)]);

        expect('lowerCI' in row).toBe(false);
        expect('upperCI' in row).toBe(false);
    });

    test('rows below Study level keep their bounds as given', () => {
        const [row] = mutateRows(
            [
                studyRow('2024-01-01', 0.037, {
                    GroupLevel: 'Site',
                    lowerCI: '',
                }),
            ],
            null,
            { GroupLevel: 'Site' }
        );

        expect(row.lowerCI).toBe('');
    });
});
