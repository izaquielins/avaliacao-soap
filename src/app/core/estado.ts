/* Estado efetivo da consulta.
   O formulário guarda tudo o que foi digitado (dados "brutos"). Para cálculo, texto corrido e PDF
   usa-se uma cópia "efetiva", sem as respostas de itens ocultos ou desativados.
   SOAPP v1: no original esses dados eram apagados do formulário (mudar o gênero por engano
   apagava todos os antecedentes obstétricos); agora voltam ao desfazer a mudança. */
import * as Nucleo from './soapp-core';
// o núcleo clínico não é tipado (porta fiel do original); tratado como any
const C: any = Nucleo;

export type { Dados } from './tipos';
import type { Dados, Item, Parte, Secao } from './tipos';

/** Todos os ids de um item, incluindo sub-campos, e o mapa "sub-campo -> opção-pai". */
interface SubDep { parent: string; v: string; ids: string[] }
const SUBDEPS: SubDep[] = [];
(function coletar() {
  const walk = (p: Parte): void => {
    if (p.t !== 'single' && p.t !== 'multi') return; // só escolhas têm subperguntas
    p.opts.forEach((o) => {
      if (typeof o !== 'string' && o.sub) {
        SUBDEPS.push({ parent: p.id, v: o.v, ids: C.itemIds({ parts: [o.sub] }) });
        walk(o.sub);
      }
    });
  };
  (C.SECTIONS as Secao[]).forEach((s) => s.items.forEach((it) => it.parts.forEach(walk)));
})();

const COND_ITEMS: Item[] = [];
(C.SECTIONS as Secao[]).forEach((s) => s.items.forEach((it) => { if (it.hideIf || it.off) COND_ITEMS.push(it); }));
const DERIVADOS = ['hba1c', 'trig', 'hdl', 'colest_h'];

function selecionado(d: Dados, id: string, v: string): boolean {
  const x = d[id];
  return Array.isArray(x) ? x.includes(v) : x === v;
}

function podar(d: Dados): boolean {
  let mudou = false;
  const del = (id: string) => { if (id in d) { delete d[id]; mudou = true; } };
  COND_ITEMS.forEach((it) => {
    if ((it.hideIf && it.hideIf(d)) || (it.off && it.off(d))) C.itemIds(it).forEach(del);
  });
  SUBDEPS.forEach((s) => { if (!selecionado(d, s.parent, s.v)) s.ids.forEach(del); });
  Object.keys(C.LISTCTRL).forEach((id) => { if (!C.listOn(id, d)) { del(id); del(id + '_ano'); } });
  if (!C.isNutAPS(d)) Object.keys(d).forEach((k) => { if (/^n[usroe]_/.test(k)) del(k); });
  return mudou;
}

export interface Efetivo { d: Dados; c: any }

/** Calcula os dados efetivos (respostas visíveis + campos automáticos) e o resultado de calc(). */
export function efetivo(raw: Dados): Efetivo {
  const base: Dados = JSON.parse(JSON.stringify(raw));
  // TFG do laudo conforme a etnia (mantido do original)
  if (base.lab_tfgalt) {
    const a = base.lab_tfgalt, v = base.etnia === 'Preta' ? (a.afro || a.nafro) : (a.nafro || a.afro);
    if (v) base.tfg = v;
  }
  let d: Dados = base, c: any = null;
  for (let i = 0; i < 4; i++) {
    d = Object.assign({}, base);
    if (c) aplicarAuto(d, c);
    podar(d);
    c = C.calc(d);
    const antes = JSON.stringify(d);
    aplicarAuto(d, c);
    podar(d);
    if (JSON.stringify(d) === antes && i > 0) break;
  }
  c = C.calc(d);
  aplicarAuto(d, c);
  podar(d);
  return { d, c };
}

function aplicarAuto(d: Dados, c: any) {
  C.AUTO_IDS.forEach((id: string) => { if (c[id]) d[id] = c[id]; else delete d[id]; });
  // SOAPP v1: o valor vindo dos exames só vale enquanto o exame estiver preenchido
  DERIVADOS.forEach((k) => { if (c.derive && c.derive[k]) d[k] = c.derive[k]; });
}

/** Remove as marcações internas de linhas ocultas: tudo agora é visível e copiável. */
export const semMarcas = (t: string) => String(t || '').replace(/⟦\/?h⟧/g, '');
