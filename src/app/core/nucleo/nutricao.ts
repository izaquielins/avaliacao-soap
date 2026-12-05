// @ts-nocheck
/* Nutrição (APS): perguntas do Subjetivo e do Objetivo, cálculos e textos.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { D, I, M, N, NOTE, S, SEP, T } from './esquema-construtores';
import { isNutAPS } from './esquema-regras';
import { fmtNum } from './util';

/* ===== Nutrição (APS): perguntas do Subjetivo e do Objetivo ===== */
const NUT_SECS = ['nutsub', 'nutobj'];
const _nlc = (s) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : '');
const _nl = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0] || '');
const _nv = (d, id) => (Array.isArray(d[id]) ? d[id] : String(d[id] || '').split('|')).filter(Boolean);
const _nsn = ['Não', 'Sim'];
const NUT_SUB = [
  { id: 'ns_motivo', q: 'Qual o principal motivo da consulta nutricional?', k: 'S', o: ['Emagrecimento', 'Ganho de peso', 'Controle de doenças crônicas', 'Melhora da qualidade alimentar', 'Reeducação alimentar', 'Ganho de massa muscular', 'Redução de gordura corporal', 'Deficiência nutricional', 'Sintomas gastrointestinais', 'Encaminhamento médico', 'Outros'], head: 'Motivo da consulta e expectativa', ch: 0, f: (d) => 'motivo da consulta nutricional: ' + _nlc(d.ns_motivo) + (d.ns_motivo === 'Outros' && d.ns_motivo_txt ? ' (' + d.ns_motivo_txt.trim() + ')' : ''), extra: { id: 'ns_motivo_txt', label: 'Outros (especifique)', w: 'xl' } },
  { id: 'ns_espera', q: 'O que espera alcançar com o acompanhamento nutricional?', k: 'M', o: ['Melhorar a saúde', 'Reduzir o peso', 'Melhorar exames laboratoriais', 'Controlar glicemia', 'Controlar colesterol e triglicerídeos', 'Melhorar funcionamento intestinal', 'Melhorar disposição', 'Melhorar composição corporal', 'Outros'], ch: 0, f: (d) => 'espera alcançar com o acompanhamento: ' + _nl(_nv(d, 'ns_espera').map(_nlc)) },
  { id: 'ns_queixas', q: 'Apresenta alguma queixa ou sintoma atualmente?', k: 'M', excl: 'Nega queixas', o: ['Cefaleia', 'Tontura', 'Astenia/fraqueza', 'Fadiga', 'Insônia', 'Sonolência', 'Palpitação', 'Dispneia', 'Edema', 'Câimbras', 'Formigamento', 'Dor articular', 'Dor abdominal', 'Azia', 'Refluxo', 'Náuseas', 'Vômitos', 'Distensão abdominal', 'Flatulência', 'Constipação', 'Diarreia', 'Queda de cabelo', 'Unhas frágeis', 'Pele ressecada', 'Alteração do paladar', 'Outros', 'Nega queixas'], head: 'Queixas e manifestações clínicas', ch: 1, f: (d) => { const l = _nv(d, 'ns_queixas'); return l.includes('Nega queixas') ? 'nega queixas ou sintomas atualmente' : 'refere ' + _nl(l.map(_nlc)); } },
  { id: 'ns_q_ini', q: 'Quando os sintomas começaram?', k: 'T', w: 'xl', ph: 'Ex.: há 2 semanas', sint: true, ch: 1, f: (d) => (d.ns_q_ini ? 'sintomas com início ' + d.ns_q_ini.trim().replace(/\.$/, '') : '') },
  { id: 'ns_q_freq', q: 'São frequentes?', k: 'S', o: _nsn, sint: true, ch: 1, f: (d) => (d.ns_q_freq === 'Sim' ? 'de caráter frequente' : 'não frequentes') },
  { id: 'ns_q_int', q: 'Qual a intensidade?', k: 'S', o: ['Leve', 'Moderada', 'Intensa'], sint: true, ch: 1, f: (d) => 'de intensidade ' + _nlc(d.ns_q_int) },
  { id: 'ns_q_rel', q: 'Apresentam relação com algum alimento?', k: 'S', o: _nsn, sint: true, ch: 1, f: (d) => (d.ns_q_rel === 'Sim' ? 'com relação a algum alimento' : 'sem relação com alimentos') },
  { id: 'ns_q_interf', q: 'Interferem na alimentação?', k: 'S', o: _nsn, sint: true, ch: 1, f: (d) => (d.ns_q_interf === 'Sim' ? 'interferindo na alimentação' : 'sem interferir na alimentação') },
  { id: 'ns_q_proc', q: 'Já procurou atendimento?', k: 'S', o: _nsn, sint: true, ch: 1, f: (d) => (d.ns_q_proc === 'Sim' ? 'já procurou atendimento' : 'ainda não procurou atendimento') },
  { id: 'ns_apetite', q: 'Como considera seu apetite atualmente?', k: 'S', o: ['Preservado', 'Aumentado', 'Diminuído', 'Ausente', 'Oscilante'], head: 'Apetite e comportamento alimentar', ch: 2, f: (d) => 'apetite ' + _nlc(d.ns_apetite) },
  { id: 'ns_comport', q: 'Como costuma se comportar durante as refeições?', k: 'M', o: ['Alimenta-se normalmente', 'Come em excesso', 'Come rapidamente', 'Come lentamente', 'Pula refeições', 'Belisca frequentemente', 'Come por ansiedade', 'Come por tristeza', 'Come por estresse', 'Come sem perceber a quantidade', 'Apresenta compulsão alimentar', 'Tem pouco interesse pela alimentação'], ch: 2, f: (d) => 'nas refeições, ' + _nl(_nv(d, 'ns_comport').map(_nlc)) },
  { id: 'ns_fome', q: 'Costuma sentir fome entre as refeições?', k: 'S', o: ['Nunca', 'Raramente', 'Às vezes', 'Frequentemente'], ch: 2, f: (d) => 'sente fome entre as refeições: ' + _nlc(d.ns_fome) },
  { id: 'ns_semfome', q: 'Costuma comer mesmo sem sentir fome?', k: 'S', o: ['Não', 'Sim, por ansiedade', 'Sim, por hábito', 'Sim, por disponibilidade de alimentos', 'Outros motivos'], ch: 2, f: (d) => (d.ns_semfome === 'Não' ? 'não come sem sentir fome' : 'come sem sentir fome (' + _nlc(d.ns_semfome.replace(/^Sim, /, '')) + ')') },
  { id: 'ns_tela', q: 'Costuma comer assistindo televisão ou utilizando celular/computador?', k: 'S', o: ['Nunca', 'Às vezes', 'Frequentemente', 'Sempre'], ch: 2, f: (d) => 'come em frente a telas: ' + _nlc(d.ns_tela) },
  { id: 'ns_evita', q: 'Existem alimentos que não gosta ou evita consumir?', k: 'S', o: _nsn, head: 'Preferências, restrições e aversões alimentares', extra: { id: 'ns_evita_txt', label: 'Quais alimentos?', w: 'xl' }, ch: 3, f: (d) => (d.ns_evita === 'Sim' ? 'evita ou não gosta de alguns alimentos' + (d.ns_evita_txt ? ' (' + d.ns_evita_txt.trim().replace(/\.$/, '') + ')' : '') : 'não evita alimentos específicos') },
  { id: 'ns_nconsegue', q: 'Existe algum alimento que não consegue consumir devido a desconforto ou sintomas?', k: 'S', o: ['Não', 'Sim, por intolerância', 'Sim, por alergia', 'Sim, por dificuldade de mastigação', 'Sim, por dificuldade de deglutição', 'Sim, por outros motivos'], ch: 3, f: (d) => (d.ns_nconsegue === 'Não' ? 'sem alimentos que não consiga consumir por desconforto ou sintomas' : 'não consegue consumir algum alimento ' + _nlc(d.ns_nconsegue.replace(/^Sim, /, ''))) },
  { id: 'ns_restr', q: 'Possui alguma restrição alimentar?', k: 'M', excl: 'Não', o: ['Não', 'Vegetariana', 'Vegana', 'Sem lactose', 'Sem glúten', 'Baixo carboidrato', 'Restrição por doença', 'Restrição religiosa', 'Outras'], ch: 3, f: (d) => (_nv(d, 'ns_restr').includes('Não') ? 'sem restrições alimentares' : 'restrição alimentar: ' + _nl(_nv(d, 'ns_restr').map(_nlc))) },
  { id: 'ns_doces', q: 'Qual sua relação com o consumo de alimentos doces?', k: 'S', o: ['Não gosta', 'Consome raramente', 'Consome moderadamente', 'Consome diariamente', 'Apresenta dificuldade para controlar o consumo'], ch: 3, f: (d) => 'em relação aos doces: ' + _nlc(d.ns_doces) },
  { id: 'ns_digest', q: 'Como considera sua digestão?', k: 'S', o: ['Normal', 'Lenta', 'Difícil', 'Apresenta desconforto após refeições'], head: 'Funcionamento gastrointestinal', ch: 4, f: (d) => 'digestão: ' + _nlc(d.ns_digest) },
  { id: 'ns_intest', q: 'Como funciona seu intestino?', k: 'S', o: ['Evacuação diária', 'A cada dois dias', 'A cada três dias ou mais', 'Mais de uma evacuação ao dia', 'Irregular'], ch: 4, f: (d) => 'intestino com padrão de ' + _nlc(d.ns_intest) },
  { id: 'ns_bristol', q: 'Qual a consistência habitual das fezes?', k: 'S', o: ['Bristol 1 – bolinhas endurecidas', 'Bristol 2 – formato de salsicha, irregular', 'Bristol 3 – salsicha com rachaduras', 'Bristol 4 – lisa e macia', 'Bristol 5 – fragmentos macios', 'Bristol 6 – pastosa', 'Bristol 7 – líquida', 'Não sabe informar'], ch: 4, f: (d) => (d.ns_bristol === 'Não sabe informar' ? 'não sabe informar a consistência das fezes' : 'fezes ' + d.ns_bristol.replace(/ – /, ' (') + ')') },
  { id: 'ns_desc', q: 'Apresenta algum desconforto intestinal?', k: 'M', excl: 'Nega alterações', o: ['Constipação', 'Diarreia', 'Gases', 'Distensão abdominal', 'Dor abdominal', 'Muco nas fezes', 'Sangue nas fezes', 'Nega alterações'], ch: 4, f: (d) => (_nv(d, 'ns_desc').includes('Nega alterações') ? 'nega desconforto intestinal' : 'refere ' + _nl(_nv(d, 'ns_desc').map(_nlc))) },
  { id: 'ns_sono', q: 'Como considera a qualidade do sono?', k: 'S', o: ['Boa', 'Regular', 'Ruim'], head: 'Sono, atividade física e rotina', ch: 5, f: (d) => 'qualidade do sono ' + _nlc(d.ns_sono) },
  { id: 'ns_sono_h', q: 'Quantas horas costuma dormir por noite?', k: 'N', unit: 'horas', ch: 5, f: (d) => 'dorme cerca de ' + d.ns_sono_h + ' horas por noite' },
  { id: 'ns_sono_d', q: 'Apresenta dificuldades para dormir?', k: 'M', excl: 'Não', o: ['Não', 'Demora para adormecer', 'Acorda várias vezes', 'Acorda muito cedo', 'Sono não reparador', 'Sonolência durante o dia'], ch: 5, f: (d) => (_nv(d, 'ns_sono_d').includes('Não') ? 'sem dificuldades para dormir' : 'dificuldades para dormir: ' + _nl(_nv(d, 'ns_sono_d').map(_nlc))) },
  { id: 'ns_af', q: 'Pratica atividade física?', k: 'M', excl: 'Não', o: ['Não', 'Caminhada', 'Musculação', 'Corrida', 'Ciclismo', 'Dança', 'Esportes', 'Outras modalidades'], ch: 5, f: (d) => (_nv(d, 'ns_af').includes('Não') ? 'não pratica atividade física' : 'pratica ' + _nl(_nv(d, 'ns_af').map(_nlc))) },
  { id: 'ns_af_det', q: 'Se pratica: frequência, duração e intensidade', k: 'N', unit: 'vezes/semana', label: 'Frequência semanal', hide: (d) => !_nv(d, 'ns_af').length || _nv(d, 'ns_af').includes('Não'), also: [{ k: 'N', id: 'ns_af_dur', label: 'Duração média', unit: 'min' }, { k: 'S', id: 'ns_af_int', label: 'Intensidade', o: ['Leve', 'Moderada', 'Intensa'] }], ch: 5, f: (d) => [d.ns_af_det ? d.ns_af_det + 'x por semana' : '', d.ns_af_dur ? d.ns_af_dur + ' min por sessão' : '', d.ns_af_int ? 'intensidade ' + _nlc(d.ns_af_int) : ''].filter(Boolean).join(', ') },
  { id: 'ns_rotina', q: 'Como é sua rotina diária?', k: 'S', o: ['Predominantemente sentado', 'Em pé por longos períodos', 'Caminha frequentemente', 'Realiza trabalho físico intenso', 'Alterna períodos sentado e em movimento'], ch: 5, f: (d) => 'rotina diária: ' + _nlc(d.ns_rotina) },
  { id: 'ns_agua', q: 'Qual a quantidade aproximada de água ingerida diariamente?', k: 'S', o: ['Menos de 500 ml', '500 ml a 1 litro', '1 a 1,5 litro', '1,5 a 2 litros', 'Mais de 2 litros'], head: 'Hidratação e hábitos', ch: 6, f: (d) => 'ingestão hídrica de ' + _nlc(d.ns_agua) + ' por dia' },
  { id: 'ns_alcool', q: 'Consome bebidas alcoólicas?', k: 'S', o: ['Não', 'Sim, ocasionalmente', 'Sim, semanalmente', 'Sim, diariamente'], ch: 6, f: (d) => (d.ns_alcool === 'Não' ? 'não consome bebidas alcoólicas' : 'consome bebidas alcoólicas ' + _nlc(d.ns_alcool.replace(/^Sim, /, ''))) },
  { id: 'ns_fumo', q: 'Fuma ou utiliza produtos derivados do tabaco?', k: 'S', o: ['Não', 'Ex-tabagista', 'Sim, atualmente'], ch: 6, f: (d) => ({ 'Não': 'não fuma', 'Ex-tabagista': 'é ex-tabagista', 'Sim, atualmente': 'é tabagista atualmente' }[d.ns_fumo]) },
  { id: 'ns_acucar', q: 'Consome refrigerantes, sucos industrializados ou bebidas açucaradas?', k: 'S', o: ['Nunca', 'Raramente', 'Algumas vezes por semana', 'Diariamente'], ch: 6, f: (d) => 'consumo de bebidas açucaradas: ' + _nlc(d.ns_acucar) },
];
const NUT_CH = ['Motivo e expectativa', 'Queixas', 'Apetite e comportamento alimentar', 'Preferências e restrições alimentares', 'Funcionamento gastrointestinal', 'Sono, atividade física e rotina', 'Hidratação e hábitos'];
const NUT_REFEI = [['cafe', 'Café da manhã'], ['lanche1', 'Lanche da manhã'], ['almoco', 'Almoço'], ['lanche2', 'Lanche da tarde'], ['jantar', 'Jantar'], ['ceia', 'Ceia']];
const NUT_PREP = ['Cozido', 'Assado', 'Frito', 'Grelhado', 'Cru', 'Outros'];
const NUT_LOCAL = ['Casa', 'Trabalho', 'Restaurante', 'Outros'];
const NUT_COMPL = [['nr_habitual', 'A alimentação registrada representa um dia habitual?', 'S'], ['nr_omitida', 'Houve alguma refeição omitida?', 'S'], ['nr_fds', 'O que costuma mudar nos finais de semana?', 'T'], ['nr_feriado', 'O que costuma mudar em feriados?', 'T'], ['nr_dific', 'Existem dificuldades para manter uma alimentação regular?', 'T'], ['nr_prepara', 'Quem prepara as refeições?', 'T']];
function nutSubjTexto(d) {
  const out = [];
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const chs = NUT_CH.map(() => []);
  let sint = [];
  NUT_SUB.forEach((x) => { if (!d[x.id] || (Array.isArray(d[x.id]) && !d[x.id].length)) return; const t = x.f(d); if (!t) return; if (x.sint) sint.push(t); else chs[x.ch].push(t); });
  if (sint.length && (!_nv(d, 'ns_queixas').includes('Nega queixas'))) chs[1].push(sint.join(', '));
  chs.forEach((a) => { if (a.length) out.push(cap(a.join('; ')) + '.'); });
  const rec = NUT_REFEI.map(([k, nome]) => { const p = [d['nr_' + k + '_alim'] ? d['nr_' + k + '_alim'].trim().replace(/[.;]+$/, '') : '', d['nr_' + k + '_qtd'] ? d['nr_' + k + '_qtd'].trim() : '', d['nr_' + k + '_prep'] ? _nlc(d['nr_' + k + '_prep']) : '', d['nr_' + k + '_local'] ? 'em ' + _nlc(d['nr_' + k + '_local']) : '', d['nr_' + k + '_beb'] ? 'bebida: ' + d['nr_' + k + '_beb'].trim() : '', d['nr_' + k + '_obs'] ? d['nr_' + k + '_obs'].trim() : ''].filter(Boolean); const h = d['nr_' + k + '_hora'] ? ' (' + d['nr_' + k + '_hora'].trim() + ')' : ''; return p.length || h ? nome.toLowerCase() + h + (p.length ? ': ' + p.join(', ') : '') : ''; }).filter(Boolean);
  const cp = [d.nr_habitual ? (d.nr_habitual === 'Sim' ? 'registro representa um dia habitual' : 'registro não representa um dia habitual') : '', d.nr_omitida ? (d.nr_omitida === 'Sim' ? 'houve refeição omitida' : 'sem refeição omitida') : '', d.nr_fds ? 'nos finais de semana: ' + d.nr_fds.trim() : '', d.nr_feriado ? 'em feriados: ' + d.nr_feriado.trim() : '', d.nr_dific ? 'dificuldades para manter alimentação regular: ' + d.nr_dific.trim() : '', d.nr_prepara ? 'quem prepara as refeições: ' + d.nr_prepara.trim() : ''].filter(Boolean);
  if (rec.length || cp.length) out.push('Recordatório alimentar de 24 horas' + (rec.length ? ' — ' + rec.join('; ') : '') + '.' + (cp.length ? ' ' + cap(cp.join('; ')) + '.' : ''));
  return out;
}
const NUT_OBJ_FIS = [
  ['no_geral', 'Estado geral', ['Bom', 'Regular', 'Comprometido'], (v) => 'estado geral ' + _nlc(v)],
  ['no_hidrat', 'Estado de hidratação', ['Hidratado', 'Desidratado', 'Suspeita de desidratação'], (v) => _nlc(v)],
  ['no_pele', 'Pele', ['Íntegra', 'Ressecada', 'Descamação', 'Lesões', 'Equimoses', 'Cicatrizes', 'Outras alterações'], (v) => 'pele ' + _nlc(v)],
  ['no_conj', 'Conjuntivas', ['Normocoradas', 'Hipocoradas', 'Ictéricas'], (v) => 'conjuntivas ' + _nlc(v)],
  ['no_oral', 'Cavidade oral', ['Sem alterações aparentes', 'Alterações dentárias', 'Ausência de dentes', 'Uso de prótese', 'Lesões orais', 'Halitose', 'Outras alterações'], (v) => 'cavidade oral: ' + _nlc(v), true],
  ['no_mastig', 'Mastigação', ['Preservada', 'Dificultada', 'Ausente/incapaz de mastigar adequadamente'], (v) => 'mastigação ' + _nlc(v)],
  ['no_degl', 'Deglutição', ['Preservada', 'Dificultada', 'Dor ao engolir', 'Engasgos frequentes'], (v) => 'deglutição: ' + _nlc(v)],
  ['no_edema', 'Edema', ['Ausente', 'Presente em membros inferiores', 'Presente em membros superiores', 'Generalizado'], (v) => (v === 'Ausente' ? 'sem edema' : 'edema ' + _nlc(v.replace(/^Presente /, 'presente ')))],
  ['nu_massa', 'Massa muscular', ['Preservada', 'Reduzida', 'Suspeita de redução'], (v) => 'massa muscular ' + _nlc(v)],
  ['nu_forca', 'Força muscular', ['Preservada', 'Reduzida', 'Não avaliada'], (v) => 'força muscular ' + _nlc(v)],
];
const NUT_EXAMES = [
  ['Glicemia e controle glicêmico', [['ne_glic', 'Glicemia de jejum', 'mg/dL'], ['ne_hba1c', 'Hemoglobina glicada', '%']]],
  ['Perfil lipídico', [['ne_ct', 'Colesterol total', 'mg/dL'], ['ne_hdl', 'HDL', 'mg/dL'], ['ne_ldl', 'LDL', 'mg/dL'], ['ne_tg', 'Triglicerídeos', 'mg/dL']]],
  ['Função renal', [['ne_creat', 'Creatinina', 'mg/dL'], ['ne_tfg', 'TFG estimada', 'mL/min/1,73 m²'], ['ne_ureia', 'Ureia', 'mg/dL']]],
  ['Hematológico', [['ne_hb', 'Hemoglobina', 'g/dL'], ['ne_ferr', 'Ferritina', 'ng/mL']]],
  ['Vitaminas', [['ne_b12', 'Vitamina B12', 'pg/mL'], ['ne_vitd', 'Vitamina D', 'ng/mL']]],
  ['Tireoide', [['ne_tsh', 'TSH', 'mUI/L'], ['ne_t4l', 'T4 livre', 'ng/dL']]],
];
function nutCalc(d, r) {
  const n = (x) => { const v = parseFloat(String(x || '').replace(',', '.')); return isFinite(v) ? v : NaN; };
  r.nu_imc = ''; r.nu_var = ''; r.nu_rca = ''; r.notes.nuImc = ''; r.notes.nuVar = ''; r.notes.nuRca = '';
  if (!isNutAPS(d)) return;
  const p = n(d.nu_peso), a = n(d.nu_altura), idade = parseInt(r.idade, 10);
  if (p > 0 && a >= 50 && a <= 250) {
    const imc = p / Math.pow(a / 100, 2); r.nu_imc = fmtNum(imc, 1);
    let cls;
    if (idade >= 60) cls = imc < 22 ? 'Baixo peso' : imc <= 27 ? 'Eutrofia' : 'Sobrepeso';
    else cls = imc < 18.5 ? 'Baixo peso' : imc < 25 ? 'Eutrofia' : imc < 30 ? 'Sobrepeso' : imc < 35 ? 'Obesidade grau I' : imc < 40 ? 'Obesidade grau II' : 'Obesidade grau III';
    r.notes.nuImc = cls + (idade >= 60 ? ' (Lipschitz, idoso)' : idade < 19 ? ' — adulto; para menores de 19 anos use as curvas específicas' : ' (OMS)');
  }
  const pa = n(d.nu_peso_ant);
  if (p > 0 && pa > 0) { const v = (p - pa) / pa * 100; r.nu_var = fmtNum(v, 1); r.notes.nuVar = (v < 0 ? 'Perda' : v > 0 ? 'Ganho' : 'Sem variação') + (v ? ' de ' + fmtNum(Math.abs(v), 1) + '% em relação ao peso anterior' : '') + (Math.abs(v) >= 5 ? ' — variação ≥ 5%, clinicamente relevante' : '') + '.'; }
  const ca = n(d.nu_ca);
  if (ca > 0 && a > 0) { const q = ca / a; r.nu_rca = fmtNum(q, 2); r.notes.nuRca = q >= 0.5 ? 'Relação cintura/altura ≥ 0,5: risco metabólico aumentado.' : 'Relação cintura/altura < 0,5: sem risco metabólico aumentado.'; }
}
function nutObjTexto(d, c) {
  const out = [];
  const num = (id, rot, unit) => (d[id] ? rot + ': ' + String(d[id]).trim() + (unit ? ' ' + unit : '') : '');
  const a = [num('nu_peso', 'Peso', 'kg'), d.nu_altura ? 'Altura: ' + String(d.nu_altura).trim() + ' cm' : '', c.nu_imc ? 'IMC: ' + c.nu_imc + ' kg/m²' + (c.notes.nuImc ? ' (' + c.notes.nuImc.replace(/ \((OMS|Lipschitz, idoso)\)$/, '').replace(/ — .*$/, '').toLowerCase() + ')' : '') : '', num('nu_peso_hab', 'Peso habitual', 'kg'), num('nu_peso_ant', 'Peso anterior', 'kg') + (d.nu_peso_ant && d.nu_data_pes ? ' (' + d.nu_data_pes + ')' : ''), c.nu_var ? 'Variação ponderal: ' + c.nu_var + '%' : '', num('nu_ca', 'Circunferência abdominal', 'cm'), c.nu_rca ? 'Relação cintura/altura: ' + c.nu_rca : '', num('nu_cb', 'Circunferência braquial', 'cm'), num('nu_cp', 'Circunferência da panturrilha', 'cm'), num('nu_prega', 'Prega cutânea tricipital', 'mm'), num('nu_gord', 'Percentual de gordura', '%'), num('nu_mm_kg', 'Massa muscular (medida)', 'kg')].filter(Boolean);
  if (a.length) out.push(a.join('. ') + '.');
  const v = [d.nu_pas && d.nu_pad ? 'Pressão arterial: ' + d.nu_pas + '/' + d.nu_pad + ' mmHg' : '', num('nu_fc', 'Frequência cardíaca', 'bpm'), d.nu_gli ? 'Glicemia capilar: ' + d.nu_gli + ' mg/dL' + (d.nu_gli_cond ? ' (' + _nlc(d.nu_gli_cond) + ')' : '') : '', d.nu_aferic ? 'Aferição em ' + d.nu_aferic.trim() : ''].filter(Boolean);
  if (v.length) out.push(v.join('. ') + '.');
  if (d.nu_ex_tem === 'Não') out.push('Exames laboratoriais recentes não apresentados.');
  else if (d.nu_ex_tem === 'Sim') {
    const e = []; NUT_EXAMES.forEach(([, l]) => l.forEach(([id, nm, u]) => { if (d[id]) e.push(nm + ' ' + String(d[id]).trim() + ' ' + u); }));
    if (d.ne_hemo) e.push('hemograma: ' + d.ne_hemo.trim()); if (d.ne_out) e.push(d.ne_out.trim());
    out.push('Exames laboratoriais' + (d.ne_data ? ' (' + d.ne_data + ')' : '') + (e.length ? ': ' + e.join('; ') : ' registrados') + '.');
  }
  const f = NUT_OBJ_FIS.map(([id, , , fn, multi]) => (d[id] ? fn(d[id]) : '')).filter(Boolean);
  if (d.no_edema && d.no_edema !== 'Ausente' && d.no_edema_det) f.push('edema: ' + d.no_edema_det.trim());
  if (f.length) out.push('Exame físico nutricional: ' + f.join('; ') + '.');
  return out;
}
function nutModelo() {
  let n = 0; const fx = (x) => { x.fixo = true; return x; };
  const parte = (x) => (x.k === 'S' ? S(x.id, x.o) : x.k === 'M' ? M(x.id, x.o, x.excl ? { excl: x.excl } : {}) : x.k === 'N' ? N(x.id, { unit: x.unit, w: 'xs', label: x.label }) : T(x.id, { w: x.w || 'xl', ph: x.ph, label: x.label }));
  const sub = [];
  NUT_SUB.forEach((x) => {
    const parts = [parte(x)]; if (x.extra) parts.push(T(x.extra.id, { w: 'xl', label: x.extra.label })); (x.also || []).forEach((y) => parts.push(parte(y)));
    const it = fx(I(String(++n), x.q, ...parts)); if (x.head) it.head = x.head;
    if (x.sint) it.hideIf = (d) => !_nv(d, 'ns_queixas').length || _nv(d, 'ns_queixas').includes('Nega queixas'); if (x.hide) it.hideIf = x.hide;
    sub.push(it);
  });
  NUT_REFEI.forEach(([k, nome], i) => {
    const it = fx(I(String(++n), 'Recordatório 24 h — ' + nome, T('nr_' + k + '_hora', { w: 'sm', label: 'Horário', ph: 'hh:mm' }), T('nr_' + k + '_alim', { w: 'xl', label: 'Alimento consumido' }), T('nr_' + k + '_qtd', { w: 'xl', label: 'Quantidade (medida caseira, g ou ml)' }), SEP('Forma de preparo'), S('nr_' + k + '_prep', NUT_PREP), SEP('Local'), S('nr_' + k + '_local', NUT_LOCAL), T('nr_' + k + '_beb', { w: 'xl', label: 'Bebida consumida' }), T('nr_' + k + '_obs', { w: 'xl', label: 'Observações' })));
    if (i === 0) it.head = 'Recordatório alimentar de 24 horas';
    sub.push(it);
  });
  NUT_COMPL.forEach(([id, q, k]) => sub.push(fx(I(String(++n), q, k === 'S' ? S(id, _nsn) : T(id, { w: 'xl' })))));
  let m = 0; const obj = [];
  const add = (q, head, ...parts) => { const it = fx(I(String(++m), q, ...parts)); if (head) it.head = head; obj.push(it); return it; };
  add('Peso atual', 'Antropometria', N('nu_peso', { unit: 'kg' }));
  add('Altura', null, N('nu_altura', { unit: 'cm' }));
  add('IMC', null, N('nu_imc', { unit: 'kg/m²', auto: true }), NOTE('nuImc'));
  add('Peso habitual', null, N('nu_peso_hab', { unit: 'kg' }));
  add('Peso anterior', null, N('nu_peso_ant', { unit: 'kg' }), D('nu_data_pes', { label: 'Data da última pesagem' }));
  add('Variação percentual de peso', null, N('nu_var', { unit: '%', auto: true }), NOTE('nuVar'));
  add('Circunferência abdominal', null, N('nu_ca', { unit: 'cm' }));
  add('Relação cintura/altura', null, N('nu_rca', { auto: true }), NOTE('nuRca'));
  add('Circunferência braquial', null, N('nu_cb', { unit: 'cm' }));
  add('Circunferência da panturrilha', null, N('nu_cp', { unit: 'cm' }));
  add('Prega cutânea tricipital', null, N('nu_prega', { unit: 'mm' }));
  add('Percentual de gordura (se disponível)', null, N('nu_gord', { unit: '%' }));
  add('Massa muscular medida (se disponível)', null, N('nu_mm_kg', { unit: 'kg' }));
  add('Pressão arterial (PA)', 'Sinais vitais e parâmetros clínicos', N('nu_pas', { w: 'xs' }), SEP('X'), N('nu_pad', { unit: 'mmHg', w: 'xs' }));
  add('Frequência cardíaca', null, N('nu_fc', { unit: 'bpm' }));
  add('Glicemia capilar', null, N('nu_gli', { unit: 'mg/dL' }), S('nu_gli_cond', ['Jejum', 'Pós-prandial', 'Casual']));
  add('Data e horário da aferição', null, T('nu_aferic', { w: 'md', ph: 'dd/mm/aaaa hh:mm' }));
  add('Possui exames laboratoriais recentes?', 'Exames bioquímicos', S('nu_ex_tem', _nsn));
  const ex = obj[obj.length - 1];
  const oc = (it) => { it.hideIf = (d) => d.nu_ex_tem !== 'Sim'; return it; };
  oc(add('Data de realização dos exames', null, D('ne_data', { label: 'Data' })));
  NUT_EXAMES.forEach(([tit, l]) => oc(add(tit, null, ...l.map(([id, nm, u]) => N(id, { label: nm, unit: u })))));
  oc(add('Hemograma e outros exames', null, T('ne_hemo', { w: 'xl', label: 'Hemograma (resultado)' }), T('ne_out', { w: 'xl', label: 'Outros' })));
  NUT_OBJ_FIS.forEach(([id, q, o], i) => { const parts = [S(id, o)]; if (id === 'no_edema') parts.push(T('no_edema_det', { w: 'xl', label: 'Se presente: graduação e localização' })); add(q, i === 0 ? 'Exame físico nutricional' : null, ...parts); });
  return { sub, obj };
}

export { NUT_SECS, _nlc, _nl, _nv, _nsn, NUT_SUB, NUT_CH, NUT_REFEI, NUT_PREP, NUT_LOCAL, NUT_COMPL, nutSubjTexto, NUT_OBJ_FIS, NUT_EXAMES, nutCalc, nutObjTexto, nutModelo };
