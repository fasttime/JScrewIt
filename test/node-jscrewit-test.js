'use strict';

require('expectations');
require('./helpers/feature-emulation.helpers');
require('./helpers/jscrewit-feature.helpers');
require('./helpers/matcher.helpers');
require('./helpers/text.helpers');
const postrequire = require('postrequire');

global.reloadJScrewIt =
function (stubs)
{
    const newJScrewIt = postrequire('#jscrewit', stubs);
    return newJScrewIt;
};

const JScrewIt = require('#jscrewit');
module.exports = JScrewIt;
