import structureGroupMetadata from '../util/structureGroupMetadata.js';
import { ascending } from 'd3';

/**
 * Derive group metrics. TODO: refactor array > map > array
 *
 * @param {Array} _groupMetadata_ - group metadata
 * @param {Array} _results_ - analysis results data with one object per group ID per metric ID
 * @param {Object} config - chart configuration and metadata
 *
 * @returns {Array} group metrics
 */
export default function deriveGroupMetrics(_groupMetadata_, _results_, config) {
    const groupMetadata = structureGroupMetadata(_groupMetadata_, config);

    const missingGroups = [
        ...new Set(
            _results_
                .map((result) => result.GroupID)
                .filter(
                    (GroupID) =>
                        ![...groupMetadata.keys()].find(
                            (group) => group === GroupID
                        )
                )
                .sort(ascending)
        ),
    ];

    missingGroups.forEach((group) => {
        // add missing groups to groupMetadata
        groupMetadata.set(group, { GroupID: group });
    });

    const groups = Array.from(groupMetadata).map(([key, value]) => ({
        GroupLevel: config.GroupLevel,
        GroupID: key,
        ...value,
    }));

    groups.forEach((group) => {
        group.GroupLabel = group.hasOwnProperty(config.groupLabelKey)
            ? `${group.GroupID} (${group[config.groupLabelKey]})`
            : group.GroupID;

        const groupResults = _results_.filter(
            (result) => result.GroupID === group.GroupID
        );
        const signalResults = groupResults.filter(
            (result) =>
                ![
                    config.SiteRiskScoreMetricID,
                    config.ComparisonRiskScoreMetricID,
                ].includes(result.MetricID)
        );

        // count red flags
        group.nRedFlags = signalResults.filter(
            (result) => Math.abs(parseInt(result.Flag)) === 2
        ).length;

        // count amber flags
        group.nAmberFlags = signalResults.filter(
            (result) => Math.abs(parseInt(result.Flag)) === 1
        ).length;

        // count green flags
        group.nGreenFlags = signalResults.filter(
            (result) => Math.abs(parseInt(result.Flag)) === 0
        ).length;

        // pull out siteRiskScore from results - only for Site-level groups
        // Note: If no risk score result is found, we don't set siteRiskScore
        // The column will be disabled in defineGroupColumns.js
        if (config.GroupLevel === 'Site') {
            const riskScoreResult = groupResults.find(
                (result) => result.MetricID === config.SiteRiskScoreMetricID
            );

            if (riskScoreResult) {
                group.siteRiskScore = parseFloat(riskScoreResult.Score);
            }
            const comparisonRiskScoreResult = groupResults.find(
                (result) =>
                    result.MetricID === config.ComparisonRiskScoreMetricID
            );
            if (comparisonRiskScoreResult) {
                const comparisonScore = parseFloat(
                    comparisonRiskScoreResult.Score
                );
                // Leave comparisonRiskScore unset (rather than NaN) when the
                // score can't be parsed (e.g. an "NA" marker), so the cell
                // renders blank instead of the literal text "NaN".
                if (Number.isFinite(comparisonScore)) {
                    group.comparisonRiskScore = comparisonScore;
                }
            }
        }
    });

    return groups;
}
