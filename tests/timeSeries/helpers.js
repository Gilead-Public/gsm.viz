import '../../src/main.js';
import timeSeries from '../../src/timeSeries.js';

global.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
};

export function findDataset(chart, predicate) {
    return chart.data.datasets.find((dataset) => dataset && predicate(dataset));
}

export function selectedLine(chart) {
    return findDataset(chart, (dataset) => dataset.purpose === 'highlight');
}

export function tooltipLabel(chart, dataset, dataIndex) {
    return chart.options.plugins.tooltip.callbacks.label({
        dataset,
        dataIndex,
        raw: dataset.data[dataIndex],
    });
}

export function container() {
    const element = document.createElement('div');
    document.body.appendChild(element);
    return element;
}

export function backgroundColor(chart) {
    const plugin = chart.config.plugins.find(
        ({ id }) => id === 'customCanvasBackgroundColor'
    );
    const ctx = { save() {}, restore() {}, fillRect() {} };
    plugin.beforeDraw(
        { ctx, width: 1, height: 1 },
        {},
        chart.options.plugins.customCanvasBackgroundColor ?? {}
    );
    return ctx.fillStyle;
}

const rendered = [];

afterAll(() => {
    rendered.splice(0).forEach((chart) => chart.destroy());
    document.body.innerHTML = '';
});

export function render(...args) {
    const chart = timeSeries(container(), ...args);
    rendered.push(chart);
    return chart;
}

export function lineOptions(chart, dataset) {
    return chart.getDatasetMeta(chart.data.datasets.indexOf(dataset)).dataset
        .options;
}

export function pointOptions(chart, dataset, dataIndex) {
    return chart.getDatasetMeta(chart.data.datasets.indexOf(dataset)).data[
        dataIndex
    ].options;
}

export function legendItem(chart, text) {
    return chart.legend.legendItems.find((item) => item.text === text);
}
