/**
 * Hide zero-length stacked segments only while their category has visible data.
 * The raw observations remain intact for legend filtering and later updates.
 */
export default function suppressZeroSegments() {
    let suppressed = [];
    let nonzeroCategories;
    let categoryKey;
    let valueKey;

    return {
        id: 'suppressZeroSegments',
        beforeUpdate() {
            suppressed.forEach(({ parsed, valueKey, element }) => {
                parsed[valueKey] = 0;
                element.skip = false;
            });
            suppressed = [];
        },
        beforeDatasetsUpdate(chart) {
            const spec = chart.data._spec_;
            nonzeroCategories = null;
            if (
                !(spec.theme?.minBarLength > 0) ||
                !['stack', 'fill'].includes(spec.position)
            ) {
                return;
            }

            const horizontal = spec.orientation === 'horizontal';
            categoryKey = horizontal ? 'y' : 'x';
            valueKey = horizontal ? 'x' : 'y';
            const visible = chart.data.datasets.filter((_, index) =>
                chart.isDatasetVisible(index)
            );
            nonzeroCategories = new Set();
            visible.forEach((dataset) => {
                dataset.data.forEach((point) => {
                    if (
                        point &&
                        !point._placeholder &&
                        (point._rawY ?? point[valueKey]) !== 0
                    ) {
                        nonzeroCategories.add(point[categoryKey]);
                    }
                });
            });
        },
        afterDatasetUpdate(chart, { index: datasetIndex, meta }) {
            if (!nonzeroCategories || !chart.isDatasetVisible(datasetIndex)) {
                return;
            }
            chart.data.datasets[datasetIndex].data.forEach((point, index) => {
                if (
                    !point ||
                    point._placeholder ||
                    (point._rawY ?? point[valueKey]) !== 0 ||
                    !nonzeroCategories.has(point[categoryKey])
                ) {
                    return;
                }
                const parsed = meta.controller.getParsed(index);
                const element = meta.data[index];
                if (parsed && element) {
                    // Chart.js skips drawing null values; skip also excludes hits and labels.
                    parsed[valueKey] = null;
                    element.skip = true;
                    suppressed.push({ parsed, valueKey, element });
                }
            });
        },
    };
}
