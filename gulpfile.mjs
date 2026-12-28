import { glob, readFile, rm, writeFile }     from 'node:fs/promises';
import { join }                              from 'node:path';
import { fileURLToPath }                     from 'node:url';
import { styleText }                         from 'node:util';
import { dest, parallel, series, src, task } from 'gulp';
import syncReadable                          from 'sync-readable';

async function bundle(inputOptions, outputFile, banner)
{
    const [{ parse }, { rollup }] = await Promise.all([import('acorn'), import('rollup')]);

    const bundle = await rollup(inputOptions);
    const outputOptions = { banner, file: outputFile, format: 'iife' };
    const { output: [{ code }] } = await bundle.write(outputOptions);
    try
    {
        parse(code, { ecmaVersion: 5 });
    }
    catch (error)
    {
        console.error
        (styleText('red', 'The file \'%s\' is not a valid ECMAScript 5 script.'), outputFile);
        error.showStack = false;
        throw error;
    }
}

async function bundleUI()
{
    const { nodeResolve } = await import('@rollup/plugin-node-resolve');

    const inputOptions = { input: 'src/ui/ui-main.js', plugins: [nodeResolve()] };
    await bundle(inputOptions, '.tmp-out/ui.js');
}

bundleUI.displayName = 'bundle-ui';

async function createFileFromTemplate(createContextModuleId, templateSrcPath, outputPath)
{
    const { default: Handlebars } = await import('handlebars');

    const promises = [import(createContextModuleId), readFileAsString(templateSrcPath)];
    const [{ default: createContext }, input] = await Promise.all(promises);
    const template = Handlebars.compile(input, { noEscape: true });
    const context = createContext();
    const output = template(context);
    await writeFile(outputPath, output);
}

async function makeArt()
{
    const { default: { promise } } = await import('art-js');

    await promise('.tmp-out', { art: { css: true, off: true, on: true }, esModule: true });
}

makeArt.displayName = 'make-art';

const makeWorker =
syncReadable
(
    async () =>
    {
        const [{ default: tap }, { default: uglify }] =
        await Promise.all([import('gulp-tap'), import('gulp-uglify')]);

        const stream =
        src('src/ui/worker.js')
        .pipe(uglify())
        .pipe
        (
            tap
            (
                chunk =>
                {
                    const str = `export default ${JSON.stringify(String(chunk.contents))};\n`;
                    chunk.contents = Buffer.from(str);
                },
            ),
        )
        .pipe(dest('.tmp-out'));
        return stream;
    },
);
makeWorker.displayName = 'make-worker';

function readFileAsString(inputPath)
{
    const promise = readFile(inputPath, 'utf8');
    return promise;
}

task
(
    'clean',
    async () =>
    {
        const patterns =
        [
            '.github/workflows/~*.yml',
            '.tmp-out',
            'Features.md',
            'api-doc',
            'coverage',
            'lib/**/*.js',
            'lib/feature-all.d.ts',
            'test/spec-runner.html',
            'ui/**/*.js',
        ];
        const paths = await Array.fromAsync(glob(patterns));
        const options = { force: true, recursive: true };
        const rmPromises = paths.map(path => rm(path, options));
        await Promise.all(rmPromises);
    },
);

task
(
    'lint',
    syncReadable
    (
        async () =>
        {
            const { default: gulpESLintNew } = await import('gulp-eslint-new');

            const stream =
            src
            (
                [
                    '*.{js,json,mjs}',
                    '{dev,src,test,tools}/**/*.{feature,js,mjs,ts}',
                    'lib/**/*.ts',
                    '!lib/feature-all.d.ts',
                ],
            )
            .pipe(gulpESLintNew({ warnIgnored: true }))
            .pipe(gulpESLintNew.format('compact'))
            .pipe(gulpESLintNew.failAfterError());
            return stream;
        },
    ),
);

task
(
    'bundle:lib',
    async () =>
    {
        const [{ nodeResolve }, { default: cleanup }, { default: { homepage, version } }] =
        await Promise.all
        (
            [
                import('@rollup/plugin-node-resolve'),
                import('rollup-plugin-cleanup'),
                import('./package.json', { with: { type: 'json' } }),
            ],
        );

        // Preserves all comments but `/*!` blocks, `global`, `eslint-disable` and `eslint-enable`
        // directives, and JSDoc blocks declaring dynamically imported types.
        const commentFilter =
        /^(?!\*!|\*\s*global\b|[*/]\s*eslint-(?:dis|en)able|\*\*[\s*]*@typedef\s*\{\s*import\()/;
        const inputOptions =
        {
            input: 'src/lib/jscrewit/jscrewit-main.js',
            plugins:
            [
                cleanup({ comments: [commentFilter], maxEmptyLines: -1 }),
                nodeResolve({ dedupe: ['tslib'] }),
            ],
        };
        const banner = `// JScrewIt ${version} – ${homepage}\n`;
        await bundle(inputOptions, 'lib/jscrewit.js', banner);
    },
);

task('bundle:ui', series(parallel(makeArt, makeWorker), bundleUI));

task
(
    'test',
    async () =>
    {
        const [{ default: c8js }] =
        await Promise.all([import('c8js'), import('./test/patch-cov-source.js')]);

        const mochaURL = import.meta.resolve('mocha/bin/mocha');
        const mochaPath = fileURLToPath(mochaURL);
        await c8js
        (
            mochaPath,
            ['--check-leaks', '--ui=ebdd', 'test/**/*.spec.js'],
            {
                reporter:       ['html', 'text-summary'],
                useC8Config:    false,
                watermarks:
                {
                    branches:   [90, 100],
                    functions:  [90, 100],
                    lines:      [90, 100],
                    statements: [90, 100],
                },
            },
        );
    },
);

task
(
    'minify:lib',
    syncReadable
    (
        async () =>
        {
            const [{ default: rename }, { default: uglify }] =
            await Promise.all([import('gulp-rename'), import('gulp-uglify')]);

            const uglifyOpts =
            {
                compress:   { global_defs: { NO_DEBUG: true }, hoist_funs: true, passes: 4 },
                mangle:     { properties: { regex: /^_/ } },
                output:     { comments: (node, comment) => comment.pos === 0 },
            };
            const stream =
            src('lib/jscrewit.js')
            .pipe(uglify(uglifyOpts))
            .pipe(rename({ extname: '.min.js' }))
            .pipe(dest('lib'));
            return stream;
        },
    ),
);

task
(
    'minify:ui',
    syncReadable
    (
        async () =>
        {
            const { default: uglify } = await import('gulp-uglify');

            const stream =
            src('.tmp-out/ui.js')
            .pipe(uglify({ compress: { hoist_funs: true, passes: 3 } }))
            .pipe(dest('ui'));
            return stream;
        },
    ),
);

task
(
    'make-feature-types',
    () =>
    createFileFromTemplate
    ('./dev/make-feature-types.mjs', 'src/lib/feature-all.d.ts.hbs', 'lib/feature-all.d.ts'),
);

task
(
    'make-api-doc',
    async () =>
    {
        const { Application, TSConfigReader } = await import('typedoc');

        const options =
        {
            disableSources:     true,
            entryPoints:        ['lib/jscrewit.d.ts'],
            githubPages:        false,
            hideBreadcrumbs:    true,
            name:               'JScrewIt',
            out:                'api-doc',
            plugin:             ['typedoc-plugin-markdown'],
            readme:             'none',
            tsconfig:           'tsconfig.json',
        };
        const tsConfigReader = new TSConfigReader();
        const app = await Application.bootstrapWithPlugins(options, [tsConfigReader]);
        const project = await app.convert();
        app.validate(project);
        await app.generateOutputs(project);
        const { logger } = app;
        if (logger.hasErrors() || logger.hasWarnings())
            throw Error('Problems occurred while generating the documentation');
    },
);

task
(
    'make-feature-doc',
    () =>
    createFileFromTemplate('./dev/make-feature-doc.mjs', 'src/Features.md.hbs', 'Features.md'),
);

task
(
    'make-spec-runner',
    async () =>
    {
        const { default: Handlebars } = await import('handlebars');

        async function getSpecs()
        {
            const specs = await Array.fromAsync(glob('**/*.spec.js', { cwd: 'test/lib' }));
            return specs;
        }

        async function getTemplate()
        {
            const input = await readFileAsString('src/test/spec-runner.html.hbs');
            const template = Handlebars.compile(input);
            return template;
        }

        const promises = [getTemplate(), getSpecs()];
        const [template, specs] = await Promise.all(promises);
        const output = template({ specs });
        await writeFile('test/spec-runner.html', output);
    },
);

task
(
    'make-workflows',
    async () =>
    {
        const { default: Handlebars } = await import('handlebars');

        async function getTemplate()
        {
            const input = await readFileAsString('src/package.yml.hbs');
            const template = Handlebars.compile(input, { noEscape: true });
            return template;
        }

        async function writeWorkflow(pkgName)
        {
            const output = template({ package: pkgName });
            const path = join('.github/workflows', `${pkgName}.yml`);
            await writeFile(path, output);
        }

        const promises =
        [getTemplate(), Array.fromAsync(glob('*', { cwd: 'packages', onlyDirectories: true }))];
        const [template, pkgNames] = await Promise.all(promises);
        const writeWorkflowPromises = pkgNames.map(writeWorkflow);
        await Promise.all(writeWorkflowPromises);
    },
);

task
(
    'default',
    series
    (
        'clean',
        'lint',
        parallel('bundle:lib', 'bundle:ui'),
        'test',
        parallel
        (
            'minify:lib',
            'minify:ui',
            series('make-feature-types', 'make-api-doc'),
            'make-feature-doc',
            'make-spec-runner',
            'make-workflows',
        ),
    ),
);

// The docs task is not executed by the default task because the files it generates are not included
// in the repository or in a distribution package.
task
(
    'docs',
    syncReadable
    (
        async () =>
        {
            const { default: jsdoc } = await import('gulp-jsdoc3');

            await rm('jsdoc', { force: true, recursive: true });
            const stream =
            src('lib/jscrewit.js', { read: false })
            .pipe
            (
                jsdoc
                (
                    {
                        opts:       { destination: 'jsdoc' },
                        plugins:    ['plugins/markdown'],
                        tags:       { allowUnknownTags: false },
                    },
                ),
            );
            return stream;
        },
    ),
);
