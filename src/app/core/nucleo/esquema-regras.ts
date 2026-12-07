/* Listas, itens desativados e regras de visibilidade usadas pelo esquema.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { Dados, Item, Parte, ParteLista } from '../tipos';
import { parseDate } from './util';

export type TipoConsulta = 'prim' | 'seg' | 'puer' | '';

/** Condição de HAS e/ou DM sinalizada (libera Subjetivo, Objetivo, Avaliação e Plano da eSF). */
function condOn(d: Dados): boolean { return (!!d.has && d.has !== 'Não') || (!!d.dia && d.dia !== 'Não'); }

/** Atendimento de Nutrição na APS (Primeira Consulta ou Seguimento). */
function isNutAPS(d: Dados): boolean { return d.formulario === 'APS' && /Nutrição/.test(d.comp_area || '') && ['prim', 'seg'].includes(tipoKey(d.tipo_consulta)); }

/** Tipo de consulta resumido: 'prim', 'seg', 'puer' ou ''. */
function tipoKey(v: string | undefined): TipoConsulta { return !v ? '' : /^Primeira/.test(v) ? 'prim' : /^Consulta de Seguimento/.test(v) ? 'seg' : /Puerperal/.test(v) ? 'puer' : ''; }

/** Idade gestacional em semanas completas pela DUM (null se não gestante ou DUM inválida). */
function igSemanas(d: Dados): number | null {
  if (d.gestante !== 'Sim') return null;
  const dum = parseDate(d.dum); if (!dum) return null;
  const ref = parseDate(d.data_aval) || new Date();
  const dias = Math.floor((Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate()) - Date.UTC(dum.getFullYear(), dum.getMonth(), dum.getDate())) / 86400000);
  return (dias < 0 || dias > 300) ? null : Math.floor(dias / 7);
}

/** Gestante no 1º trimestre (até 13 semanas e 6 dias) em consulta da eSF. */
function tri1(d: Dados): boolean {
  const k = tipoKey(d.tipo_consulta), s = igSemanas(d);
  return (!d.formulario || d.formulario === 'eSF') && d.genero !== 'Masculino' && (k === 'prim' || k === 'seg') && s !== null && s < 14;
}

/** Campos preenchidos pelo cálculo (não editáveis). */
const AUTO_IDS: string[] = ['nu_imc', 'nu_var', 'nu_rca', 'imc_pre', 'ganho_pond', 'ganho_cls', 'idade', 'imc', 'imc30', 'ca_elev', 'ca_risco', 'cb_risco', 'cp_risco', 'cp_idoso', 'rca', 'rca_cls', 'pe_risco'];

/** Lista livre -> pergunta Sim/Não que a habilita. */
const LISTCTRL: Record<string, string> = { suplem_lista: 'suplementos', cirurgia_lista: 'cirurgia', internacao_lista: 'internacao', alergia_med_lista: 'alergia_med', automed_lista: 'automed' };
const listOn = (id: string, d: Dados): boolean => (LISTCTRL[id] ? /^Sim/.test(d[LISTCTRL[id]] || '') : true);
const LIST = (id: string, o?: Partial<ParteLista>): ParteLista => Object.assign({ t: 'list' as const, id }, o);
/** Marca o item como desativado quando off(d) for verdadeiro, com a mensagem exibida. */
const OFF = (item: Item, off: (d: Dados) => boolean, msg: string): Item => Object.assign(item, { off, offMsg: msg });
const dmNo = (d: Dados) => !d.dia || d.dia === 'Não';
const hasNo = (d: Dados) => !d.has || d.has === 'Não';
/** Só hipertensão sinalizada (sem diabetes): a Avaliação da Condição Diabetes sai do formulário. */
const soHipertensao = (d: Dados) => !hasNo(d) && dmNo(d);
const isSim = (v?: string) => /^Sim/.test(v || '');
const paBad = (v?: string) => /^(Às vezes|Quase sempre)/.test(v || '');
const domBad = (v?: string) => !!v && !/^Sim, meço regularmente/.test(v);
const orientBad = (v?: string) => /^(Tenho dúvidas|Não sei)/.test(v || '');
const rodBad = (v?: string) => !!v && !/^Sim, sempre/.test(v);
const glicBad = (v?: string) => /^(Tenho aparelho|Não tenho aparelho)/.test(v || '');
const labSt = (v?: string) => (!v ? '' : /^Sim/.test(v) ? 'pos' : /^Não (fiz|sei)/.test(v) ? 'unk' : /^Não/.test(v) ? 'neg' : '');
const statBad = (v?: string) => /^(Tomei|Não tomo)/.test(v || '');
// SOAPP v1.2: opções novas do entendimento; as antigas seguem valendo para textos de consultas anteriores
const compBad = (v?: string) => /^(Entendo, mas|Entendo mais ou menos|Não entendo)/.test(v || '');
const esqBad = (v?: string) => !!v && !/^Nunca/.test(v);
const esqShort = (v?: string) => (/^Esqueço raramente/.test(v || '') ? '1 a 2 vezes por semana' : /^Esqueço frequentemente/.test(v || '') ? '3 ou mais vezes por semana' : /^Parei/.test(v || '') ? 'parou por conta própria' : '');
const finBad = (v?: string) => /^Sim, já deixei/.test(v || '');
const insOff = (d: Dados) => /^Não/.test(d.insulina || '') || dmNo(d);
const dmOff = (d: Dados) => d.dia === 'Não';
const dcntOff = (d: Dados) => d.dcnt === 'Não';
/** Ids de todas as partes de um item, incluindo as subperguntas. */
function itemIds(item: Pick<Item, 'parts'>): string[] {
  const ids: string[] = [];
  const walk = (p: Parte) => {
    ids.push(p.id as string);
    ('opts' in p ? p.opts : []).forEach((o) => { if (typeof o !== 'string' && o.sub) walk(o.sub); });
  };
  item.parts.forEach((p) => { if (p.id) walk(p); });
  return ids;
}

export { LISTCTRL, listOn, LIST, OFF, soHipertensao, dmNo, hasNo, isSim, paBad, domBad, orientBad, rodBad, glicBad, labSt, statBad, compBad, esqBad, esqShort, finBad, insOff, dmOff, dcntOff, itemIds, condOn, isNutAPS, tipoKey, igSemanas, tri1, AUTO_IDS };
