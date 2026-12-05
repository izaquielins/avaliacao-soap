/* Modelo de exibição: quais seções e itens aparecem, em que ordem e com qual número.
   Porta a lógica de applyForm/applyAnt/applySeg/renumSubj/renumObj/ordenarMedidas/organizarExame
   do original, mas calculada a partir do estado em vez de mover elementos na página. */
import * as Nucleo from './soapp-core';
// o núcleo clínico não é tipado (porta fiel do original); tratado como any
const C: any = Nucleo;
import { Dados, Item, Parte, Secao } from './tipos';

export interface ItemVista {
  key: string;
  it: Item;
  n: string;
  label: string;
  off: boolean;
  wide: boolean;
  prev: string;
  head?: string;
  head2?: string;
}
export interface SecaoVista {
  key: string;
  sec: Secao;
  id: string;
  title: string;
  header: { title: string; note?: string; secId: string; group: string } | null;
  items: ItemVista[];
  dim: boolean;
}

const SUBJ_NUM = ['saude', 'acomp', 'neuro', 'estilo', 'comorb'];
const G_SEG = ['Subjetivo', 'Objetivo', 'Plano'];
const BASE_GROUPS = ['Tipo', 'Cadastro', 'Antecedentes', 'Seguimento'];
const pid = (it: Item) => it.parts.find((p) => p.id)?.id;

export function isWide(item: Item, sec: Secao): boolean {
  if (sec.labs) return false;
  let count = 0, sub = false, multi = false, other = 0;
  item.parts.forEach((p: Parte) => {
    if (p.t === 'single' || p.t === 'multi') {
      count += p.opts.length;
      if (p.t === 'multi') multi = true;
      p.opts.forEach((o) => { if (typeof o !== 'string') sub = true; });
    } else if (p.t !== 'note') other++;
    if (('long' in p && p.long) || ('w' in p && p.w === 'xl') || ('inline' in p && p.inline)) multi = true;
  });
  return multi || sub || count > 3 || other > 1 || (count > 0 && other > 0) || item.parts.length > 2;
}

export function esfVisivel(d: Dados, secId: string, group: string, t1: boolean): boolean {
  if (BASE_GROUPS.includes(group) || C.NUT_SECS.includes(secId)) return true;
  const esb = !!d.formulario && d.formulario !== 'eSF';
  if (esb) return false;
  return C.condOn(d) || (t1 && C.T1_SECS.includes(secId));
}

export interface Seguimento {
  ativo: boolean;
  pv: any;
  queixas: string[];
  metas: string[];
  semLeitura: boolean;
}

export function seguimento(d: Dados): Seguimento {
  const ativo = C.tipoKey(d.tipo_consulta) === 'seg';
  const pv = ativo ? C.parseAnterior(d.seg_texto) : null;
  const rec = (pv && pv.rec) || {};
  return {
    ativo, pv,
    queixas: rec.queixas ? String(rec.queixas).split('|').filter((q: string) => q && !/Nenhuma queixa/.test(q)) : [],
    metas: (pv && pv.metas) || [],
    semLeitura: ativo && !(pv && pv.pend.length) && !Object.keys(rec).length,
  };
}

export function montarVisao(raw: Dados, d: Dados, c: any, sg: Seguimento): SecaoVista[] {
  const t1 = C.tri1(d);
  const secs: Secao[] = t1 ? C.secoesDoc(d) : C.SECTIONS;
  const recM = (sg.pv && sg.pv.rec) || {};
  const prevDet: Record<string, string> = {};
  (sg.pv ? sg.pv.sigs : []).forEach((x: any) => { prevDet[x.label] = x.det; });
  const byPid: Record<string, string[]> = {};
  (sg.pv ? sg.pv.pend : []).forEach((lb: string) => {
    const s = C.SIG.find((x: any) => x.label === lb);
    if (s) s.items.forEach((id: string) => { (byPid[id] = byPid[id] || []).push(C.sigLine(lb, prevDet[lb])); });
  });
  const fm = (v: any, u: string) => (v === null || v === undefined || isNaN(v) ? '' : String(v).replace('.', ',') + (u ? ' ' + u : ''));
  const medAnt: Record<string, string> = sg.pv ? {
    peso: fm(sg.pv.peso, 'kg'), altura: fm(sg.pv.altura, 'cm'), imc: fm(sg.pv.imc, 'kg/m²'), glicemia: fm(sg.pv.glic, 'mg/dL'),
    fc: fm(sg.pv.fc, 'bpm'), spo2: fm(sg.pv.spo2, '%'), pa_s: sg.pv.sys ? sg.pv.sys + ' x ' + sg.pv.dia + ' mmHg' : '',
    ca: fm(sg.pv.ca, 'cm'), cb: fm(sg.pv.cb, 'cm'), cp: fm(sg.pv.cp, 'cm'),
    peso_pre: recM.peso_pre ? fm(recM.peso_pre, 'kg') : '', bcf: recM.bcf ? 'BCF ' + recM.bcf + ' bpm' : '', au: recM.au ? 'AU ' + fm(recM.au, 'cm') : '',
  } : {};

  // cabeçalho de grupo: o groupTitle mais próximo (inclusive) dentro da mesma sequência de grupo
  let hdr: SecaoVista['header'] = null;
  const out: SecaoVista[] = [];
  secs.forEach((sec, si) => {
    if (sec.groupTitle) hdr = { title: sec.groupTitle, note: sec.groupNote, secId: sec.id, group: sec.group };
    else if (hdr && hdr.group !== sec.group) hdr = null;
    const curHdr = hdr;

    // filtros de seção
    if (sec.group === 'Seguimento' && !sg.ativo) return;
    if (sec.group === 'Antecedentes' && !raw.ant_open) { out.push(vazia(sec, si, curHdr)); return; }
    if (C.NUT_SECS.includes(sec.id) && !C.isNutAPS(d)) return;
    if (!esfVisivel(d, sec.id, sec.group, t1)) return;
    if ((sec.id === 'gestsub' || sec.id === 'obst1t') && !t1) return;
    if (sec.diabetes && C.soHipertensao(d)) return; // só hipertensão: sem a Avaliação da Condição Diabetes

    let items: Item[] = sec.items;
    if (sec.id === 'medidas' && t1) items = C.ordMedidas(d, items);
    if (sec.onlyFilled && !raw.labsAll) items = items.filter((it) => C.itemIds(it).some((id: string) => raw[id]));

    const vis: ItemVista[] = [];
    let mN = 0;
    items.forEach((it, ii) => {
      if (it.hideIf && it.hideIf(d)) return;
      const pids: string[] = C.itemIds(it);
      let prev = '';
      if (G_SEG.includes(sec.group)) {
        if (sec.id === 'medidas') {
          const vals = pids.map((id) => medAnt[id]).filter(Boolean);
          if (sg.ativo && vals.length) prev = 'Valor anterior: ' + vals.join(' / ');
        } else {
          const always = pids.includes('reav') || pids.includes('metas_esc') || pids.some((x) => /^n[usroe]_/.test(x));
          const notes: string[] = [];
          pids.forEach((id) => (byPid[id] || []).forEach((t) => { if (!notes.includes(t)) notes.push(t); }));
          const ans = pids.filter((id) => recM[id] !== undefined).map((id) => String(recM[id]).split('|').map((v) => v.replace(/^[^:]+:\s*/, '')).join(', '));
          const show = !sg.ativo || always || C.secLivre(sec.id, d) || notes.length > 0 || ans.length > 0;
          if (!show) return;
          const txt: string[] = [];
          if (ans.length) txt.push('Resposta anterior: ' + ans.join(' / '));
          if (notes.length) txt.push('Sinalização: ' + notes.join('; '));
          if (sg.ativo && pids.includes('queixas') && recM.queixas) txt.push('marque abaixo apenas queixas novas');
          if (sg.ativo) prev = txt.join(' · ');
        }
      } else if (sec.id === 'cidadao' && t1) {
        const ids = pids.filter((id) => recM[id] !== undefined);
        if (ids.length) prev = 'Resposta anterior: ' + ids.map((id) => String(recM[id]).split('|').join(', ')).join(' / ');
      }
      let n = it.n, label = it.label;
      if (sec.id === 'medidas' && t1) { n = 'M' + (++mN); const k = pid(it); label = (k && C.ROT_T1[k]) || it.label; }
      vis.push({
        key: sec.id + '-' + si + '-' + ii, it, n, label, prev,
        off: !!(it.off && it.off(d)), wide: isWide(it, sec), head: it.head, head2: it.head2,
      });
    });
    const livre = sec.id === 'medidas' || C.NUT_SECS.includes(sec.id) || C.secLivre(sec.id, d);
    if (sg.ativo && G_SEG.includes(sec.group) && !livre && !vis.length) return;
    if (!vis.length && !sec.labs && sec.id !== 'seguim') return;
    out.push({ key: sec.id + '-' + si, sec, id: sec.id, title: sec.title, header: curHdr, items: vis, dim: !!sec.diabetes && !((d.dia && d.dia !== 'Não')) });
  });

  // numeração sequencial (fora do 1º trimestre)
  if (!t1) {
    let k = 0, o = 0;
    out.forEach((s) => s.items.forEach((v) => {
      if (!/^\d+$/.test(v.n)) return;
      if (SUBJ_NUM.includes(s.id)) v.n = String(++k);
      else if (s.sec.group === 'Objetivo' && s.id !== 'obst1t') v.n = String(++o);
    }));
  }
  // cabeçalho só na primeira seção visível de cada grupo
  let last: SecaoVista['header'] = null;
  out.forEach((s) => { if (s.header === last) s.header = null; else last = s.header; });
  return out;
}

function vazia(sec: Secao, si: number, header: SecaoVista['header']): SecaoVista {
  return { key: sec.id + '-' + si, sec, id: sec.id, title: sec.title, header, items: [], dim: false };
}
