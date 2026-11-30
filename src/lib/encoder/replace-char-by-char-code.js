import { FROM_CHAR_CODE } from '../definitions';

var REPLACE_FROM_CHAR_CODE_OPTIONS = { optimize: true };

export default function replaceCharByCharCode(codePoint)
{
    var stringReplacement = this._replaceExpr('String');
    var fromCharCode = codePoint < 0x10000 ? this.findDefinition(FROM_CHAR_CODE) : 'fromCodePoint';
    var fromCharCodeReplacement = this.replaceString(fromCharCode, REPLACE_FROM_CHAR_CODE_OPTIONS);
    var arg;
    if (codePoint === 0)
        arg = '[]';
    else if (codePoint === 1)
        arg = 'true';
    else if (codePoint < 10)
        arg = '' + codePoint;
    else
        arg = '"' + codePoint + '"';
    var argReplacement = this._replaceExpr(arg);
    var replacement =
    stringReplacement + '[' + fromCharCodeReplacement + '](' + argReplacement + ')';
    return replacement;
}
