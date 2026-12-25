import { isDeepStrictEqual }    from 'node:util';
import { Feature }              from '#jscrewit';
import { describeSpan, getAvailabilitySpans, joinWithAnd, joinWithOr }
from './internal/engine-data.mjs';

const INDENT = '    ';

function escape(str)
{
    const returnValue = str.replace(/[&()[\\\]]/g, '\\$&');
    return returnValue;
}

function escapeMultiline(str)
{
    const lines = escape(str).split('\n');
    return lines;
}

function formatDescriptionLines(descriptionLines)
{
    let formattedDescription;
    if (descriptionLines.length > 1)
    {
        const joinedLines =
        descriptionLines
        .map(descriptionLine => `${INDENT} * ${descriptionLine}\n`)
        .join(`${INDENT} *\n`);
        formattedDescription = `${INDENT}/**\n${joinedLines}${INDENT} */`;
    }
    else
        formattedDescription = `${INDENT}/** ${descriptionLines[0]} */`;
    return formattedDescription;
}

function getAliasesOf(featureObj)
{
    const aliases =
    Object
    .keys(Feature.ALL)
    .filter(name => Feature.ALL[name] === featureObj && name !== featureObj.name)
    .sort();
    return aliases;
}

export default
() =>
{
    const FAMILIES =
    [
        'Chrome',
        'Edge',
        'Firefox',
        'Internet Explorer',
        'Safari',
        'Opera',
        'Node.js',
        'Bun',
    ];

    const ENGINE_SUPPORT_POLICY_LINK =
    'https://github.com/fasttime/JScrewIt#engine-support-policy';

    function formatAvailability(availability, webWorkerReport, forcedStrictModeReport)
    {
        function appendNote(report, environmentDescription)
        {
            if (report)
            {
                result += ` This feature is not available ${environmentDescription}`;
                // The engines are left implicit if the restriction applies wherever the feature is
                // available.
                if (report !== true && !isDeepStrictEqual(report, availability))
                    result += ` in ${joinWithAnd(report)}`;
                result += '.';
            }
        }

        let result;
        const { length } = availability;
        if (length)
        {
            result = `Available in ${joinWithAnd(availability)}.`;
            appendNote(webWorkerReport, 'inside web workers');
            appendNote(forcedStrictModeReport, 'when strict mode is enforced');
        }
        else
            result = 'This feature is not available in any of the supported engines.';
        return result;
    }

    function getForcedStrictModeReport
    ({ attributes: { 'forced-strict-mode': restriction }, name: featureName })
    {
        const report = restriction !== undefined && reportByRestriction(featureName, restriction);
        return report;
    }

    function getWebWorkerReport({ attributes: { 'web-worker': restriction }, name: featureName })
    {
        const report =
        restriction !== undefined &&
        (
            restriction === 'web-worker-restriction' ||
            reportByRestriction(featureName, restriction)
        );
        return report;
    }

    function reportAsList(filterFeature)
    {
        const availability =
        FAMILIES.map
        (
            family =>
            {
                const spans = getAvailabilitySpans(family, filterFeature);
                const availSpans = spans.filter(({ avail }) => avail);
                if (availSpans.length)
                {
                    let availEntry = family;
                    if (spans.length > 1)
                    {
                        let description;
                        if (spans[0].avail && availSpans.length === 1)
                            description = `before ${spans[1].entries[0].from}`;
                        else
                        {
                            const spanDescriptions = availSpans.map(describeSpan);
                            description = joinWithAnd(spanDescriptions);
                        }
                        availEntry += ` ${description}`;
                    }
                    return availEntry;
                }
            },
        )
        .filter(availEntry => availEntry != null);
        return availability;
    }

    function reportByRestriction(featureName, attributeName)
    {
        const report =
        reportAsList
        (
            engineFeatureObj =>
            engineFeatureObj.includes(featureName) && attributeName in engineFeatureObj.attributes,
        );
        return report;
    }

    const compositeFeatureNames = [];
    const featureInfoList =
    Object.keys(Feature.ALL).sort().map
    (
        featureName =>
        {
            const descriptionLines = [];
            const featureObj = Feature.ALL[featureName];
            const { elementary, name: targetFeatureName } = featureObj;
            const featureDescription = Feature.descriptionFor(featureName);
            if (featureName === targetFeatureName)
            {
                descriptionLines.push(...escapeMultiline(featureDescription));
                if (elementary)
                {
                    const availability =
                    reportAsList(engineFeatureObj => engineFeatureObj.includes(featureName));
                    const webWorkerReport = getWebWorkerReport(featureObj);
                    const forcedStrictModeReport = getForcedStrictModeReport(featureObj);
                    const formattedAvailability =
                    formatAvailability(availability, webWorkerReport, forcedStrictModeReport);
                    descriptionLines.push('@remarks', formattedAvailability);
                }
                else
                {
                    if ('unstable' in featureObj.attributes)
                    {
                        let remarks =
                        'This feature may be replaced or removed in the near future when current ' +
                        'browser versions become obsolete.';
                        const aliases = getAliasesOf(featureObj);
                        if (aliases.length)
                        {
                            const quotedAliases = aliases.map(alias => `\`${alias}\``);
                            const formattedFeatureName = `\`${featureName}\``;
                            remarks +=
                            ` Use ${joinWithOr(quotedAliases)} instead of ${formattedFeatureName
                            } for long term support.`;
                        }
                        descriptionLines.push
                        (
                            '@remarks',
                            remarks,
                            '@see',
                            `[Engine Support Policy](${ENGINE_SUPPORT_POLICY_LINK})`,
                        );
                    }
                    compositeFeatureNames.push(featureName);
                }
            }
            else
            {
                const targetDescription = Feature.descriptionFor(targetFeatureName);
                if (featureDescription !== targetDescription)
                    descriptionLines.push(...escapeMultiline(featureDescription));
                descriptionLines.push(`An alias for \`${targetFeatureName}\`.`);
            }
            const formattedDescription = formatDescriptionLines(descriptionLines);
            const typeName = elementary ? 'ElementaryFeature' : 'PredefinedFeature';
            const featureInfo = { featureName, formattedDescription, typeName };
            return featureInfo;
        },
    );
    const elementaryFeatureNames = Feature.ELEMENTARY.map(({ name }) => name);
    const context = { compositeFeatureNames, elementaryFeatureNames, featureInfoList };
    return context;
};
