import { Feature }                                          from '#jscrewit';
import { describeSpan, getAvailabilitySpans, joinWithAnd }  from './internal/engine-data.mjs';

function formatFeatureName(featureName)
{
    const TARGET = 'api-doc/interfaces/FeatureAll.md';

    const result = `<a href="${TARGET}#${featureName}"><code>${featureName}</code></a>`;
    return result;
}

function describeFamilies(families, filterFeature, avail)
{
    function getVersionedName(family)
    {
        const spans =
        getAvailabilitySpans(family, filterFeature).filter(span => span.avail === avail);
        const spanDescriptions = spans.map(describeSpan);
        const versionedName = `${family} ${joinWithAnd(spanDescriptions)}`;
        return versionedName;
    }

    const description = families.map(getVersionedName).join(', ');
    return description;
}

function getImpliers(featureName, assignmentMap)
{
    const impliers = [];
    for (const otherFeatureName in assignmentMap)
    {
        if (featureName !== otherFeatureName && Feature[otherFeatureName].includes(featureName))
            impliers.push(otherFeatureName);
    }
    if (impliers.length)
        return impliers.sort();
}

function getVersioningFor(featureName, families)
{
    const filterFeature = engineFeatureObj => engineFeatureObj.includes(featureName);
    const [anyFamily] = families;
    const spans = getAvailabilitySpans(anyFamily, filterFeature);
    if (spans.some(({ avail }) => avail))
    {
        let versioning = '';
        if (spans.length > 1)
        {
            // A feature available in the first supported version is described by the versions that
            // lack it, any other feature by the versions that have it.
            const [{ avail }] = spans;
            versioning = describeFamilies(families, filterFeature, !avail);
            if (avail)
                versioning = `not in ${versioning}`;
        }
        return versioning;
    }
}

export default
() =>
{
    const FAMILY_LISTS =
    [
        ['Chrome', 'Edge', 'Opera'],
        ['Firefox'],
        ['Internet Explorer'],
        ['Safari'],
        ['Node.js'],
        ['Bun'],
    ];

    function getComponentEntries(assignmentMap)
    {
        const componentEntries = [];
        const featureNames = Object.keys(assignmentMap).sort();
        for (const featureName of featureNames)
        {
            let componentEntry = formatFeatureName(featureName);
            const assignments = assignmentMap[featureName];
            const { impliers, versioning } = assignments;
            if (versioning || impliers)
            {
                componentEntry += ' (';
                if (impliers)
                {
                    const formattedFeatureNames = impliers.map(formatFeatureName);
                    componentEntry += `implied by ${joinWithAnd(formattedFeatureNames)}`;
                    if (versioning)
                        componentEntry += '; ';
                }
                if (versioning)
                    componentEntry += versioning;
                componentEntry += ')';
            }
            componentEntries.push(componentEntry);
        }
        return componentEntries;
    }

    const featureRowContentList =
    FAMILY_LISTS
    .map
    (
        families =>
        {
            const assignmentMap = { __proto__: null };
            Feature.ELEMENTARY.forEach
            (
                ({ name: featureName }) =>
                {
                    const versioning = getVersioningFor(featureName, families);
                    if (versioning != null)
                    {
                        const assignments = { versioning };
                        assignmentMap[featureName] = assignments;
                    }
                },
            );
            for (const featureName in assignmentMap)
            {
                const impliers = getImpliers(featureName, assignmentMap);
                if (impliers)
                    assignmentMap[featureName].impliers = impliers;
            }
            const label = describeFamilies(families, () => true, true);
            const componentEntries = getComponentEntries(assignmentMap);
            const featureRow = { label, componentEntries };
            return featureRow;
        },
    );
    const context = { featureRowContentList };
    return context;
};
