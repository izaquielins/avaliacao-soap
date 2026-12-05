// @ts-nocheck
/* Construtores do esquema do questionário (S, M, N, D, T, I...).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */

// @ts-nocheck
/* Núcleo clínico do SOAPP, portado de referencia/avaliacao-soap-original.html.
   Funções puras (sem DOM). Correções em relação ao original marcadas com "SOAPP v1:". */
/* ====================================================================
   NÚCLEO: esquema do questionário, cálculos automáticos e gerador de PDF
   (sem dependências externas: funciona offline)
   ==================================================================== */

/* ---------- construtores do esquema ---------- */
const OL = (a) => a.map(([v, label]) => ({ v, label }));
const S = (id, opts, o) => Object.assign({ t: 'single', id, opts }, o);
const M = (id, opts, o) => Object.assign({ t: 'multi', id, opts }, o);
const T = (id, o) => Object.assign({ t: 'text', id }, o);
const N = (id, o) => Object.assign({ t: 'num', id }, o);
const D = (id, o) => Object.assign({ t: 'date', id }, o);
const NOTE = (key) => ({ t: 'note', key });
const SEP = (text) => ({ t: 'sep', text });
const I = (n, label, ...parts) => ({ n, label, parts });
const G = (title, opts, icon) => ({ title, opts, icon });
const TC_LISTS_GS = [];

export { OL, S, M, T, N, D, NOTE, SEP, I, G, TC_LISTS_GS };
