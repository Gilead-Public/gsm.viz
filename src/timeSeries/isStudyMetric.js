export default function isStudyMetric(config) {
    return config.GroupLevel === 'Study' && config.y === 'Metric';
}
