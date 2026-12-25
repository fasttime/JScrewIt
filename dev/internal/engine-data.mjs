import { Feature } from '#jscrewit';

const AND_FORMATTER = new Intl.ListFormat('en');
const OR_FORMATTER  = new Intl.ListFormat('en', { type: 'disjunction' });

function compareVersions(version1, version2)
{
    const parts1 = version1.split('.');
    const parts2 = version2.split('.');
    const length = Math.max(parts1.length, parts2.length);
    for (let index = 0; index < length; index++)
    {
        const diff = (parts1[index] ?? 0) - (parts2[index] ?? 0);
        if (diff)
            return diff;
    }
    return 0;
}

/**
 * Describes a span of versions of an engine family, without the family name, e.g. "22.0–22.11",
 * "23.3+" or "11 on Windows 7 and on Windows 8".
 */
export function describeSpan({ entries })
{
    const [{ from, tag }] = entries;
    const { to } = entries.at(-1);
    let description = from;
    if (to == null)
        description += '+';
    else if (to !== from)
        description += `–${to}`;
    if (tag != null)
    {
        const tags = entries.map(({ tag }) => tag).filter(tag => tag != null);
        description += ` ${joinWithAnd(tags)}`;
    }
    return description;
}

/**
 * Partitions the versions of an engine family into spans.
 * A span is a maximal sequence of consecutive versions that are either all matched or all not
 * matched by a specified engine feature filter.
 * Spans are returned in ascending version order.
 */
export function getAvailabilitySpans(family, filterFeature)
{
    const entries =
    Feature.FAMILIES[family]
    .flatMap
    (
        ({ featureName, tag, versions }) =>
        {
            const featureObj = Feature[featureName];
            const avail = filterFeature(featureObj);
            const entries =
            versions.map
            (
                version =>
                {
                    const { from, to } =
                    typeof version === 'string' ? { from: version, to: version } : version;
                    const entry = { avail, from, tag, to };
                    return entry;
                },
            );
            return entries;
        },
    )
    .sort(({ from: from1 }, { from: from2 }) => compareVersions(from1, from2));
    const spans = [];
    let span;
    for (const entry of entries)
    {
        const { avail } = entry;
        if (avail !== span?.avail)
        {
            span = { avail, entries: [] };
            spans.push(span);
        }
        span.entries.push(entry);
    }
    return spans;
}

export function joinWithAnd(array)
{
    const returnValue = AND_FORMATTER.format(array);
    return returnValue;
}

export function joinWithOr(array)
{
    const returnValue = OR_FORMATTER.format(array);
    return returnValue;
}
