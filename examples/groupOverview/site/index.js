const dataFiles = [
    '../../data/results.csv',
    '../../data/metricMetadata.csv',
    '../../data/groupMetadata.csv',
];

const dataPromises = dataFiles.map((dataFile) =>
    fetch(dataFile).then((response) => response.text())
);

Promise.all(dataPromises)
    .then((texts) => texts.map((text) => d3.csvParse(text)))
    .then((datasets) => {
        const GroupLevel = 'Site';

        let metricPrefix;
        if (GroupLevel === 'Site') {
            metricPrefix = 'kri';
        } else if (GroupLevel === 'Country') {
            metricPrefix = 'cou';
        } else if (GroupLevel === 'Study') {
            metricPrefix = 'qtl';
        }

        const regex = new RegExp(`^${metricPrefix}`);

        const SnapshotDate = d3.max(datasets[0], (d) => d.SnapshotDate);
        datasets[0] = datasets[0].filter(
            (d) => d.SnapshotDate === SnapshotDate
        );
        const results = datasets[0].filter(
            (d) => regex.test(d.MetricID) || d.MetricID === 'srs0001'
        );
        const metricMetadata = datasets[1].filter((d) =>
            regex.test(d.MetricID)
        );
        const groupMetadata = datasets[2];

        // transpose [ metricMetadata ] to one row per:
        // - MetricID
        // - GroupLevel
        // - comma-separated value of Flag and RiskScoreWeights, which contain the same number of values
        // then merge onto [ results ] by MetricID, GroupLevel, and Flag
        // to get RiskScoreWeight onto each result row
        const metricMetadataTransposed = [];
        metricMetadata.forEach((d) => {
            const flags = d.Flag.split(',');
            const weights = d.RiskScoreWeight.split(',');
            flags.forEach((flag, i) => {
                metricMetadataTransposed.push({
                    ...d,
                    Flag: flag,
                    Weight: +weights[i],
                });
            });
        });

        // merge transposed metric metadata onto results by MetricID, GroupLevel, and Flag
        results.forEach((d) => {
            const metadata = metricMetadataTransposed.find(
                (m) =>
                    m.MetricID === d.MetricID &&
                    m.GroupLevel === GroupLevel &&
                    m.Flag === d.Flag
            );
            if (metadata) {
                d.Weight = metadata.Weight;
            } else {
                d.Weight = NaN;
            }
        });

        const groupLabelKey = {
            Site: 'InvestigatorLastName',
            Country: null,
            Study: 'nickname',
        };

        const SiteRiskScoreMetricID = 'srs0001';
        const ComparisonRiskScoreMetricID = 'srs0001-adjusted';

        // Demonstrates the optional comparison risk score column by deriving
        // a synthetic "adjusted" score from each site's baseline SRS result.
        // A real integration would instead supply its own comparison metric
        // (e.g. an alternate risk model) as additional result rows.
        const comparisonResults = results
            .filter((d) => d.MetricID === SiteRiskScoreMetricID)
            .map((d) => ({
                ...d,
                MetricID: ComparisonRiskScoreMetricID,
                Score: (parseFloat(d.Score) * 0.85).toFixed(2),
            }));

        const toggleAdjustedScore = document.querySelector(
            '#toggle-adjusted-score'
        );
        const container = document.getElementById('container');

        function getFilteredResults() {
            const groupSubset = getGroups(results);
            const rows = toggleAdjustedScore.checked
                ? results.concat(comparisonResults)
                : results;

            return rows.filter((d) => groupSubset.includes(d.GroupID));
        }

        // Whether the comparison column itself is displayed is decided once,
        // from the result rows an instance was created with (see
        // `updateTable`'s alignment behavior in docs/groupOverview.md).
        // Toggling the "Show adjusted risk score" control therefore
        // re-creates the table from scratch instead of calling
        // `updateTable`, so the comparison column is fully hidden (not just
        // its data) when unchecked.
        let instance;
        function render() {
            d3.select(container).selectAll('*').remove();
            instance = gsmViz.default.groupOverview(
                container,
                getFilteredResults(),
                {
                    GroupLevel,
                    groupLabelKey: groupLabelKey[GroupLevel],
                    groupTooltipKeys: groupTooltipKeys[GroupLevel],
                    SiteRiskScoreMetricID,
                    ComparisonRiskScoreMetricID,
                    ComparisonRiskScoreLabel: 'Adjusted Risk Score',
                    //groupClickCallback: function (datum) {
                    //},
                    //metricClickCallback: function (datum) {
                    //},
                },
                groupMetadata,
                metricMetadata
            );
        }

        render();

        addEventListener('riskSignalSelected');
        addEventListener('groupSelected');

        document.querySelector('#group-subset').onchange = function () {
            instance.updateTable(getFilteredResults());
        };

        toggleAdjustedScore.onchange = function () {
            render();
        };
    });
