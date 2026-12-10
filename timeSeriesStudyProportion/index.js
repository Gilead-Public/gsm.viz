const STUDY_ID = 'STUDY001';

const metric = {
    MetricID: 'ctq0001',
    GroupLevel: 'Study',
    Abbreviation: 'INELIG',
    Metric: 'Eligibility',
    Numerator: 'Number of ineligible participants',
    Denominator: 'All enrolled',
    Score: 'Score',
    Threshold: '',
};

// [snapshot, ineligible, enrolled]; April has no enrolled participants, so it
// has no usable rate.
const snapshots = [
    ['2025-01-01', 3, 120],
    ['2025-02-01', 0, 180],
    ['2025-03-01', 9, 260],
    ['2025-04-01', 0, 0],
    ['2025-05-01', 15, 410],
    ['2025-06-01', 19, 495],
    ['2025-07-01', 22, 580],
    ['2025-08-01', 25, 660],
    ['2025-09-01', 29, 742],
    ['2025-10-01', 32, 815],
    ['2025-11-01', 35, 903],
    ['2025-12-01', 37, 988],
];

const results = snapshots.map(([SnapshotDate, Numerator, Denominator]) => ({
    GroupLevel: 'Study',
    GroupID: STUDY_ID,
    MetricID: metric.MetricID,
    SnapshotDate,
    Numerator,
    Denominator,
    Metric: Denominator > 0 ? Numerator / Denominator : null,
    Score: null,
    Flag: null,
}));

const fontFamily = "system-ui, -apple-system, 'Segoe UI', sans-serif";

const themes = {
    light: {
        lineColor: '#0e6e64',
        lineWidth: 2,
        pointColor: '#0e6e64',
        textColor: '#55605b',
        gridColor: '#dde3e0',
        fontFamily,
        fontSize: 11,
        titleFontSize: 12,
        tooltip: {
            backgroundColor: '#ffffff',
            borderColor: '#c9d1cd',
            textColor: '#1f2623',
        },
        backgroundColor: 'transparent',
    },
    dark: {
        lineColor: '#5ec4b6',
        lineWidth: 2,
        pointColor: '#5ec4b6',
        textColor: '#b4beb9',
        gridColor: '#2c3330',
        fontFamily,
        fontSize: 11,
        titleFontSize: 12,
        tooltip: {
            backgroundColor: '#1b1f1d',
            borderColor: '#3a403d',
            textColor: '#f1f4f2',
        },
        backgroundColor: 'transparent',
    },
};

Object.entries(themes).forEach(([id, theme]) => {
    gsmViz.default.timeSeries(
        document.getElementById(id),
        results,
        {
            ...metric,
            y: 'Metric',
            selectedGroupIDs: [STUDY_ID],
            distributionDisplay: 'none',
            displayLegend: false,
            metricFormat: '.1%',
            theme,
        },
        null,
        null
    );
});
