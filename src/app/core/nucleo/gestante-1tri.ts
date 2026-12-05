/* Perfil gestante do 1º trimestre, perfis de linha de cuidado e campos automáticos.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { Dados, Item, Secao } from '../tipos';
import { SECTIONS } from './esquema-secoes';
import { GS_ALIM, GS_QUEIX, GS_REUSO } from './gestante-subjetivo';
import { condOn, tri1 } from './esquema-regras';

/** id do primeiro campo do item */
const pidDe = (it: Item): string | undefined => it.parts.find((p) => p.id)?.id;

/** Seção do esquema pelo id (existe sempre). */
const secao = (id: string): Secao => SECTIONS.find((x) => x.id === id) as Secao;

/** Item de outra seção (fora da gestante) reaproveitado no Subjetivo da gestante. */
const gsReuso = (id: string): Item | null => { for (const s of SECTIONS) { if (s.id === 'gestsub') continue; const it = s.items.find((x) => pidDe(x) === id); if (it) return it; } return null; };

const T1_SECS: string[] = ['gestsub', 'medidas', 'obst1t', 'fisico', 'cardio', 'resp'];
/* ordem das Medidas no 1º Trimestre: DUM/IG, peso pré, altura, IMC pré, peso atual, IMC atual, ganho; BCF/AU após a PA */
function ordMedidas(d: Dados, items: Item[]): Item[] {
  if (!tri1(d)) return items;
  const k = (it: Item) => (it.dumItem ? '_dum' : pidDe(it));
  const topo = ['_dum', 'peso_pre', 'altura', 'imc_pre', 'peso', 'imc', 'ganho_pond'];
  const ini = topo.map((id) => items.find((it) => k(it) === id)).filter((x): x is Item => !!x);
  const resto = items.filter((it) => !ini.includes(it));
  const bcf = resto.find((it) => k(it) === 'bcf');
  if (bcf) { resto.splice(resto.indexOf(bcf), 1); resto.splice(resto.findIndex((it) => k(it) === 'pa_s') + 1, 0, bcf); }
  return ini.concat(resto);
}
/** Idade gestacional curta: "9s 3d". */
const igCurta = (ig: { sem: number; dias: number }): string => ig.sem + 's ' + ig.dias + 'd';
/** Ordem do exame físico (céfalo-podal) no 1º trimestre: título e ids (ou @seção inteira). */
const EXAME_CP: [string, string[]][] = [
  ['Estado geral e pele', ['coloracao', 'pele', 'pele_gest', 'turgor', 'perfusao']],
  ['Cabeça e face', ['olhos', 'conjuntivas', 'mucosa_oc']],
  ['Pescoço e axilas', ['palp_cerv']],
  ['Membros superiores e face', ['edema_sup']],
  ['Tórax', ['fr', 'mamilo_inv', 'cir_mama', '@cardio', '@resp']],
  ['Abdome e eliminações', ['@abdome', 'abd_gest', 'intestino', 'urina_elim']],
  ['Região inguinal e genital', ['linf_ing', 'queixa_vag']],
  ['Membros inferiores', ['varizes', 'edema']],
];
function planoExame(d: Dados): { titulo: string; items: Item[] }[] {
  const sec = (id: string): Item[] => secao(id).items;
  const pool = sec('fisico').concat(sec('obst1t'));
  return EXAME_CP.map(([titulo, ids]) => ({ titulo, items: ([] as Item[]).concat(...ids.map((id) => id[0] === '@'
    ? (id === '@abdome' && !condOn(d) ? [] : sec(id.slice(1)))
    : pool.filter((it) => pidDe(it) === id))) }));
}
/* ordem do documento (PDF) no 1º Trimestre */
function secoesDoc(d: Dados): Secao[] {
  if (!tri1(d)) return SECTIONS;
  const get = secao;
  let n = 0;
  const exame = planoExame(d).map((r) => Object.assign({}, get('fisico'), { title: 'Exame físico: ' + r.titulo, items: r.items.map((it) => Object.assign({}, it, { n: 'EF' + (++n), t1: it.t1 })) }));
  const usados = ([] as Item[]).concat(...planoExame(d).map((r) => r.items));
  const depois = ['obst1t', 'exames', 'rotina'].map((id) => (id === 'obst1t' ? Object.assign({}, get(id), { items: get(id).items.filter((it) => !usados.includes(it)) }) : get(id)));
  const reuso = ([] as string[]).concat(...GS_REUSO.map((r) => r[1])).map(gsReuso).filter((x): x is Item => !!x);
  const gsit = get('gestsub').items, pid = (it: Item) => pidDe(it) as string;
  const byId = (id: string) => (/^gs_/.test(id) ? gsit.find((it) => pid(it) === id) : gsReuso(id));
  let g = 0;
  const ordem = gsit.filter((it) => !GS_ALIM.includes(pid(it))).concat(GS_ALIM.map(byId).filter((x): x is Item => !!x), GS_QUEIX.map(byId).filter((x): x is Item => !!x));
  const gest = Object.assign({}, get('gestsub'), { items: ordem.map((it) => Object.assign({}, it, { n: 'SG' + (++g), head: pid(it) === GS_QUEIX[0] ? 'Queixas e relatos' : it.head })) });
  const out: Secao[] = [];
  SECTIONS.map((s) => (s.id === 'gestsub' ? gest : s.id === 'estilo' || s.id === 'comorb' ? Object.assign({}, s, { items: s.items.filter((it) => !reuso.includes(it)) }) : s)).filter((s) => s.items.length || !['estilo', 'comorb'].includes(s.id)).forEach((s) => {
    if (['obst1t', 'exames', 'rotina', 'cardio', 'resp', 'abdome'].includes(s.id)) return;
    if (s.id === 'fisico') out.push(...exame, ...depois); else out.push(s);
  });
  return out;
}
/** Rótulos das medidas no 1º trimestre. */
const ROT_T1: Record<string, string> = { peso: 'Peso atual', imc: 'IMC atual' };
/** Seção sempre liberada (sem depender das sinalizações) no 1º trimestre. */
const secLivre = (id: string, d: Dados): boolean => tri1(d) && T1_SECS.includes(id);
/* ganho ponderal recomendado até 13 semanas, por IMC pré-gestacional (parâmetros do roteiro) */
function ganhoFaixa(imc: number): [number, number] { return imc < 18.5 ? [0.2, 1.2] : imc < 25 ? [-1.8, 0.7] : imc < 30 ? [-1.6, -0.05] : [-1.6, -0.05]; }

/** Subtítulos dos Antecedentes (para a mensagem da chave). */
const ANT_TITLES: string[] = SECTIONS.filter((x) => x.group === 'Antecedentes').flatMap((x) => x.items.filter((it) => it.head).map((it) => it.head as string));
const PERFIS = ['Gestante 1º Trimestre', 'Gestante 2º Trimestre', 'Gestante 3º Trimestre', 'Hipertensão', 'Diabetes', 'Idoso (≥ 60 anos)', 'Cuidado da Mulher (9 a 14 anos)', 'Cuidado da Mulher (14 a 69 anos, Saúde Sexual)', 'Cuidado da Mulher (25 a 64 anos)', 'Cuidado da Mulher (50 a 69 anos)', 'Puericultura (menor que 2 anos)', 'Puerpério (até 42 dias do parto)', 'Saúde do Homem (20 a 59 anos)', 'Puericultura (2 a 5 anos)', 'Saúde da Criança (6 a 10 anos)', 'Saúde do Adolescente (11 a 19 anos)'];
/** Perfis de linha de cuidado marcados conforme a identificação do paciente. */
function perfisAtivos(d: Dados, c: { idade?: string | number; ig?: { sem: number } | null; puer?: { dias: number } | null }): { lista: string[]; on: Set<string>; gestSemTri: boolean } {
  const on = new Set<string>(); const idade = parseInt(String(c.idade), 10); const fem = d.genero === 'Feminino';
  let gestSemTri = false;
  if (d.gestante === 'Sim') {
    if (c.ig) on.add(c.ig.sem < 14 ? PERFIS[0] : c.ig.sem < 28 ? PERFIS[1] : PERFIS[2]); else gestSemTri = true;
  }
  if (c.puer && c.puer.dias <= 42) on.add(PERFIS[11]);
  if (d.has && d.has !== 'Não') on.add(PERFIS[3]);
  if (d.dia && d.dia !== 'Não') on.add(PERFIS[4]);
  if (!isNaN(idade)) {
    if (idade < 2) on.add(PERFIS[10]);
    if (idade >= 2 && idade <= 5) on.add(PERFIS[13]);
    if (idade >= 6 && idade <= 10) on.add(PERFIS[14]);
    if (idade >= 11 && idade <= 19) on.add(PERFIS[15]);
    if (d.genero === 'Masculino' && idade >= 20 && idade <= 59) on.add(PERFIS[12]);
    if (idade >= 60) on.add(PERFIS[5]);
    if (fem) {
      if (d.gestante !== 'Sim') {
      if (idade >= 9 && idade <= 14) on.add(PERFIS[6]);
      if (idade >= 14 && idade <= 69) on.add(PERFIS[7]);
      if (idade >= 25 && idade <= 64) on.add(PERFIS[8]);
      if (idade >= 50 && idade <= 69) on.add(PERFIS[9]);
      }
    }
  }
  return { lista: PERFIS, on, gestSemTri };
}

export { gsReuso, T1_SECS, ordMedidas, igCurta, EXAME_CP, planoExame, secoesDoc, ROT_T1, secLivre, ganhoFaixa, ANT_TITLES, PERFIS, perfisAtivos };
