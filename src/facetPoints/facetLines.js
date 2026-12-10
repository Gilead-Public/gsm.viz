import structureLines from '../points/structureLines.js';
import { normalizeFacetValue } from './splitData.js';

function isMissingGroup(value) {
    return (
        value === null ||
        value === undefined ||
        value === '' ||
        (typeof value === 'string' && value.trim().length === 0) ||
        (typeof value === 'number' && Number.isNaN(value))
    );
}

function isFacetAware(line, facetField) {
    return line.data.some(
        (row) =>
            row !== null &&
            row !== undefined &&
            Object.prototype.hasOwnProperty.call(row, facetField)
    );
}

/**
 * Validate identities on every facet-aware row before allowlist filtering.
 *
 * @param {Object[]} lines - Merged auxiliary line configurations.
 * @param {string} facetField - Source field used to split facets.
 */
export function validateFacetLines(lines, facetField) {
    lines.forEach((line, lineIndex) => {
        if (!isFacetAware(line, facetField)) return;

        line.data.forEach((row, rowIndex) => {
            const value = normalizeFacetValue(row?.[facetField]);
            if (
                value !== null &&
                typeof value !== 'string' &&
                (typeof value !== 'number' || !Number.isFinite(value))
            ) {
                throw new Error(
                    `spec.annotations.lines[${lineIndex}].data[${rowIndex}].${facetField} mapped by spec.facet.field must be a string, finite number, or missing`
                );
            }
        });
    });
}

function addGroup(order, seen, value) {
    const key = getGroupKey(value);
    if (!seen.has(key)) {
        seen.add(key);
        order.push(isMissingGroup(value) ? null : value);
    }
}

/**
 * Typed identity of an auxiliary line group, treating missing values as one.
 *
 * @param {*} value - Group value.
 * @returns {string} Comparable group key.
 */
export function getGroupKey(value) {
    return isMissingGroup(value)
        ? 'missing'
        : JSON.stringify([typeof value, value]);
}

/**
 * Validate and partition auxiliary lines once for a facet grid.
 *
 * @param {Object} spec - Merged facet points spec.
 * @param {Array} facetValues - Ordered rendered facet identities.
 * @param {boolean} [complete=false] - Whether facetValues lists every rendered
 *     facet, so unmatched rows can be rejected when facet.order is unset.
 * @returns {Object} Prepared common and facet-aware auxiliary lines.
 */
export default function prepareFacetLines(spec, facetValues, complete = false) {
    const { lines } = spec.annotations;
    const { field } = spec.facet;

    validateFacetLines(lines, field);
    structureLines(spec);

    const byFacet = new Map(facetValues.map((value) => [value, []]));
    const facetAwareByFacet = new Map(facetValues.map((value) => [value, []]));
    const common = [];

    lines.forEach((line, lineIndex) => {
        const facetAware = isFacetAware(line, field);
        const partitions = facetAware
            ? new Map(facetValues.map((value) => [value, []]))
            : undefined;
        const order = line.mapping.group ? [...(line.order || [])] : undefined;
        const seenGroups = order
            ? new Set((line.order || []).map((value) => getGroupKey(value)))
            : undefined;

        line.data.forEach((row, rowIndex) => {
            if (facetAware) {
                if (
                    complete &&
                    (row === null ||
                        typeof row !== 'object' ||
                        !Object.prototype.hasOwnProperty.call(row, field))
                ) {
                    throw new Error(
                        `spec.annotations.lines[${lineIndex}].data[${rowIndex}] omits ${field} in a facet-aware layer; set ${field} to null for the missing facet or move common rows to a separate layer`
                    );
                }
                const partition = partitions.get(
                    normalizeFacetValue(row?.[field])
                );
                if (!partition) {
                    if (complete && spec.facet.order === undefined) {
                        throw new Error(
                            `spec.annotations.lines[${lineIndex}].data[${rowIndex}].${field} (${JSON.stringify(
                                row?.[field]
                            )}) does not match any rendered facet`
                        );
                    }
                    return;
                }
                partition.push(row);
            }
            if (order) addGroup(order, seenGroups, row?.[line.mapping.group]);
        });

        const makeLine = (data) => ({
            ...line,
            ...(order ? { order } : {}),
            data,
        });

        if (facetAware) {
            facetValues.forEach((facetValue) => {
                const prepared = makeLine(partitions.get(facetValue));
                byFacet.get(facetValue).push(prepared);
                facetAwareByFacet.get(facetValue).push(prepared);
            });
        } else {
            const prepared = makeLine([...line.data]);
            common.push(prepared);
            facetValues.forEach((facetValue) =>
                byFacet.get(facetValue).push(prepared)
            );
        }
    });

    return { byFacet, facetAwareByFacet, common };
}
