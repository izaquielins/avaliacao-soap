/* Gestante: frases e perguntas do Subjetivo da gestação.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import type { Dados } from '../tipos';
import { S, T } from './esquema-construtores';

/** resposta -> frase do texto corrido, por pergunta */
type Frases = Record<string, Record<string, string>>;
/** resposta -> [1 = refere / 0 = nega, termo], por pergunta */
type RefereNega = Record<string, Record<string, [0 | 1, string]>>;
/** [id, pergunta, rótulo no texto, opções, subtítulo, rótulo da lista] */
export type PerguntaGestante = [string, string, string, string[], (string | null)?, string?];

/* texto corrido da gestação (e frases usadas na releitura do seguimento) */
const GS_FRASE: Frases = {
  gs_descob: { Felicidade: 'sentiu-se feliz ao saber da gravidez', Surpresa: 'sentiu-se surpresa ao saber da gravidez', 'Preocupação': 'sentiu preocupação ao saber da gravidez', Medo: 'sentiu medo ao saber da gravidez', Tristeza: 'sentiu tristeza ao saber da gravidez', 'Sentimentos mistos': 'teve sentimentos mistos ao saber da gravidez' },
  gs_sentir: { 'Muito bem, sem queixas': 'sente-se muito bem, sem queixas', 'Bem, mas com alguns incômodos': 'sente-se bem, mas com alguns incômodos', 'Muito incomodada com os sintomas': 'sente-se muito incomodada com os sintomas' },
  gs_alimenta: { Sim: 'consegue comer normalmente', 'Estou com dificuldade para comer': 'tem dificuldade para comer', 'Não consigo comer nada': 'não consegue comer nada' },
  gs_aversao: { 'Não': 'não tem aversão nem desejo forte por alimentos', 'Aversão a alguns alimentos': 'tem aversão a alguns alimentos', 'Desejo forte por algum alimento': 'tem desejo forte por algum alimento', Ambos: 'tem aversão a alguns alimentos e desejo forte por algum alimento' },
  gs_apetite: { Preservado: 'apresenta apetite preservado', Aumentado: 'apresenta apetite aumentado', Diminuído: 'apresenta apetite diminuído', Ausente: 'apresenta apetite ausente' },
  gs_restr: { Sim: 'tem restrição ou dificuldade alimentar', 'Não': 'não tem restrição ou dificuldade alimentar' },
  gs_medcont: { Sim: 'fazia uso contínuo de medicamentos antes da gravidez', 'Não': 'não usava medicamentos continuamente antes da gravidez' },
  gs_manteve: { 'Não': 'não manteve os medicamentos anteriores após descobrir a gravidez', 'Sim, todos': 'manteve todos os medicamentos anteriores após descobrir a gravidez', 'Sim, alguns': 'manteve alguns medicamentos anteriores após descobrir a gravidez', 'Suspendeu por conta própria': 'suspendeu os medicamentos por conta própria após descobrir a gravidez' },
  gs_orienta: { Sim: 'recebeu orientação profissional sobre medicamentos na gestação', 'Não': 'não recebeu orientação profissional sobre medicamentos na gestação', Parcialmente: 'recebeu parcialmente orientação profissional sobre medicamentos na gestação' },
  gs_alerg: { Sim: 'tem alergia a medicamentos', 'Não': 'não tem alergia conhecida a medicamentos' },
  gs_alcool: { 'Não': 'não consome bebidas alcoólicas', 'Sim, antes da gravidez': 'consumia bebidas alcoólicas antes da gravidez', 'Sim, durante a gravidez': 'consome bebidas alcoólicas durante a gravidez' },
  gs_fumo: { 'Não': 'não fuma nem convive com fumantes', 'Sim, fuma': 'é fumante', 'Sim, exposição passiva': 'está exposta passivamente ao tabaco' },
  gs_apoio: { Sim: 'conta com apoio familiar ou de pessoa próxima', Parcialmente: 'conta parcialmente com apoio familiar ou de pessoa próxima', 'Não': 'não conta com apoio familiar ou de pessoa próxima' },
  gs_dific: { Sim: 'enfrenta dificuldades financeiras, familiares ou de moradia que podem prejudicar o acompanhamento', 'Não': 'não enfrenta dificuldades financeiras, familiares ou de moradia que prejudiquem o acompanhamento' },
};
/* itens agrupados em "Refere ..." e "Nega ..." : resposta -> [verbo, termo] */
const GS_RN: RefereNega = {
  gs_dor: { 'Não': [0, 'dor abdominal ou cólicas'], 'Leve, que passa sozinha': [1, 'dor abdominal ou cólicas leves, que passam sozinhas'], 'Moderada, que incomoda': [1, 'dor abdominal ou cólicas moderadas, que incomodam'], 'Forte, que me impede de fazer as coisas': [1, 'dor abdominal ou cólicas fortes, que impedem as atividades'] },
  gs_sangra: { 'Sim, leve': [1, 'sangramento vaginal leve nesta gestação'], 'Sim, moderado/forte': [1, 'sangramento vaginal moderado a forte nesta gestação'], 'Não': [0, 'sangramento vaginal nesta gestação'] },
  gs_corrim: { Sim: [1, 'corrimento vaginal com cheiro forte, coceira ou cor diferente'], 'Não': [0, 'corrimento vaginal com cheiro forte, coceira ou cor diferente'] },
  gs_disuria: { Sim: [1, 'dor ou ardência ao urinar'], 'Não': [0, 'dor ou ardência ao urinar'] },
  gs_dispar: { Sim: [1, 'dor ou desconforto na relação sexual'], 'Não': [0, 'dor ou desconforto na relação sexual'] },
  gs_febre: { Sim: [1, 'febre acima de 37,8°C ou calafrios'], 'Não': [0, 'febre acima de 37,8°C ou calafrios'] },
  gs_tontura: { 'Sinto tonturas leves': [1, 'tonturas leves'], 'Sinto tonturas frequentes': [1, 'tonturas frequentes'], 'Já desmaiei': [1, 'episódio de desmaio'], 'Não sinto nada': [0, 'tontura ou desmaio'] },
  gs_anemia: { 'Sim, anemia': [1, 'história prévia de anemia'], 'Sim, transfusão': [1, 'transfusão sanguínea prévia'], Ambos: [1, 'história prévia de anemia e de transfusão sanguínea'], 'Não': [0, 'histórico de anemia ou transfusão sanguínea'] },
  gs_trombo: { Sim: [1, 'histórico de trombose, embolia ou distúrbio de coagulação'], 'Não': [0, 'histórico de trombose, embolia ou distúrbio de coagulação'] },
  gs_problema: { Sim: [1, 'problema de saúde que considera importante'], 'Não': [0, 'outros problemas de saúde importantes'] },
};
const GS_FRASE_EXTRA: Frases = { gs_dispar: { 'Não se aplica': 'a avaliação de dor na relação sexual não se aplica' }, gs_trombo: { 'Não sabe informar': 'não sabe informar sobre histórico de trombose, embolia ou distúrbio de coagulação' } };
function gsNauseaVomito(n?: string, v?: string): string {
  const vom: Record<string, string> = { 'Menos de 3 vezes por semana': 'vômitos menos de 3 vezes por semana', 'Todos os dias': 'vômitos todos os dias', 'Várias vezes ao dia': 'vômitos várias vezes ao dia' };
  const nau: Record<string, string> = { 'Às vezes': 'às vezes apresenta náuseas e enjoos', 'Quase todos os dias': 'apresenta náuseas e enjoos quase todos os dias', 'Todos os dias, o tempo todo': 'apresenta náuseas e enjoos todos os dias, o tempo todo' };
  if (n === 'Não') return v === 'Não' ? 'nega náuseas, enjoos e vômitos' : 'nega náuseas e enjoos' + (v ? ', mas apresenta ' + vom[v] : '');
  if (n) return nau[n] + (v === 'Não' ? ', sem vômitos' : v ? ', com ' + vom[v] : '');
  return !v ? '' : v === 'Não' ? 'nega vômitos' : 'apresenta ' + vom[v];
}
const GS_DIAG: [string, string][] = [['Teste Rápido', 'teste rápido de gravidez'], ['BhCG', 'BhCG'], ['USG', 'USG']];
function gsDiag(v: string | string[] | undefined): string {
  const l = GS_DIAG.filter((x) => (Array.isArray(v) ? v : String(v || '').split('|')).includes(x[0])).map((x) => x[1]);
  return l.length ? 'diagnóstico da gravidez por ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]) : '';
}
/** Texto corrido do Subjetivo da gestação; extra: trechos prontos de alimentação e queixas. */
function gsTexto(d: Dados, extra?: { ali?: string; queixas?: string }): string {
  const lista = (id: string): string => { const l = /^Sim/.test(d[id] || '') && Array.isArray(d[id + '_lista']) ? d[id + '_lista'].map((x: string) => (x || '').trim().replace(/[.;]+$/, '')).filter(Boolean) : []; return l.length ? ' (' + l.join(', ') + ')' : ''; };
  const f = (id: string): string => (d[id] ? ((GS_FRASE[id] || {})[d[id]] || (GS_FRASE_EXTRA[id] || {})[d[id]] || '') + (GS_FRASE[id] ? lista(id) : '') : '');
  const junta = (a: string[]) => (a.length > 1 ? a.slice(0, -1).join(', ') + (a.some((x: string) => / e |,/.test(x)) ? ', além de ' : ' e ') + a[a.length - 1] : a[0]);
  const out: string[] = [], frase = (...p: string[]) => { const t = p.filter(Boolean).join('; '); if (t) out.push(t.charAt(0).toUpperCase() + t.slice(1) + '.'); };
  const rn = (ids: string[]) => [1, 0].forEach((k) => { const a = ids.map((id) => { const x = d[id] && GS_RN[id][d[id]]; return x && x[0] === k ? x[1] + lista(id) : ''; }).filter(Boolean); if (a.length) frase((k ? 'refere ' : 'nega ') + junta(a)); });
  const ex = extra || {}, solta = (t?: string) => { if (t && t.trim()) out.push(t.trim()); };
  frase(gsDiag(d.gs_diag), f('gs_descob'), f('gs_sentir'));
  frase(gsNauseaVomito(d.gs_nauseas, d.gs_vomitos));
  rn(['gs_dor', 'gs_sangra', 'gs_corrim', 'gs_disuria', 'gs_dispar', 'gs_febre', 'gs_tontura']);
  frase(f('gs_dispar'));
  frase(f('gs_apoio'), f('gs_dific'));
  rn(['gs_anemia', 'gs_trombo', 'gs_problema']);
  frase(f('gs_trombo'));
  frase(f('gs_medcont'), f('gs_manteve'), f('gs_orienta'), f('gs_alerg'));
  frase(f('gs_apetite'), f('gs_alimenta'), f('gs_aversao'), f('gs_restr'));
  solta(ex.ali);
  frase(f('gs_alcool'), f('gs_fumo'));
  solta(ex.queixas);
  return out.join(' ');
}
/** Releitura do seguimento: reconhece as respostas da gestante no texto da consulta anterior (grava em r). */
function gsLer(T: string, r: Record<string, string>): void {
  let i = T.indexOf('gestação atual: ');
  const segs: string[] = [];
  while (i >= 0) { const s = T.slice(i + 16, i + 6000); if (!/^(orientar|1º)/.test(s)) segs.push(s.split(/antecedentes|queixas referidas/)[0]); i = T.indexOf('gestação atual: ', i + 16); }
  if (!segs.length) return;
  const S = segs.join(' . ').replace(/\([^)]*\)/g, '').replace(/ +([.;,])/g, '$1');
  const maior = <P extends [string, ...(string | undefined)[]]>(pares: P[]): P | undefined => pares.sort((a, b) => b[0].length - a[0].length).find((p) => S.includes(p[0]));
  [GS_FRASE, GS_FRASE_EXTRA].forEach((m) => Object.keys(m).forEach((id) => { const p = maior(Object.keys(m[id]).map((o) => [m[id][o].toLowerCase(), o])); if (p) r[id] = p[1]; }));
  { const m = S.match(/diagnóstico da gravidez por ([^.;]*)/); if (m) { const v = GS_DIAG.filter((x) => m[1].includes(x[1].toLowerCase())).map((x) => x[0]); if (v.length) r['gs_diag'] = v.join('|'); } }
  const nv: [string, string | undefined, string | undefined][] = [];
  [undefined, 'Não', 'Às vezes', 'Quase todos os dias', 'Todos os dias, o tempo todo'].forEach((n?: string) => [undefined, 'Não', 'Menos de 3 vezes por semana', 'Todos os dias', 'Várias vezes ao dia'].forEach((v?: string) => { const t = gsNauseaVomito(n, v); if (t) nv.push([t, n, v]); }));
  const p = maior(nv); if (p) { if (p[1]) r['gs_nauseas'] = p[1]; if (p[2]) r['gs_vomitos'] = p[2]; }
  (S.match(/(?:^|[.;] *)(?:refere|nega) [^.;]*/g) || []).forEach((c) => {
    const k = /^[.; ]*refere /.test(c) ? 1 : 0;
    Object.keys(GS_RN).forEach((id) => { const q = Object.keys(GS_RN[id]).filter((o) => GS_RN[id][o][0] === k).sort((a, b) => GS_RN[id][b][1].length - GS_RN[id][a][1].length).find((o) => c.includes(GS_RN[id][o][1].toLowerCase())); if (q) r[id] = q; });
  });
}
const GS_SN = ['Não', 'Sim'], GS_SPN = ['Sim', 'Parcialmente', 'Não'];
/* [id, pergunta, rótulo no texto, opções, subtítulo, rótulo da lista] */
const GS: PerguntaGestante[] = [
  ['gs_diag', 'Diagnóstico de Gravidez:', 'x', ['Teste Rápido', 'BhCG', 'USG'], 'Sintomas na gestação'],
  ['gs_descob', 'Como você se sentiu ao saber da gravidez?', 'Ao descobrir a gravidez, sentiu-se', ['Felicidade', 'Surpresa', 'Preocupação', 'Medo', 'Tristeza', 'Sentimentos mistos']],
  ['gs_sentir', 'De modo geral, como você tem se sentido?', 'Como se sente desde o início da gestação', ['Muito bem, sem queixas', 'Bem, mas com alguns incômodos', 'Muito incomodada com os sintomas']],
  ['gs_nauseas', 'Você tem sentido enjoo ou náusea?', 'Náuseas ou enjoos', ['Não', 'Às vezes', 'Quase todos os dias', 'Todos os dias, o tempo todo']],
  ['gs_vomitos', 'Você tem vomitado?', 'Vômitos', ['Não', 'Menos de 3 vezes por semana', 'Todos os dias', 'Várias vezes ao dia']],
  ['gs_dor', 'Você tem sentido dor na barriga ou cólicas?', 'Dor abdominal ou cólicas', ['Não', 'Leve, que passa sozinha', 'Moderada, que incomoda', 'Forte, que me impede de fazer as coisas']],
  ['gs_sangra', 'Você notou algum sangramento vaginal desde que engravidou?', 'Sangramento vaginal nesta gestação', ['Não', 'Sim, leve', 'Sim, moderado/forte']],
  ['gs_corrim', 'Você notou corrimento vaginal com cheiro forte, coceira ou cor diferente?', 'Corrimento vaginal diferente do habitual', GS_SN],
  ['gs_disuria', 'Você tem sentido dor ou ardência ao urinar?', 'Ardência ou dor ao urinar', GS_SN],
  ['gs_dispar', 'Você sente dor ou desconforto durante as relações sexuais?', 'Dor ou desconforto na relação sexual', ['Não', 'Sim', 'Não se aplica']],
  ['gs_febre', 'Você teve febre (acima de 37,8°C) ou calafrios?', 'Febre ou calafrios', GS_SN],
  ['gs_tontura', 'Você tem sentido tonturas ou já chegou a desmaiar?', 'Tontura ou desmaio', ['Não sinto nada', 'Sinto tonturas leves', 'Sinto tonturas frequentes', 'Já desmaiei']],
  ['gs_apoio', 'Conta com apoio familiar ou de alguém próximo durante a gestação?', 'Apoio familiar ou de alguém próximo', GS_SPN, 'Apoio'],
  ['gs_dific', 'Está enfrentando dificuldades financeiras, familiares ou de moradia que possam prejudicar o acompanhamento da gestação?', 'Dificuldades financeiras, familiares ou de moradia', GS_SN],
  ['gs_anemia', 'Tem histórico de anemia ou recebeu transfusão sanguínea?', 'Histórico de anemia ou transfusão sanguínea', ['Não', 'Sim, anemia', 'Sim, transfusão', 'Ambos'], 'Histórico de saúde'],
  ['gs_trombo', 'Tem histórico de trombose, embolia ou problema de coagulação?', 'Histórico de trombose, embolia ou problema de coagulação', ['Não', 'Sim', 'Não sabe informar']],
  ['gs_problema', 'Apresenta algum problema de saúde que considera importante relatar?', 'Problema de saúde importante a relatar', GS_SN, null, 'Qual problema de saúde (campo aberto, um por linha)'],
  ['gs_medcont', 'Fazia uso contínuo de medicamentos antes da gravidez?', 'Uso contínuo de medicamentos antes da gravidez', GS_SN, 'Medicamentos e alergias', 'Quais medicamentos (um por linha)'],
  ['gs_manteve', 'Após descobrir a gravidez, manteve os medicamentos que utilizava anteriormente?', 'Manteve os medicamentos após descobrir a gravidez', ['Não', 'Sim, todos', 'Sim, alguns', 'Suspendeu por conta própria']],
  ['gs_orienta', 'Recebeu orientação profissional sobre os medicamentos que pode ou não utilizar durante a gestação?', 'Orientação profissional sobre medicamentos na gestação', ['Sim', 'Não', 'Parcialmente']],
  ['gs_alerg', 'Apresenta alergia a medicamentos?', 'Alergia a medicamentos', GS_SN, null, 'Quais alergias (uma por linha)'],
  ['gs_apetite', 'Como está seu apetite durante a gestação?', 'Apetite', ['Preservado', 'Aumentado', 'Diminuído', 'Ausente'], 'Alimentos, hidratação, hábitos e atividade física'],
  ['gs_alimenta', 'Você tem conseguido comer normalmente?', 'x', ['Sim', 'Estou com dificuldade para comer', 'Não consigo comer nada']],
  ['gs_aversao', 'Você tem sentido aversão ou desejo forte por algum alimento?', 'x', ['Não', 'Aversão a alguns alimentos', 'Desejo forte por algum alimento', 'Ambos']],
  ['gs_restr', 'Apresenta alguma restrição alimentar ou dificuldade para consumir determinados alimentos?', 'Restrição ou dificuldade alimentar', GS_SN, null, 'Quais restrições ou dificuldades (uma por linha)'],
  ['gs_alcool', 'Consome bebidas alcoólicas?', 'Consumo de bebidas alcoólicas', ['Não', 'Sim, antes da gravidez', 'Sim, durante a gravidez']],
  ['gs_fumo', 'É fumante ou convive com fumantes?', 'Tabagismo', ['Não', 'Sim, fuma', 'Sim, exposição passiva']],
];
/* itens do perfil de diabetes reaproveitados (mesma lógica): 41-43, 47-52, 53 e 54 */
const GS_ALIM = ['gs_apetite', 'gs_alimenta', 'gs_aversao', 'gs_restr', 'refeicoes', 'refeic_local', 'consumo', 'carbo', 'mac_prot', 'suplementos', 'hidrica', 'gs_alcool', 'gs_fumo', 'exercicio', 'exerc_freq'];
const GS_QUEIX = ['queixas', 'queixas_relatos'];
const GS_REUSO = [['', GS_ALIM.filter((x) => !/^gs_/.test(x))], ['Queixas e relatos', GS_QUEIX]];

export { GS_FRASE, GS_RN, GS_FRASE_EXTRA, gsNauseaVomito, GS_DIAG, gsDiag, gsTexto, gsLer, GS_SN, GS_SPN, GS, GS_ALIM, GS_QUEIX, GS_REUSO };
