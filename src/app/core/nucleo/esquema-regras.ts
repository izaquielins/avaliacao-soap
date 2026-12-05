// @ts-nocheck
/* Listas, itens desativados e regras de visibilidade usadas pelo esquema.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { parseDate } from './util';

function condOn(d) { return (!!d.has && d.has !== 'Não') || (!!d.dia && d.dia !== 'Não'); }

function isNutAPS(d) { return d.formulario === 'APS' && /Nutrição/.test(d.comp_area || '') && ['prim', 'seg'].includes(tipoKey(d.tipo_consulta)); }

function tipoKey(v) { return !v ? '' : /^Primeira/.test(v) ? 'prim' : /^Consulta de Seguimento/.test(v) ? 'seg' : /Puerperal/.test(v) ? 'puer' : ''; }

function igSemanas(d) {
  if (d.gestante !== 'Sim') return null;
  const dum = parseDate(d.dum); if (!dum) return null;
  const ref = parseDate(d.data_aval) || new Date();
  const dias = Math.floor((Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate()) - Date.UTC(dum.getFullYear(), dum.getMonth(), dum.getDate())) / 86400000);
  return (dias < 0 || dias > 300) ? null : Math.floor(dias / 7);
}

function tri1(d) {
  const k = tipoKey(d.tipo_consulta), s = igSemanas(d);
  return (!d.formulario || d.formulario === 'eSF') && d.genero !== 'Masculino' && (k === 'prim' || k === 'seg') && s !== null && s < 14;
}

const AUTO_IDS = ['nu_imc', 'nu_var', 'nu_rca', 'imc_pre', 'ganho_pond', 'ganho_cls', 'idade', 'imc', 'imc30', 'ca_elev', 'ca_risco', 'cb_risco', 'cp_risco', 'cp_idoso', 'rca', 'rca_cls', 'dm_auto', 'pe_risco'];

const LISTCTRL = { suplem_lista: 'suplementos', cirurgia_lista: 'cirurgia', internacao_lista: 'internacao', alergia_med_lista: 'alergia_med', automed_lista: 'automed' };
const listOn = (id, d) => (LISTCTRL[id] ? /^Sim/.test(d[LISTCTRL[id]] || '') : true);
const LIST = (id, o) => Object.assign({ t: 'list', id }, o);
const OFF = (item, off, msg) => Object.assign(item, { off, offMsg: msg });
function cvOver(d) {
  const c = Array.isArray(d.comorb) ? d.comorb : [];
  return d.dcv === 'Sim' || c.includes('AVC') || c.includes('IAM') || d.drc === 'Sim' || c.includes('Doença Renal') || (!!d.dia && d.dia !== 'Não');
}
const dmNo = (d) => !d.dia || d.dia === 'Não';
const hasNo = (d) => !d.has || d.has === 'Não';
const isSim = (v) => /^Sim/.test(v || '');
const paBad = (v) => /^(Às vezes|Quase sempre)/.test(v || '');
const domBad = (v) => !!v && !/^Sim, meço regularmente/.test(v);
const orientBad = (v) => /^(Tenho dúvidas|Não sei)/.test(v || '');
const rodBad = (v) => !!v && !/^Sim, sempre/.test(v);
const glicBad = (v) => /^(Tenho aparelho|Não tenho aparelho)/.test(v || '');
const labSt = (v) => (!v ? '' : /^Sim/.test(v) ? 'pos' : /^Não (fiz|sei)/.test(v) ? 'unk' : /^Não/.test(v) ? 'neg' : '');
const statBad = (v) => /^(Tomei|Não tomo)/.test(v || '');
const compBad = (v) => /^(Entendo mais ou menos|Não entendo)/.test(v || '');
const esqBad = (v) => !!v && !/^Nunca/.test(v);
const esqShort = (v) => (/^Esqueço raramente/.test(v || '') ? '1 a 2 vezes por semana' : /^Esqueço frequentemente/.test(v || '') ? '3 ou mais vezes por semana' : /^Parei/.test(v || '') ? 'parou por conta própria' : '');
const finBad = (v) => /^Sim, já deixei/.test(v || '');
const insOff = (d) => /^Não/.test(d.insulina || '') || dmNo(d);
const dmOff = (d) => d.dia === 'Não';
const dcntOff = (d) => d.dcnt === 'Não';
function itemIds(item) {
  const ids = [];
  const walk = (p) => {
    ids.push(p.id);
    (p.opts || []).forEach((o) => { if (typeof o !== 'string' && o.sub) walk(o.sub); });
  };
  item.parts.forEach((p) => { if (p.id) walk(p); });
  return ids;
}

export { LISTCTRL, listOn, LIST, OFF, cvOver, dmNo, hasNo, isSim, paBad, domBad, orientBad, rodBad, glicBad, labSt, statBad, compBad, esqBad, esqShort, finBad, insOff, dmOff, dcntOff, itemIds, condOn, isNutAPS, tipoKey, igSemanas, tri1, AUTO_IDS };
