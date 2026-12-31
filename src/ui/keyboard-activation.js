/* eslint-env browser */

import art from '../../.tmp-out/art';

function handleBlur()
{
    if (spaceKeyTarget === this)
        spaceKeyTarget = undefined;
}

function handleKeydown(evt)
{
    var keyCode = evt.keyCode;
    if (keyCode === 13) // Enter
    {
        this.click();
        evt.preventDefault();
    }
    else if (keyCode === 32) // Space
    {
        spaceKeyTarget = this;
        evt.preventDefault();
    }
}

function handleKeyup(evt)
{
    if (evt.keyCode === 32) // Space
    {
        var clicking = spaceKeyTarget === this;
        spaceKeyTarget = undefined;
        if (clicking)
            this.click();
        evt.preventDefault();
    }
}

// Makes an element respond to the keyboard like a native button: enter clicks it when the key is
// pressed, space when the key is released, provided that the element has kept the focus since space
// was pressed.
export default function enableKeyboardActivation(element)
{
    art
    (
        element,
        art.on('blur', handleBlur),
        art.on('keydown', handleKeydown),
        art.on('keyup', handleKeyup)
    );
}

// The element that had the focus when space was last pressed, if it has kept the focus since.
var spaceKeyTarget;
