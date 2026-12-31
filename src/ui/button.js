/* eslint-env browser */

// A large part of this code consists of hacks for Internet Explorer.

import art                                          from '../../.tmp-out/art';
import enableKeyboardActivation                     from './keyboard-activation';
import { hasTabindex, removeTabindex, setTabindex } from './tabindex';

export default function createButton(text)
{
    function deactivate()
    {
        button.className = 'button focusable';
        setCaptureListeners('off');
    }

    function handleClick(evt)
    {
        if (isDisabled())
            evt.stopImmediatePropagation();
        evt.preventDefault();
    }

    function handleDocumentMousemove(evt)
    {
        if (evt.target !== button && isActive()) // capture lost
            deactivate();
    }

    function handleDocumentMouseout(evt)
    {
        if (!evt.relatedTarget && isActive()) // capture lost
            deactivate();
    }

    function handleMousedown(evt)
    {
        if (!isDisabled())
        {
            // In Internet Explorer, pressing a mouse button on an unselectable element does not
            // move the focus.
            button.focus();
            if (evt.button === 0 && !isActive())
            {
                button.setCapture();
                button.className = 'active button focusable';
                setCaptureListeners('on');
            }
        }
    }

    function handleMouseup(evt)
    {
        if (evt.button === 0 && isActive())
        {
            document.releaseCapture();
            deactivate();
        }
    }

    function isActive()
    {
        var active = /\bactive\b/.test(button.className);
        return active;
    }

    function isDisabled()
    {
        var disabled = !hasTabindex(button);
        return disabled;
    }

    function setCaptureListeners(methodName)
    {
        var method = art[methodName];
        art
        (
            document,
            method('mousemove', handleDocumentMousemove),
            method('mouseout', handleDocumentMouseout)
        );
    }

    var button =
    art
    (
        'SPAN',
        {
            className: 'button focusable',
            get disabled()
            {
                var value = isDisabled();
                return value;
            },
            set disabled(value)
            {
                value = !!value;
                if (value !== isDisabled())
                {
                    if (value)
                    {
                        if (document.activeElement === button)
                            resetFocus();
                        art(button, removeTabindex);
                        if (isActive())
                        {
                            document.releaseCapture();
                            setCaptureListeners('off');
                        }
                    }
                    else
                        art(button, setTabindex);
                    // Make sure the class does change so a refresh is triggered in Internet
                    // Explorer.
                    button.className = '';
                    button.className = 'button focusable';
                }
            },
        },
        setTabindex,
        enableKeyboardActivation,
        art.on('click', handleClick),
        art.on('mouseup', handleMouseup),
        art('SPAN', text),
        art('SPAN')
    );
    // The event beforedeactivate only exists in Internet Explorer.
    if ('onbeforedeactivate' in button)
    {
        button.firstChild.setAttribute('unselectable', 'on');
        art(button, art.on('mousedown', handleMousedown));
    }
    return button;
}

// Removes the focus from the focused element and makes the tab key start over from the beginning of
// the document.
// Chrome and Firefox keep the blurred element as the starting point for the tab key, unless another
// element gets focused and blurred in its place.
// Furthermore, Firefox falls back to the location of the document selection as soon as the value of
// a text area changes, so the selection must be removed, too.
function resetFocus()
{
    var body = document.body;
    // The property scrollTopMax only exists in Firefox.
    // Other browsers do not need this, and Internet Explorer throws an error if the selection is
    // inside an element that has been hidden.
    if ('scrollTopMax' in body)
        getSelection().removeAllRanges();
    body.setAttribute('tabindex', -1);
    body.focus({ preventScroll: true });
    body.blur();
    removeTabindex(body);
}

art.css
(
    '.button',
    {
        background: '#e0e0e0',
        color:      '#212121',
        cursor:     'default',
        display:    'inline-block',
        position:   'relative',
    }
);
art.css('.button, .button>:last-child', { 'border-radius': '.1em' });
art.css('.button.active, .button[tabindex]:active', { background: '#29b3e5' });
art.css
(
    '.button.active>:first-child, .button[tabindex]:active>:first-child',
    { left: '.1em', top: '.1em' }
);
art.css
('.button.active>:last-child, .button[tabindex]:active>:last-child', { 'border-color': '#0088b6' });
art.css('.button:not([tabindex])', { background: '#e9e9e9', color: '#707070' });
art.css('.button:not([tabindex])>:last-child', { 'border-color': '#bababa' });
art.css
(
    '.button>:first-child',
    {
        display:                'inline-block',
        margin:                 '.15em .5em',
        position:               'relative',
        'user-select':          'none',
        '-moz-user-select':     'none',
        '-ms-user-select':      'none',
        '-webkit-user-select':  'none',
    }
);
art.css
(
    '.button>:last-child',
    {
        'border-color': '#707070',
        'border-style': 'solid',
        'border-width': '1px',
        display:        'inline-block',
        position:       'absolute',
        left:           '0',
        right:          '0',
        top:            '0',
        bottom:         '0',
    }
);
art.css('.button[tabindex]:hover:not(.active):not(:active)', { background: '#a3f4ff' });
art.css
('.button[tabindex]:hover:not(.active):not(:active)>:last-child', { 'border-color': '#189fdd' });
