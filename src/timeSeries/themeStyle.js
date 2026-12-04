export function defined(values) {
    return Object.fromEntries(
        Object.entries(values).filter(([, value]) => value !== undefined)
    );
}

// Merges into a base font so a family-only theme keeps the base size, weight
// and line height; returns undefined when there is nothing to set.
export function themeFont(theme, size, base = {}) {
    const font = { ...base, ...defined({ family: theme.fontFamily, size }) };

    return Object.keys(font).length > 0 ? font : undefined;
}
