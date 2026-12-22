  return { LANG: LANG, esc: esc, tokenize: tokenize, hl: hl, stripComments: stripComments, cleanTyped: cleanTyped, xl: XL, git: GIT, cf: CF, tsql: TSQL, sh: SH, pc: PC, rs: RS, win: WIN, ps: WIN && WIN.ps, isWin: isWin, cw: CW, el: EL, isSh: isSh,
    norm: norm, replaceVar: replaceVar, sqlReady: sqlReady, run: run, session: session, trace: trace, friendly: friendly, checkCode: checkCode, overLimit: overLimit, jsFmt: jsFmt, TRACE_CAP: TRACE_CAP };
})();
if (typeof module !== 'undefined') module.exports = CORE;

