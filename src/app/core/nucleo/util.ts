// @ts-nocheck
/* Utilidades: números, datas e capitalização de texto.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { TC_LISTS_GS } from './esquema-construtores';

/* ---------- utilidades ---------- */
const TC_CONN = /^(d[aeo]s?|e|em|a|o|as|os|ao|aos|à|às|com|sem|para|por|pela|pelo|na|no|nas|nos|ou|um|uma|di|du|del|que)$/i;
function tcText(str) {
  return str.split(/(\s+)/).map((w, i, arr) => {
    if (!w || /^\s+$/.test(w)) return w;
    const first = arr.findIndex((x) => x && !/^\s+$/.test(x)) === i;
    if (!first && TC_CONN.test(w)) return w.toLocaleLowerCase('pt-BR');
    return w.charAt(0).toLocaleUpperCase('pt-BR') + w.slice(1);
  }).join('');
}
const TC_FIRST = ['meds_lista', 'metas_lista'];
const TC_LISTS = ['cirurgia_lista', 'internacao_lista', 'alergia_med_lista', 'dcnt_lista', 'queixas_lista', 'automed_lista', 'suplem_lista'].concat(TC_LISTS_GS);
function toNum(s) {
  if (s == null || s === '') return NaN;
  const x = parseFloat(String(s).replace(',', '.'));
  return isFinite(x) ? x : NaN;
}
function fmtNum(x, dec) {
  return x.toFixed(dec).replace('.', ',');
}
function parseDate(s) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || '');
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d || y < 1900) return null;
  return dt;
}
function fmtDate(dt) {
  const p = (n) => String(n).padStart(2, '0');
  return p(dt.getDate()) + '/' + p(dt.getMonth() + 1) + '/' + dt.getFullYear();
}
/* 'incomplete' = digitado pela metade; 'invalid' = 8 dígitos mas data inexistente */
function dateState(s) {
  if (!s) return 'empty';
  if (s.length < 10) return 'incomplete';
  return parseDate(s) ? 'ok' : 'invalid';
}
function ageOn(birth, ref) {
  let a = ref.getFullYear() - birth.getFullYear();
  const m = ref.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) a--;
  return a;
}

export { TC_CONN, tcText, TC_FIRST, TC_LISTS, toNum, fmtNum, parseDate, fmtDate, dateState, ageOn };
