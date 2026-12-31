/* eslint-env browser */
/*
global
JScrewIt,
compMenu,
controls,
inputArea,
outputArea,
stats,
*/

import art                              from '../../.tmp-out/art';
import WORKER_SRC                       from '../../.tmp-out/worker';
import createButton                     from './button';
import createEngineSelectionBox         from './engine-selection-box';
import showModalBox                     from './modal-box';
import createRoll                       from './roll';
import { formatValue, formatValueType } from '~result-format';

var JS_MIME_TYPE = 'application/javascript';

function createWorker()
{
    worker = new Worker(workerURL);
    worker.onmessage = handleWorkerMessage;
}

function destroyWorkerURL()
{
    URL.revokeObjectURL(workerURL);
    workerURL = undefined;
}

// Hack for Internet Explorer.
// When a text area gets the focus by any means other than a mouse click, Internet Explorer moves
// the caret to the end of the text and scrolls it into view, whereas other browsers keep the
// selection that the text area had when it lost the focus.
// This restores the selection and the scrolling offsets of a text area when it gets the focus back,
// unless its text has changed in the meantime: in that case, the caret is expected at the end of
// the text in all browsers.
function enableSelectionRestoration(textArea)
{
    function handleBeforeDeactivate()
    {
        state =
        {
            scrollLeft:     textArea.scrollLeft,
            scrollTop:      textArea.scrollTop,
            selectionEnd:   textArea.selectionEnd,
            selectionStart: textArea.selectionStart,
            value:          textArea.value,
        };
    }

    function handleFocus()
    {
        if (state)
        {
            if (textArea.value === state.value)
            {
                textArea.setSelectionRange(state.selectionStart, state.selectionEnd);
                textArea.scrollLeft = state.scrollLeft;
                textArea.scrollTop = state.scrollTop;
            }
            state = undefined;
        }
    }

    function handleMousedown()
    {
        state = undefined;
    }

    var state;

    // The event beforedeactivate is only fired in Internet Explorer: unlike blur, it occurs while
    // the selection of the text area is still intact.
    if ('onbeforedeactivate' in textArea)
    {
        art
        (
            textArea,
            art.on('beforedeactivate', handleBeforeDeactivate),
            art.on('focus', handleFocus),
            art.on('mousedown', handleMousedown)
        );
    }
}

function encode()
{
    var output;
    var options = getOptions();
    try
    {
        output = JScrewIt.encode(inputArea.value, options);
    }
    catch (error)
    {
        resetOutput();
        updateError(String(error));
        return;
    }
    updateOutput(output);
}

function encodeAsync()
{
    var options = getOptions();
    var data = { input: inputArea.value, options: options };
    if (waitingForWorker)
    {
        worker.terminate();
        createWorker();
        data.url = jscrewitURL;
    }
    worker.postMessage(data);
    resetOutput();
    setWaitingForWorker(true);
    inputArea.onkeyup = null;
}

function getOptions()
{
    var options = { features: currentFeature.canonicalNames };
    return options;
}

function handleCompInput()
{
    var selectedIndex = compMenu.selectedIndex;
    var compatibility = compMenu.options[selectedIndex].value;
    // If the option "Custom…" is not selected, the feature object can be determined directly from
    // the selected option; otherwise, it must be retrieved from the engineSelectionBox.
    var feature = compatibility ? Feature[compatibility] : engineSelectionBox.feature;
    if (outOfSync || !Feature.areEqual(feature, currentFeature))
    {
        currentFeature = feature;
        this();
    }
    if (selectedIndex !== compMenu.previousIndex)
    {
        compMenu.previousIndex = selectedIndex;
        roll.rollTo(+!compatibility);
    }
}

function handleInputAreaBlur()
{
    inputAreaKeyPressed = false;
}

function handleInputAreaKeyDown()
{
    inputAreaKeyPressed = true;
}

function handleInputAreaKeyUp()
{
    if (inputAreaKeyPressed)
        encodeAsync();
}

function handleOutputAreaMouseDown(evt)
{
    if (ignoreRepeatedMainMouseButtonEvent(evt))
    {
        // Firefox scrolls the end of the selection into view at the start of the next frame.
        var scrollTop = outputArea.scrollTop;
        outputArea.selectionStart = 0;
        outputArea.selectionEnd = outputArea.value.length;
        requestAnimationFrame
        (
            function ()
            {
                outputArea.scrollTop = scrollTop;
            }
        );
    }
}

function handleReaderLoadEnd()
{
    loadFileButton.disabled = false;
    if (this.error)
        updateError('The file could not be loaded.');
    else
    {
        inputArea.value = this.result;
        inputArea.oninput();
    }
    inputArea.disabled = false;
}

function handleRun()
{
    var content;
    var value;
    try
    {
        value = (0, eval)(outputArea.value);
    }
    catch (error)
    {
        var message;
        try
        {
            message = String(error);
        }
        catch (stringError)
        {
            message = 'Error';
        }
        content = art('P', message);
    }
    if (value !== undefined)
    {
        var text = formatValue(value);
        var valueType = formatValueType(value);
        if (text)
        {
            var intro =
            valueType ? 'Evaluation result is ' + valueType + ':' : 'Evaluation result is';
            content =
            art
            (
                'DIV',
                art('P', intro),
                art
                (
                    'P',
                    { style: { overflowX: 'auto' } },
                    art
                    (
                        'DIV',
                        {
                            style:
                            { display: 'inline-block', textAlign: 'left', whiteSpace: 'pre' },
                        },
                        text
                    )
                )
            );
        }
        else
            content = art('DIV', art('P', 'Evaluation result is ' + valueType + '.'));
    }
    if (content != null)
        showModalBox(content);
}

function handleWorkerMessage(evt)
{
    var data = evt.data;
    var error = data.error;
    if (error)
        updateError(error);
    else
        updateOutput(data.output);
    setWaitingForWorker(false);
}

function ignoreRepeatedMainMouseButtonEvent(evt)
{
    var repeated = evt.detail >= 2 && evt.button === 0;
    if (repeated)
        evt.preventDefault();
    return repeated;
}

function init()
{
    document.querySelector('main>div').style.display = 'block';
    inputArea.value = inputArea.defaultValue;
    enableSelectionRestoration(inputArea);
    art
    (
        outputArea,
        enableSelectionRestoration,
        art.on('mousedown', handleOutputAreaMouseDown),
        art.on('mouseup', ignoreRepeatedMainMouseButtonEvent),
        art.on('input', updateStats)
    );
    art
    (
        stats.parentNode,
        art
        (
            createButton('Run this'),
            { style: { bottom: '0', fontSize: '10pt', position: 'absolute', right: '0' } },
            art.on('click', handleRun)
        )
    );
    (function ()
    {
        var COMPACT = Feature.COMPACT;
        if (Feature.AUTO.includes(COMPACT))
            currentFeature = COMPACT;
        else
            currentFeature = Feature.BROWSER;
        compMenu.value = currentFeature.name;
        compMenu.previousIndex = compMenu.selectedIndex;
    }
    )();
    var changeHandler;
    if (worker)
    {
        changeHandler = encodeAsync;
        inputArea.onblur = handleInputAreaBlur;
        inputArea.onkeydown = handleInputAreaKeyDown;
        encodeAsync();
    }
    else
    {
        var encodeButton = art(createButton('Encode'), art.on('click', encode));
        art(controls, encodeButton);
        changeHandler = noEncode;
        outputArea.value = '';
    }
    if (typeof File !== 'undefined')
    {
        var loadFileInput =
        art
        (
            'INPUT',
            { accept: '.js,.cjs,.mjs', style: { display: 'none' }, type: 'file' },
            art.on('change', loadFile)
        );
        var openLoadFileDialog = HTMLElement.prototype.click.bind(loadFileInput);
        loadFileButton = art(createButton('Load file…'), art.on('click', openLoadFileDialog));
        art(controls, loadFileButton, loadFileInput);
    }
    inputArea.oninput = changeHandler;
    var compHandler = handleCompInput.bind(changeHandler);
    art(compMenu, art.on('change', compHandler));
    engineSelectionBox = art(createEngineSelectionBox(), art.on('input', compHandler));
    roll = createRoll();
    (function ()
    {
        var FRAME_TITLE = 'Custom Compatibility Selection';
        var frame = document.createElement('DETAILS');
        if ('open' in frame)
        {
            art
            (
                frame,
                { open: true },
                art
                ('SUMMARY', { dir: 'rtl' }, art('SPAN', { style: { float: 'left' } }, FRAME_TITLE))
            );
            art.css('details.frame:not([open])>:first-child', { 'margin-bottom': 'initial' });
        }
        else
            frame = art('DIV', art('SPAN', FRAME_TITLE));
        art(roll.container, art(frame, { className: 'frame' }, engineSelectionBox));
    }
    )();
    art(controls.parentNode, roll);
    inputArea.selectionStart = 0x7fffffff;
    inputArea.focus();
}

function initLater()
{
    document.addEventListener('DOMContentLoaded', init);
}

function loadFile()
{
    var file = this.files[0];
    if (file)
    {
        // In Safari, choosing the same file again does not fire a change event unless the input
        // value is cleared first.
        this.value = '';
        inputArea.disabled = true;
        loadFileButton.disabled = true;
        var reader = new FileReader();
        reader.addEventListener('loadend', handleReaderLoadEnd);
        reader.readAsText(file);
    }
}

function noEncode()
{
    if (outputSet)
        updateStats(true);
}

function resetOutput()
{
    outputSet = false;
    outputArea.value = '';
    stats.textContent = '…';
}

function setWaitingForWorker(value)
{
    waitingForWorker = value;
    outputArea.disabled = value;
}

function updateError(error)
{
    showModalBox(art('P', error));
}

function updateOutput(output)
{
    outputArea.value = output;
    updateStats();
}

function updateStats(newOutOfSync)
{
    var length = outputArea.value.length;
    var html = length === 1 ? '1 char' : length + ' chars';
    outOfSync = !!newOutOfSync;
    if (newOutOfSync)
    {
        if (worker)
            inputArea.onkeyup = handleInputAreaKeyUp;
        html += ' – <i>out of sync</i>';
    }
    outputSet = true;
    stats.innerHTML = html;
}

var Feature = JScrewIt.Feature;

var currentFeature;
var engineSelectionBox;
var inputAreaKeyPressed;
var jscrewitURL;
var loadFileButton;
var outOfSync;
var outputSet;
var roll;
var waitingForWorker;
var worker;
var workerURL;

(function ()
{
    var request;
    try
    {
        request = new XMLHttpRequest();
        request.open('GET', 'lib/jscrewit.min.js', true);
    }
    catch (error)
    {
        request = undefined;
    }
    // In older versions of Safari, typeof Worker is "object".
    if (request && typeof Worker !== 'undefined')
    {
        workerURL = URL.createObjectURL(new Blob([WORKER_SRC], { type: JS_MIME_TYPE }));
        try
        {
            createWorker();
        }
        catch (error)
        {
            destroyWorkerURL();
        }
    }
    if (worker)
    {
        request.onerror =
        function ()
        {
            worker.terminate();
            worker = undefined;
            destroyWorkerURL();
        };
        request.onload =
        function ()
        {
            if (request.status < 400)
            {
                jscrewitURL = URL.createObjectURL(request.response);
                worker.postMessage({ url: jscrewitURL });
            }
            else
                this.onerror();
        };
        request.onloadend =
        function ()
        {
            if (document.readyState === 'loading')
                initLater();
            else
                init();
        };
        request.overrideMimeType(JS_MIME_TYPE);
        request.responseType = 'blob';
        request.send();
    }
    else
        initLater();
}
)();
