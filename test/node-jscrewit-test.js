'use strict';

const { readFileSync }      = require('node:fs');
const { createRequire }     = require('node:module');
const { dirname }           = require('node:path');
const { compileFunction }   = require('node:vm');
require('expectations');
require('./helpers/feature-emulation.helpers');
require('./helpers/jscrewit-feature.helpers');
require('./helpers/matcher.helpers');
require('./helpers/text.helpers');

const CJS_VAR_NAMES = ['exports', 'require', 'module', '__filename', '__dirname'];

const jscrewitPath = require.resolve('#jscrewit');

global.reloadJScrewIt =
function (stubs)
{
    const exports = { };
    const module = { exports };
    const values =
    {
        exports,
        require:    createRequire(jscrewitPath),
        module,
        __filename: jscrewitPath,
        __dirname:  dirname(jscrewitPath),
    };
    for (const name in stubs)
        values[name] = stubs[name];
    const content = readFileSync(jscrewitPath, 'utf8');
    const wrapper = compileFunction(content, CJS_VAR_NAMES, { filename: jscrewitPath });
    const args = CJS_VAR_NAMES.map(name => values[name]);
    wrapper.apply(exports, args);
    return module.exports;
};

const JScrewIt = require('#jscrewit');
module.exports = JScrewIt;
