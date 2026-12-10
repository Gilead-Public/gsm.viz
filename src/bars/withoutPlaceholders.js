/**
 * Drop active elements that point at alignment placeholders, which stand in
 * for absent category/group rows and must not trigger callbacks.
 *
 * @param {Array} activeElements - Chart.js active element descriptors
 * @param {Object} chart - Chart.js chart instance
 * @returns {Array} active elements backed by real data points
 */
export default function withoutPlaceholders(activeElements, chart) {
    return activeElements.filter(
        ({ datasetIndex, index }) =>
            !chart.data.datasets[datasetIndex]?.data?.[index]?._placeholder
    );
}
