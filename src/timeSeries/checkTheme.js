function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value))
        return false;

    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
}

const isText = (value) => typeof value === 'string' && value.trim() !== '';
const isSize = (value) => Number.isFinite(value) && value >= 0;
const isFontSize = (value) => Number.isFinite(value) && value > 0;

const TEXT = ['a non-empty string', isText];
const SIZE = ['a number of at least 0', isSize];
const FONT_SIZE = ['a number greater than 0', isFontSize];

const TOOLTIP_RULES = {
    backgroundColor: TEXT,
    borderColor: TEXT,
    textColor: TEXT,
};

const RULES = {
    lineColor: TEXT,
    lineWidth: SIZE,
    pointColor: TEXT,
    pointRadius: SIZE,
    textColor: TEXT,
    gridColor: TEXT,
    fontFamily: TEXT,
    fontSize: FONT_SIZE,
    titleFontSize: FONT_SIZE,
    tooltip: ['a plain object', isPlainObject, TOOLTIP_RULES],
    backgroundColor: TEXT,
};

function checkKeys(path, object, rules) {
    return Object.entries(object).reduce((checked, [key, value]) => {
        if (!Object.prototype.hasOwnProperty.call(rules, key))
            throw new Error(
                `timeSeries: ${path}.${key} is not a theme option. Use one of: ${Object.keys(
                    rules
                ).join(', ')}.`
            );

        if (value === null || value === undefined) return checked;

        const [description, isValid, nestedRules] = rules[key];
        if (!isValid(value))
            throw new Error(
                `timeSeries: ${path}.${key} must be ${description}.`
            );

        checked[key] = nestedRules
            ? checkKeys(`${path}.${key}`, value, nestedRules)
            : value;
        return checked;
    }, {});
}

export default function checkTheme(theme) {
    if (theme === null || theme === undefined) return {};

    if (!isPlainObject(theme))
        throw new Error('timeSeries: theme must be a plain object.');

    return checkKeys('theme', theme, RULES);
}
