// @ts-nocheck
/* Normaliza grupos de opções e capitaliza os títulos dos itens (roda ao carregar).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { SECTIONS } from './esquema-secoes';

/* ---- normaliza grupos de opções e capitaliza os títulos dos itens ---- */
(function () {
  const STOP = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'as', 'os', 'ao', 'aos', 'à', 'com', 'para', 'por', 'na', 'no', 'nas', 'nos', 'ou', 'sem', 'que', 'sobre', 'entre', 'pela', 'pelo']);
  function titleCase(s) {
    const out = s.split(/(\([^)]*\))/).map((seg, i) => (i % 2 === 1 ? seg : seg.split(' ').map((w) => {
      if (!w) return w;
      if (/[0-9<>%²]/.test(w) || /[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(w.slice(1))) return w;
      return w.split('/').map((p) => (!p || STOP.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join('/');
    }).join(' '))).join('');
    return out.charAt(0).toUpperCase() + out.slice(1);
  }
  SECTIONS.forEach((sec) => sec.items.forEach((it) => {
    if (!/\?|:$/.test(it.label)) it.label = titleCase(it.label);
    it.parts.forEach((p) => {
      if (!p.groups) return;
      p.opts = [];
      p.groups.forEach((g) => {
        g.norm = g.opts.map((o) => {
          const base = typeof o === 'string' ? { v: o } : o;
          return Object.assign({}, base, { v: g.title + ': ' + base.v, label: base.v, group: g.title });
        });
        p.opts.push(...g.norm);
      });
    });
  }));
})();
