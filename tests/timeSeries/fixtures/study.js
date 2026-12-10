export const STUDY_ID = 'STUDY001';

export const studyMetric = {
    MetricID: 'qtl9001',
    GroupLevel: 'Study',
    Abbreviation: 'INELIG',
    Numerator: 'Number of ineligible participants',
    Denominator: 'All enrolled',
    Metric: 'Eligibility',
    Score: 'Score',
    Threshold: '',
};

export function studyRow(SnapshotDate, Metric, extra = {}) {
    return {
        GroupLevel: 'Study',
        GroupID: STUDY_ID,
        MetricID: studyMetric.MetricID,
        SnapshotDate,
        Numerator: 37,
        Denominator: 988,
        Metric,
        Score: null,
        Flag: null,
        ...extra,
    };
}

export function studyConfig(overrides = {}) {
    return {
        ...studyMetric,
        y: 'Metric',
        selectedGroupIDs: [STUDY_ID],
        ...overrides,
    };
}

export function interval(SnapshotDate, lower, upper) {
    return [
        { SnapshotDate, Param: 'LowCI', Value: lower },
        { SnapshotDate, Param: 'UpCI', Value: upper },
    ];
}
