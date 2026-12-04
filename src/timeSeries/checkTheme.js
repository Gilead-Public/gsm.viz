function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        return false;

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

const isColor = (value) => typeof value === 'string' && value.trim() !== '';
const isSize = (value) => Number.isFinite(value) && value >= 0;

const COLOR = ['a non-empty string', isColor];
const SIZE = ['a number of at least 0', isSize];

const RULES = {
    lineColor: COLOR,
    lineWidth: SIZE,
    pointColor: COLOR,
    pointRadius: SIZE,
};

export default function checkTheme(theme) {
    if (theme === null || theme === undefined) return {};

    if (!isPlainObject(theme))
        throw new Error('timeSeries: theme must be a plain object.');

    return Object.entries(theme).reduce((checked, [key, value]) => {
        if (!Object.prototype.hasOwnProperty.call(RULES, key))
            throw new Error(
                `timeSeries: theme.${key} is not a theme option. Use one of: ${Object.keys(
                    RULES
                ).join(', ')}.`
            );

        if (value === null || value === undefined) return checked;

        const [description, isValid] = RULES[key];
        if (!isValid(value))
            throw new Error(`timeSeries: theme.${key} must be ${description}.`);

        checked[key] = value;
        return checked;
    }, {});
}
