// @ts-nocheck
/* Perfil gestante do 1º trimestre, perfis de linha de cuidado e campos automáticos.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { SECTIONS } from './esquema-secoes';
import { GS_ALIM, GS_QUEIX, GS_REUSO } from './gestante-subjetivo';
import { condOn, tri1 } from './esquema-regras';

const gsReuso = (id) => { for (const s of SECTIONS) { if (s.id === 'gestsub') continue; const it = s.items.find((x) => (x.parts.find((p) => p.id) || {}).id === id); if (it) return it; } return null; };

const T1_SECS = ['gestsub', 'medidas', 'obst1t', 'fisico', 'cardio', 'resp'];
/* ordem das Medidas no 1º Trimestre: DUM/IG, peso pré, altura, IMC pré, peso atual, IMC atual, ganho; BCF/AU após a PA */
function ordMedidas(d, items) {
  if (!tri1(d)) return items;
  const k = (it) => (it.dumItem ? '_dum' : (it.parts.find((p) => p.id) || {}).id);
  const topo = ['_dum', 'peso_pre', 'altura', 'imc_pre', 'peso', 'imc', 'ganho_pond'];
  const ini = topo.map((id) => items.find((it) => k(it) === id)).filter(Boolean);
  const resto = items.filter((it) => !ini.includes(it));
  const bcf = resto.find((it) => k(it) === 'bcf');
  if (bcf) { resto.splice(resto.indexOf(bcf), 1); resto.splice(resto.findIndex((it) => k(it) === 'pa_s') + 1, 0, bcf); }
  return ini.concat(resto);
}
const igCurta = (ig) => ig.sem + 's ' + ig.dias + 'd';
const EXAME_CP = [
  ['Estado geral e pele', ['coloracao', 'pele', 'pele_gest', 'turgor', 'perfusao']],
  ['Cabeça e face', ['olhos', 'conjuntivas', 'mucosa_oc']],
  ['Pescoço e axilas', ['palp_cerv']],
  ['Membros superiores e face', ['edema_sup']],
  ['Tórax', ['fr', 'mamilo_inv', 'cir_mama', '@cardio', '@resp']],
  ['Abdome e eliminações', ['@abdome', 'abd_gest', 'intestino', 'urina_elim']],
  ['Região inguinal e genital', ['linf_ing', 'queixa_vag']],
  ['Membros inferiores', ['varizes', 'edema']],
];
function planoExame(d) {
  const sec = (id) => SECTIONS.find((x) => x.id === id).items;
  const pool = sec('fisico').concat(sec('obst1t'));
  return EXAME_CP.map(([titulo, ids]) => ({ titulo, items: [].concat(...ids.map((id) => id[0] === '@'
    ? (id === '@abdome' && !condOn(d) ? [] : sec(id.slice(1)))
    : pool.filter((it) => (it.parts.find((p) => p.id) || {}).id === id))) }));
}
/* ordem do documento (PDF) no 1º Trimestre */
function secoesDoc(d) {
  if (!tri1(d)) return SECTIONS;
  const get = (id) => SECTIONS.find((x) => x.id === id);
  let n = 0;
  const exame = planoExame(d).map((r) => Object.assign({}, get('fisico'), { title: 'Exame físico: ' + r.titulo, items: r.items.map((it) => Object.assign({}, it, { n: 'EF' + (++n), t1: it.t1 })) }));
  const usados = [].concat(...planoExame(d).map((r) => r.items));
  const depois = ['obst1t', 'exames', 'rotina'].map((id) => (id === 'obst1t' ? Object.assign({}, get(id), { items: get(id).items.filter((it) => !usados.includes(it)) }) : get(id)));
  const reuso = [].concat(...GS_REUSO.map((r) => r[1])).map(gsReuso).filter(Boolean);
  const gsit = get('gestsub').items, pid = (it) => (it.parts.find((p) => p.id) || {}).id;
  const byId = (id) => (/^gs_/.test(id) ? gsit.find((it) => pid(it) === id) : gsReuso(id));
  let g = 0;
  const ordem = gsit.filter((it) => !GS_ALIM.includes(pid(it))).concat(GS_ALIM.map(byId).filter(Boolean), GS_QUEIX.map(byId).filter(Boolean));
  const gest = Object.assign({}, get('gestsub'), { items: ordem.map((it) => Object.assign({}, it, { n: 'SG' + (++g), head: pid(it) === GS_QUEIX[0] ? 'Queixas e relatos' : it.head })) });
  const out = [];
  SECTIONS.map((s) => (s.id === 'gestsub' ? gest : s.id === 'estilo' || s.id === 'comorb' ? Object.assign({}, s, { items: s.items.filter((it) => !reuso.includes(it)) }) : s)).filter((s) => s.items.length || !['estilo', 'comorb'].includes(s.id)).forEach((s) => {
    if (['obst1t', 'exames', 'rotina', 'cardio', 'resp', 'abdome'].includes(s.id)) return;
    if (s.id === 'fisico') out.push(...exame, ...depois); else out.push(s);
  });
  return out;
}
const ROT_T1 = { peso: 'Peso atual', imc: 'IMC atual' };
const secLivre = (id, d) => tri1(d) && T1_SECS.includes(id);
/* ganho ponderal recomendado até 13 semanas, por IMC pré-gestacional (parâmetros do roteiro) */
function ganhoFaixa(imc) { return imc < 18.5 ? [0.2, 1.2] : imc < 25 ? [-1.8, 0.7] : imc < 30 ? [-1.6, -0.05] : [-1.6, -0.05]; }

const ANT_TITLES = SECTIONS.filter((x) => x.group === 'Antecedentes').flatMap((x) => x.items.filter((it) => it.head).map((it) => it.head));
const PERFIS = ['Gestante 1º Trimestre', 'Gestante 2º Trimestre', 'Gestante 3º Trimestre', 'Hipertensão', 'Diabetes', 'Idoso (≥ 60 anos)', 'Cuidado da Mulher (9 a 14 anos)', 'Cuidado da Mulher (14 a 69 anos, Saúde Sexual)', 'Cuidado da Mulher (25 a 64 anos)', 'Cuidado da Mulher (50 a 69 anos)', 'Puericultura (menor que 2 anos)', 'Puerpério (até 42 dias do parto)', 'Saúde do Homem (20 a 59 anos)', 'Puericultura (2 a 5 anos)', 'Saúde da Criança (6 a 10 anos)', 'Saúde do Adolescente (11 a 19 anos)'];
function perfisAtivos(d, c) {
  const on = new Set(); const idade = parseInt(c.idade, 10); const fem = d.genero === 'Feminino';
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
