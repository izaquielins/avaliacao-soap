// @ts-nocheck
/* Núcleo clínico do SOAPP, portado de referencia/avaliacao-soap-original.html.
   Funções puras (sem DOM). Correções em relação ao original marcadas com "SOAPP v1:". */
/* ====================================================================
   NÚCLEO: esquema do questionário, cálculos automáticos e gerador de PDF
   (sem dependências externas: funciona offline)
   ==================================================================== */

/* ---------- construtores do esquema ---------- */
const OL = (a) => a.map(([v, label]) => ({ v, label }));
const S = (id, opts, o) => Object.assign({ t: 'single', id, opts }, o);
const M = (id, opts, o) => Object.assign({ t: 'multi', id, opts }, o);
const T = (id, o) => Object.assign({ t: 'text', id }, o);
const N = (id, o) => Object.assign({ t: 'num', id }, o);
const D = (id, o) => Object.assign({ t: 'date', id }, o);
const NOTE = (key) => ({ t: 'note', key });
const SEP = (text) => ({ t: 'sep', text });
const I = (n, label, ...parts) => ({ n, label, parts });
const G = (title, opts, icon) => ({ title, opts, icon });
const TC_LISTS_GS = [];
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
/* texto corrido da gestação (e frases usadas na releitura do seguimento) */
const GS_FRASE = {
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
const GS_RN = {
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
const GS_FRASE_EXTRA = { gs_dispar: { 'Não se aplica': 'a avaliação de dor na relação sexual não se aplica' }, gs_trombo: { 'Não sabe informar': 'não sabe informar sobre histórico de trombose, embolia ou distúrbio de coagulação' } };
function gsNauseaVomito(n, v) {
  const vom = { 'Menos de 3 vezes por semana': 'vômitos menos de 3 vezes por semana', 'Todos os dias': 'vômitos todos os dias', 'Várias vezes ao dia': 'vômitos várias vezes ao dia' };
  const nau = { 'Às vezes': 'às vezes apresenta náuseas e enjoos', 'Quase todos os dias': 'apresenta náuseas e enjoos quase todos os dias', 'Todos os dias, o tempo todo': 'apresenta náuseas e enjoos todos os dias, o tempo todo' };
  if (n === 'Não') return v === 'Não' ? 'nega náuseas, enjoos e vômitos' : 'nega náuseas e enjoos' + (v ? ', mas apresenta ' + vom[v] : '');
  if (n) return nau[n] + (v === 'Não' ? ', sem vômitos' : v ? ', com ' + vom[v] : '');
  return !v ? '' : v === 'Não' ? 'nega vômitos' : 'apresenta ' + vom[v];
}
const GS_DIAG = [['Teste Rápido', 'teste rápido de gravidez'], ['BhCG', 'BhCG'], ['USG', 'USG']];
function gsDiag(v) {
  const l = GS_DIAG.filter((x) => (Array.isArray(v) ? v : String(v || '').split('|')).includes(x[0])).map((x) => x[1]);
  return l.length ? 'diagnóstico da gravidez por ' + (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]) : '';
}
function gsTexto(d, extra) {
  const lista = (id) => { const l = /^Sim/.test(d[id] || '') && Array.isArray(d[id + '_lista']) ? d[id + '_lista'].map((x) => (x || '').trim().replace(/[.;]+$/, '')).filter(Boolean) : []; return l.length ? ' (' + l.join(', ') + ')' : ''; };
  const f = (id) => (d[id] ? ((GS_FRASE[id] || {})[d[id]] || (GS_FRASE_EXTRA[id] || {})[d[id]] || '') + (GS_FRASE[id] ? lista(id) : '') : '');
  const junta = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + (a.some((x) => / e |,/.test(x)) ? ', além de ' : ' e ') + a[a.length - 1] : a[0]);
  const out = [], frase = (...p) => { const t = p.filter(Boolean).join('; '); if (t) out.push(t.charAt(0).toUpperCase() + t.slice(1) + '.'); };
  const rn = (ids) => [1, 0].forEach((k) => { const a = ids.map((id) => { const x = d[id] && GS_RN[id][d[id]]; return x && x[0] === k ? x[1] + lista(id) : ''; }).filter(Boolean); if (a.length) frase((k ? 'refere ' : 'nega ') + junta(a)); });
  const ex = extra || {}, solta = (t) => { if (t && t.trim()) out.push(t.trim()); };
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
function gsLer(T, r) {
  let i = T.indexOf('gestação atual: ');
  const segs = [];
  while (i >= 0) { const s = T.slice(i + 16, i + 6000); if (!/^(orientar|1º)/.test(s)) segs.push(s.split(/antecedentes|queixas referidas/)[0]); i = T.indexOf('gestação atual: ', i + 16); }
  if (!segs.length) return;
  const S = segs.join(' . ').replace(/\([^)]*\)/g, '').replace(/ +([.;,])/g, '$1');
  const maior = (pares) => pares.sort((a, b) => b[0].length - a[0].length).find((p) => S.includes(p[0]));
  [GS_FRASE, GS_FRASE_EXTRA].forEach((m) => Object.keys(m).forEach((id) => { const p = maior(Object.keys(m[id]).map((o) => [m[id][o].toLowerCase(), o])); if (p) r[id] = p[1]; }));
  { const m = S.match(/diagnóstico da gravidez por ([^.;]*)/); if (m) { const v = GS_DIAG.filter((x) => m[1].includes(x[1].toLowerCase())).map((x) => x[0]); if (v.length) r.gs_diag = v.join('|'); } }
  const nv = [];
  [undefined, 'Não', 'Às vezes', 'Quase todos os dias', 'Todos os dias, o tempo todo'].forEach((n) => [undefined, 'Não', 'Menos de 3 vezes por semana', 'Todos os dias', 'Várias vezes ao dia'].forEach((v) => { const t = gsNauseaVomito(n, v); if (t) nv.push([t, n, v]); }));
  const p = maior(nv); if (p) { if (p[1]) r.gs_nauseas = p[1]; if (p[2]) r.gs_vomitos = p[2]; }
  (S.match(/(?:^|[.;] *)(?:refere|nega) [^.;]*/g) || []).forEach((c) => {
    const k = /^[.; ]*refere /.test(c) ? 1 : 0;
    Object.keys(GS_RN).forEach((id) => { const q = Object.keys(GS_RN[id]).filter((o) => GS_RN[id][o][0] === k).sort((a, b) => GS_RN[id][b][1].length - GS_RN[id][a][1].length).find((o) => c.includes(GS_RN[id][o][1].toLowerCase())); if (q) r[id] = q; });
  });
}
const GS_SN = ['Não', 'Sim'], GS_SPN = ['Sim', 'Parcialmente', 'Não'];
/* [id, pergunta, rótulo no texto, opções, subtítulo, rótulo da lista] */
const GS = [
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
const gsReuso = (id) => { for (const s of SECTIONS) { if (s.id === 'gestsub') continue; const it = s.items.find((x) => (x.parts.find((p) => p.id) || {}).id === id); if (it) return it; } return null; };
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

const LABS = [
  { id: 'lab_glic', name: 'Glicose em Jejum', unit: 'mg/dL', nar: 'glicose em jejum' },
  { id: 'lab_hba1c', name: 'Hemoglobina Glicada (HbA1c)', unit: '%', nar: 'HbA1c' },
  { id: 'colest', name: 'Colesterol Total', unit: 'mg/dL', nar: 'colesterol total' },
  { id: 'lab_hdl', name: 'Colesterol HDL', unit: 'mg/dL', nar: 'HDL' },
  { id: 'lab_ldl', name: 'Colesterol LDL', unit: 'mg/dL', nar: 'LDL' },
  { id: 'lab_trig', name: 'Triglicerídeos', unit: 'mg/dL', nar: 'triglicerídeos' },
  { id: 'creat', name: 'Creatinina', unit: 'mg/dL', nar: 'creatinina' },
  { id: 'tfg', name: 'TFG Estimada', unit: 'mL/min/1,73 m²', nar: 'TFG estimada' },
  { id: 'lab_ureia', name: 'Ureia', unit: 'mg/dL', nar: 'ureia' },
  { id: 'lab_urico', name: 'Ácido Úrico', unit: 'mg/dL', nar: 'ácido úrico' },
  { id: 'lab_tgo', name: 'TGO (AST)', unit: 'U/L', nar: 'TGO (AST)' },
  { id: 'lab_tgp', name: 'TGP (ALT)', unit: 'U/L', nar: 'TGP (ALT)' },
  { id: 'lab_hem', name: 'Hemácias', unit: 'milhões/mm³', nar: 'hemácias' },
  { id: 'lab_hb', name: 'Hemoglobina', unit: 'g/dL', nar: 'hemoglobina' },
  { id: 'lab_ht', name: 'Hematócrito', unit: '%', nar: 'hematócrito' },
  { id: 'lab_vcm', name: 'VCM', unit: 'fL', nar: 'VCM' },
  { id: 'lab_hcm', name: 'H.C.M', unit: 'pg', nar: 'HCM' },
  { id: 'lab_chcm', name: 'C.H.C.M', unit: 'g/dL', nar: 'CHCM' },
  { id: 'lab_rdw', name: 'R.D.W', unit: '%', nar: 'RDW' },
  { id: 'lab_leuc', name: 'Leucócitos', unit: '/mm³', nar: 'leucócitos' },
  { id: 'lab_seg', name: 'Segmentados', unit: '%', abs: true, nar: 'segmentados' },
  { id: 'lab_eos', name: 'Eosinófilos', unit: '%', abs: true, nar: 'eosinófilos' },
  { id: 'lab_bas', name: 'Basófilos', unit: '%', abs: true, nar: 'basófilos' },
  { id: 'lab_linf', name: 'Linfócitos Típicos', unit: '%', abs: true, nar: 'linfócitos típicos' },
  { id: 'lab_linfrel', name: 'Linfócitos Relativos', unit: '%', nar: 'linfócitos relativos' },
  { id: 'lab_mono', name: 'Monócitos', unit: '%', abs: true, nar: 'monócitos' },
  { id: 'lab_plaq', name: 'Plaquetas', unit: '/mm³', nar: 'plaquetas' },
  { id: 'lab_tsh', name: 'TSH', unit: 'µUI/mL', nar: 'TSH' },
  { id: 'lab_ferr', name: 'Ferritina', unit: 'ng/mL', nar: 'ferritina' },
  { id: 'lab_vitd', name: 'Vitamina D (25-OH)', unit: 'ng/mL', nar: 'vitamina D (25-OH)' },
  { id: 'lab_b12', name: 'Vitamina B12', unit: 'pg/mL', nar: 'vitamina B12' },
  { id: 'lab_k', name: 'Potássio', unit: 'mEq/L', nar: 'potássio' },
  { id: 'lab_na', name: 'Sódio', unit: 'mEq/L', nar: 'sódio' },
  { id: 'lab_rac', name: 'Relação Albumina/Creatinina Urinária', unit: 'mg/g', nar: 'relação albumina/creatinina urinária' },
];
const labDateId = (l) => l.dateId || l.id + '_d';
const URINA = [
  { id: 'u_ph', label: 'pH' }, { id: 'u_dens', label: 'Densidade' }, { id: 'u_hb', label: 'Hemoglobina' },
  { id: 'u_prot', label: 'Proteína' }, { id: 'u_glic', label: 'Glicose' }, { id: 'u_cet', label: 'Corpos cetônicos' },
  { id: 'u_uro', label: 'Urobilinogênio' }, { id: 'u_bili', label: 'Bilirrubina' }, { id: 'u_nit', label: 'Nitrito' },
  { id: 'u_est', label: 'Esterase leucocitária' }, { id: 'u_bact', label: 'Bactérias' },
];
const MY = (id, o) => T(id, Object.assign({ my: true, w: 'sm', ph: 'mm/aaaa' }, o));
const ROT = [
  { id: 'rot_ecg', name: 'Eletrocardiograma (ECG)', lab: [] },
  { id: 'rot_creat', name: 'Creatinina / TFG', lab: ['creat', 'tfg'] },
  { id: 'rot_k', name: 'Potássio', lab: ['lab_k'] },
  { id: 'rot_urina', name: 'Urina tipo I', lab: URINA.map((u) => u.id) },
  { id: 'rot_rac', name: 'Relação albumina/creatinina urinária', lab: ['lab_rac'] },
];
const CB_OPTS = [
  { v: 'Mulher: Sem alerta (≥ 23,0 cm)', label: 'Sem Alerta (≥ 23,0 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Alerta (< 23,0 cm)', label: 'Alerta (< 23,0 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem alerta (≥ 23,2 cm)', label: 'Sem Alerta (≥ 23,2 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Alerta (< 23,2 cm)', label: 'Alerta (< 23,2 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const CP_OPTS = [
  { v: 'Mulher: Sem alerta (≥ 33 cm)', label: 'Sem Alerta (≥ 33 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Alerta (< 33 cm)', label: 'Alerta (< 33 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem alerta (≥ 34 cm)', label: 'Sem Alerta (≥ 34 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Alerta (< 34 cm)', label: 'Alerta (< 34 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const CP_IDOSO = ['Sem alerta (≥ 31 cm)', 'Alerta importante (< 31 cm)'];
const CA_OPTS = [
  { v: 'Mulher: Sem risco aumentado (< 80 cm)', label: 'Sem risco aumentado (< 80 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Risco elevado (≥ 80 cm)', label: 'Risco elevado (≥ 80 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Mulher: Risco muito elevado (≥ 88 cm)', label: 'Risco muito elevado (≥ 88 cm)', gen: 'Feminino', pre: 'Mulher: ' },
  { v: 'Homem: Sem risco aumentado (< 94 cm)', label: 'Sem risco aumentado (< 94 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Risco elevado (≥ 94 cm)', label: 'Risco elevado (≥ 94 cm)', gen: 'Masculino', pre: 'Homem: ' },
  { v: 'Homem: Risco muito elevado (≥ 102 cm)', label: 'Risco muito elevado (≥ 102 cm)', gen: 'Masculino', pre: 'Homem: ' }
];
const PE_RISCO = ['0 — Sem neuropatia nem doença arterial', '1 — Neuropatia ou doença arterial', '2 — Combinação de neuropatia, doença arterial ou deformidade', '3 — Úlcera ou amputação prévia'];
const PHQ = OL([['Nenhuma (0)', 'Nenhum dia (0)'], ['Vários dias (1)', 'Vários dias (1)'], ['Mais da metade dos dias (2)', 'Mais da metade dos dias (2)'], ['Quase todos os dias (3)', 'Quase todos os dias (3)']]);
const SN = ['Não', 'Sim'];
const NS = ['Sim', 'Não'];


/* ====================================================================
   CATÁLOGO DE SINALIZAÇÕES DE CONTINUIDADE
   Cada sinalização: texto-chave (aparece no Plano da 1ª consulta), perguntas
   que ela reabre na consulta de seguimento (ids dos campos) e a regra que
   diz se ela está ativa nas respostas atuais (retorna detalhe ou null).
   ==================================================================== */
const _A = (v) => (Array.isArray(v) ? v : (v ? [v] : []));
const _has = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
const _lc = (x) => String(x).toLowerCase();
const _clean = (x) => String(x).replace(/[();]/g, ',').replace(/\s+/g, ' ').trim();
const _sh = (g) => (g || []).map((x) => _clean(String(x).replace(/^[^:]+:\s*/, ''))).filter(Boolean);
const SIG = [
  { label: 'PA fora da meta nas últimas consultas', items: ['pa_meta', 'pa_domic'], on: (d) => (d.has && d.has !== 'Não' && paBad(d.pa_meta)) ? (/^Quase/.test(d.pa_meta) ? 'quase sempre alta' : 'às vezes alta') : null },
  { label: 'Sem automonitorização da PA em casa', items: ['pa_domic'], on: (d) => (d.has && d.has !== 'Não' && domBad(d.pa_domic)) ? (/^Sim, mas/.test(d.pa_domic) ? 'só quando se sente mal' : /^Não tenho/.test(d.pa_domic) ? 'sem aparelho' : 'sem domínio ou confiança no aparelho') : null },
  { label: 'Insulina com dificuldade de manejo', items: ['insulina', 'orient_ins', 'quem_apl', 'rodizio'], on: (d) => { if (!isSim(d.insulina)) return null; const x = []; if (/^Sim, mas/.test(d.insulina)) x.push('falta dias'); if (orientBad(d.orient_ins)) x.push('dúvidas na técnica de aplicação'); if (rodBad(d.rodizio)) x.push('sem rodízio regular'); return x.length ? x.join(', ') : null; } },
  { label: 'Sem glicemia capilar em domicílio', items: ['glic_dom'], on: (d) => (d.dia && d.dia !== 'Não' && glicBad(d.glic_dom)) ? (/^Tenho/.test(d.glic_dom) ? 'tem aparelho, mas não usa' : 'sem aparelho') : null },
  { label: 'HbA1c acima de 7%', items: ['hba1c', 'lab_hba1c'], on: (d) => (labSt(d.hba1c) === 'pos' || toNum(d.lab_hba1c) > 7) ? (toNum(d.lab_hba1c) > 7 ? d.lab_hba1c + '%' : '') : null },
  { label: 'Perfil lipídico alterado', items: ['trig', 'hdl', 'colest_h', 'estatina'], on: (d) => { const x = []; if (labSt(d.trig) === 'pos') x.push('triglicerídeos'); if (labSt(d.hdl) === 'pos') x.push('HDL baixo'); if (labSt(d.colest_h) === 'pos') x.push('colesterol total'); return x.length ? x.join(', ') + (statBad(d.estatina) ? ', sem uso regular de estatina' : '') : null; } },
  { label: 'Baixa compreensão das DCNT', items: ['compreensao'], on: (d) => compBad(d.compreensao) ? '' : null },
  { label: 'Esquecimento de medicamentos', items: ['esquece', 'dif_fin'], on: (d) => esqBad(d.esquece) ? esqShort(d.esquece) : null },
  { label: 'Dificuldade financeira para medicamentos', items: ['dif_fin'], on: (d) => finBad(d.dif_fin) ? '' : null },
  { label: 'Automedicação, chás ou fitoterápicos', items: ['automed', 'automed_lista'], on: (d) => isSim(d.automed) ? _sh(_A(d.automed_lista)).slice(0, 4).join(', ') : null },
  { label: 'Hipoglicemia recente', items: ['hipo', 'hipo_freq', 'hipo_perc'], on: (d) => (d.hipo && d.hipo !== 'Não') ? (/grave/.test(d.hipo) ? 'grave' : 'leve') : null },
  { label: 'Descompensação aguda no último ano', items: ['descomp'], on: (d) => isSim(d.descomp) ? (/mais de uma/.test(d.descomp) ? 'mais de uma vez' : 'uma vez') : null },
  { label: 'Rastreio de retinopatia pendente', items: ['fundo', 'fundo_ano', 'fundo_res'], on: (d) => { if (!(d.dia && d.dia !== 'Não')) return null; if (d.fundo_res === 'Com retinopatia') return 'com retinopatia'; return (d.fundo === 'Nunca fez' || d.fundo === 'Há mais de 12 meses') ? _lc(d.fundo) : null; } },
  { label: 'Rastreio de depressão positivo (PHQ-2)', items: ['phq1', 'phq2'], on: (d, c) => (c && c.phq >= 3) ? 'PHQ-2 de ' + c.phq : null },
  { label: 'Alteração do estado emocional', items: ['emocional'], on: (d) => { const x = _A(d.emocional).filter((v) => /Ansioso|Angustiado|Choroso|Confuso/.test(v)); return x.length ? x.map(_lc).join(', ') : null; } },
  { label: 'Alteração de orientação ou cognição', items: ['orientacao', 'deficit', 'memoria'], on: (d) => { const x = []; if (/Confuso|Prejudicada/.test(_A(d.orientacao).join())) x.push('orientação'); if (/^Relatado/.test(d.deficit || '')) x.push('déficit cognitivo'); if (d.memoria === 'Prejudicada') x.push('memória'); return x.length ? x.join(', ') : null; } },
  { label: 'Dependência para atividades', items: ['dependencia'], on: (d) => (d.dependencia && d.dependencia !== 'Independente') ? _lc(d.dependencia) : null },
  { label: 'Higiene regular ou ruim', items: ['higiene'], on: (d) => (d.higiene === 'Regular' || d.higiene === 'Ruim') ? _lc(d.higiene) : null },
  { label: 'Comunicação prejudicada', items: ['comunicacao'], on: (d) => (d.comunicacao && d.comunicacao !== 'Sim') ? (d.comunicacao === 'Prejudicada' ? 'muito prejudicada' : 'alguma dificuldade') : null },
  { label: 'Alteração visual', items: ['visual'], on: (d) => { const x = _A(d.visual).filter((v) => !/^(Íntegra|Uso de lente)/.test(v)); return x.length ? x.map(_lc).join(', ') : null; } },
  { label: 'Alteração auditiva', items: ['audicao'], on: (d) => { const x = _A(d.audicao).filter((v) => !/^Preservada/.test(v)); return x.length ? x.map(_lc).join(', ') : null; } },
  { label: 'Alteração de paladar ou hálito', items: ['paladar', 'halitose'], on: (d) => { const x = []; if (d.paladar && d.paladar !== 'Preservado') x.push('paladar ' + _lc(d.paladar.replace(/ \(.*\)/, ''))); if (d.halitose === 'Presente' || d.halitose === 'Ocasional') x.push('halitose ' + _lc(d.halitose)); return x.length ? x.join(', ') : null; } },
  { label: 'Dor referida ou observada', items: ['dor', 'dor_escala'], on: (d) => (d.dor && d.dor !== 'Sem Dor') ? (_has(d.dor_escala) ? 'intensidade ' + d.dor_escala + '/10' : '') : null },
  { label: 'Uso de sedativos', items: ['sedativos'], on: (d) => isSim(d.sedativos) ? (/conta própria/.test(d.sedativos) ? 'por conta própria' : 'com receita') : null },
  { label: 'Alteração do sono', items: ['sono', 'sono_alt', 'sono_horas'], on: (d) => { const x = _A(d.sono).filter((v) => v !== 'Adequado'); return x.length ? x.map(_lc).join(', ') : null; } },
  { label: 'Exercício físico insuficiente', items: ['exercicio', 'exerc_freq'], on: (d) => { if (d.exercicio === 'Não') return 'não pratica'; const f = toNum(d.exerc_freq); return (isSim(d.exercicio) && f >= 0 && f < 3) ? (f === 1 ? '1 dia' : f + ' dias') + ' por semana' : null; } },
  { label: 'Ingestão hídrica baixa', items: ['hidrica'], on: (d) => { const h = toNum(d.hidrica); return (h > 0 && h < 1.5) ? String(d.hidrica).replace('.', ',') + ' L por dia' : null; } },
  { label: 'Limitação física, alteração de força ou dor ao movimento', items: ['limitacao', 'forca', 'dor_mov'], on: (d) => { const x = []; if (isSim(d.limitacao)) x.push(/grave/.test(d.limitacao) ? 'limitação física grave' : 'limitação física'); if (d.forca && d.forca !== 'Normotonia') x.push(_lc(d.forca)); if (d.dor_mov === 'Sim') x.push('dor ao movimento'); return x.length ? x.join(', ') : null; } },
  { label: 'Refeições irregulares', items: ['refeicoes', 'refeic_local'], on: (d) => { const n = _A(d.refeicoes).length; return (n > 0 && n < 3) ? n + (n === 1 ? ' refeição' : ' refeições') + ' por dia' : null; } },
  { label: 'Consumo alimentar de risco', items: ['consumo', 'carbo', 'mac_prot', 'mac_carb', 'mac_veg'], on: (d) => { const x = []; if (/processados|ultraprocessados/.test(_A(d.consumo).join())) x.push(_lc(_A(d.consumo).filter((v) => /processados/.test(v)).join(' e '))); if (d.carbo === 'Simples') x.push('carboidratos simples'); return x.length ? x.join(', ') : null; } },
  { label: 'Uso de suplementos', items: ['suplementos', 'suplem_lista'], on: (d) => isSim(d.suplementos) ? _sh(_A(d.suplem_lista)).slice(0, 4).join(', ') : null },
  { label: 'Queixas referidas', items: ['queixas', 'dispneia', 'formig', 'queixas_lista', 'queixas_relatos'], on: (d) => { const x = _sh(_A(d.queixas).filter((v) => !/Nenhuma queixa/.test(v))).concat(_sh(_A(d.queixas_lista))); return x.length ? x.slice(0, 6).map(_lc).join(', ') : ((d.queixas_relatos || '').trim() ? 'relato registrado' : null); } },
  { label: 'Excesso de peso ou obesidade', items: ['peso', 'altura', 'imc', 'imc30'], on: (d, c) => (d.gestante !== 'Sim' && c && toNum(c.imc) >= 25) ? 'IMC de ' + c.imc : null },
  { label: 'Circunferência abdominal elevada', items: ['ca', 'ca_risco', 'rca', 'rca_cls'], on: (d, c) => (c && c.ca_elev === 'Sim') ? d.ca + ' cm' : null },
  { label: 'Alerta de circunferência do braço ou da panturrilha', items: ['cb', 'cp', 'cb_risco', 'cp_risco', 'cp_idoso'], on: (d, c) => (c && /Alerta/.test((c.cb_risco || '') + (c.cp_risco || '') + (c.cp_idoso || ''))) ? 'CB ' + (d.cb || '-') + ' cm, CP ' + (d.cp || '-') + ' cm' : null },
  { label: 'PA elevada na consulta', items: ['pa_s', 'pa_d'], on: (d) => (toNum(d.pa_s) >= 140 || toNum(d.pa_d) >= 90) /* SOAPP v1: mesmo corte da Avaliação (≥ 140 x 90) */ ? d.pa_s + ' x ' + d.pa_d + ' mmHg' : null },
  { label: 'Glicemia capilar elevada', items: ['glicemia', 'glic_tipo'], on: (d) => { const g = toNum(d.glicemia); return (g >= 180 || (d.glic_tipo === 'Jejum' && g > 130)) ? d.glicemia + ' mg/dL' : null; } },
  { label: 'SpO₂ abaixo de 95% ou frequência cardíaca alterada', items: ['spo2', 'fc'], on: (d) => { const x = []; if (toNum(d.spo2) > 0 && toNum(d.spo2) < 95) x.push('SpO₂ ' + d.spo2 + '%'); const f = toNum(d.fc); if (f > 0 && (f < 50 || f > 100)) x.push('FC ' + d.fc + ' bpm'); return x.length ? x.join(', ') : null; } },
  { label: 'Exames laboratoriais alterados', items: ['lab_glic', 'colest', 'lab_hdl', 'lab_ldl', 'lab_trig', 'creat', 'tfg', 'lab_k', 'lab_rac'], on: (d) => { const x = []; if (toNum(d.lab_glic) >= 126) x.push('glicose'); if (toNum(d.colest) > 200) x.push('colesterol total'); if (toNum(d.lab_ldl) > 130) x.push('LDL'); if (toNum(d.lab_trig) > 150) x.push('triglicerídeos'); if (toNum(d.tfg) > 0 && toNum(d.tfg) < 60) x.push('TFG reduzida'); if (toNum(d.lab_rac) >= 30) x.push('albuminúria'); const k = toNum(d.lab_k); if (k > 0 && (k < 3.5 || k > 5.0)) x.push('potássio'); return x.length ? x.join(', ') : null; } },
  { label: 'Exames de rotina em atraso', items: ['rot_ecg', 'rot_ecg_nunca', 'rot_creat', 'rot_creat_nunca', 'rot_k', 'rot_k_nunca', 'rot_urina', 'rot_urina_nunca', 'rot_rac', 'rot_rac_nunca'], on: (d) => { const x = []; [['ecg', 'ECG'], ['creat', 'creatinina'], ['k', 'potássio'], ['urina', 'urina tipo I'], ['rac', 'albumina/creatinina']].forEach(([k, n]) => { if (_has(d['rot_' + k + '_nunca'])) x.push(n + ' nunca realizado'); }); return x.length ? x.join(', ') : null; } },
  { label: 'Alteração no exame físico geral', items: ['olhos', 'conjuntivas', 'pele', 'perfusao', 'coloracao', 'turgor', 'edema', 'edema_cruz'], on: (d) => { const x = []; if (d.conjuntivas && d.conjuntivas !== 'Normocorada') x.push('conjuntivas ' + _lc(d.conjuntivas)); if (d.coloracao && d.coloracao !== 'Normocorada') x.push('pele ' + _lc(d.coloracao)); if (_A(d.pele).some((v) => v !== 'Íntegra')) x.push('lesões ou alterações de pele'); if (d.perfusao === 'Não') x.push('perfusão diminuída'); if (d.turgor === 'Não') x.push('turgor reduzido'); if (d.edema === 'Sim') x.push('edema de MMII'); return x.length ? x.join(', ') : null; } },
  { label: 'Alteração cardiovascular ao exame', items: ['cv_ip', 'cv_abaul', 'cv_ictus', 'cv_fremito', 'cv_ritmo', 'cv_rci', 'cv_bulhas', 'cv_hipo', 'cv_hiper', 'cv_tempos', 'cv_ra', 'cv_ra_tipo', 'cv_sopro', 'cv_sopro_foco', 'cv_sopro_fase', 'cv_sopro_int', 'cv_outros'], on: (d) => { const x = []; if (/^Irregular/.test(d.cv_ritmo || '')) x.push('ritmo irregular'); if (d.cv_sopro === 'Presentes') x.push('sopro'); if (_A(d.cv_bulhas).some((v) => v !== 'Normofonéticas (BNF)')) x.push('alteração de bulhas'); if (_A(d.cv_ip).some((v) => v !== 'Sem alterações')) x.push('inspeção ou palpação alterada'); if (d.cv_ra === 'c/RA') x.push('ruídos adventícios'); if ((d.cv_outros || '').trim()) x.push('outros achados'); return x.length ? x.join(', ') : null; } },
  { label: 'Alteração respiratória à ausculta', items: ['ar_mv', 'ar_loc', 'ar_loc_det', 'ar_ra', 'ar_ra_tipo', 'ar_outros'], on: (d) => { const x = []; if (d.ar_mv && d.ar_mv !== 'MV +') x.push(d.ar_mv); if (d.ar_ra === 'c/RA') x.push('ruídos adventícios'); if ((d.ar_outros || '').trim()) x.push('outros achados'); return x.length ? x.join(', ') : null; } },
  { label: 'Alteração no exame do abdome', items: ['abd_forma', 'abd_abaul', 'abd_abaul_loc', 'abd_cicatriz', 'abd_cicatriz_desc', 'abd_rha', 'abd_aus_outros', 'abd_perc', 'abd_perc_outro', 'abd_traube', 'abd_palp', 'abd_dor_loc', 'abd_massas', 'abd_massas_desc', 'abd_visc', 'abd_visc_desc', 'abd_hepat'], on: (d) => { const x = []; if (d.abd_massas === 'Presentes') x.push('massa'); if (d.abd_visc === 'Presentes') x.push('visceromegalia'); if (d.abd_palp === 'Dolorosa') x.push('dor à palpação'); if (d.abd_abaul === 'Presentes') x.push('abaulamento'); if (d.abd_rha && d.abd_rha !== 'Presentes') x.push('RHA ' + _lc(d.abd_rha)); return x.length ? x.join(', ') : null; } },
  { label: 'Pé diabético em risco', items: ['pes', 'meias', 'deform', 'monofil', 'vasc', 'pe_ult', 'pe_calc', 'pe_ulc', 'pe_risco'], on: (d, c) => { if (c && c.pe_risco && c.pe_risco[0] !== '0') return 'risco ' + c.pe_risco[0]; return (d.dia && d.dia !== 'Não' && (d.pe_ult === 'Nunca' || d.pe_ult === 'Há mais de 12 meses')) ? 'exame dos pés ' + _lc(d.pe_ult) : null; } },
  { label: 'Tabagismo', items: ['fumante'], on: (d) => d.fumante === 'Sim' ? '' : null },
  { label: 'Risco cardiovascular elevado', items: ['dcv', 'drc', 'dm_auto', 'risco_tab'], on: (d) => { const x = []; if (d.dcv === 'Sim') x.push('doença cardiovascular estabelecida'); if (d.drc === 'Sim') x.push('doença renal crônica'); if (/^(10|20|≥ 30)/.test(d.risco_tab || '')) x.push('risco em 10 anos ' + d.risco_tab); return x.length ? x.join(', ') : null; } },
  { label: 'Metas pactuadas a reavaliar', items: ['meta_pas', 'meta_pad', 'meta_hba1c', 'meta_peso', 'meta_ativ', 'metas_esc', 'metas_lista'], on: (d) => (['meta_pas', 'meta_hba1c', 'meta_peso', 'meta_ativ'].some((k) => _has(d[k])) || _A(d.metas_esc).length || _A(d.metas_lista).some((x) => (x || '').trim())) ? '' : null },
];
const PEND = SIG.map((x) => x.label);
function sigOn(sg, d, c) {
  const r = sg.on(d, c);
  if (r !== null && r !== undefined) return r;
  return _A(d.cont_manual).includes(sg.label) ? '' : null;
}
const META = [
  { label: "Medir a pressão arterial em casa e anotar os valores", sigs: ["Sem automonitorização da PA em casa"] },
  { label: "Manter a pressão arterial abaixo de 140/90 mmHg", sigs: ["PA fora da meta nas últimas consultas", "PA elevada na consulta"] },
  { label: "Fazer a glicemia capilar em casa e anotar os valores", sigs: ["Sem glicemia capilar em domicílio", "Glicemia capilar elevada"] },
  { label: "Levar o caderno de anotações (PA e glicemia) em todas as consultas", sigs: ["Sem automonitorização da PA em casa", "Sem glicemia capilar em domicílio"] },
  { label: "Reduzir a HbA1c para menos de 7% (meta individualizada com a equipe)", sigs: ["HbA1c acima de 7%"] },
  { label: "Tomar os remédios todos os dias, nos horários combinados", sigs: ["Esquecimento de medicamentos"] },
  { label: "Usar alarme, caixa organizadora ou ajuda de um familiar para não esquecer os remédios", sigs: ["Esquecimento de medicamentos"] },
  { label: "Retirar os medicamentos na Farmácia Popular ou na UBS e não deixar faltar", sigs: ["Dificuldade financeira para medicamentos"] },
  { label: "Não usar chás, ervas ou remédios por conta própria sem avisar a equipe", sigs: ["Automedicação, chás ou fitoterápicos"] },
  { label: "Aplicar a insulina com a técnica correta e fazer o rodízio dos locais", sigs: ["Insulina com dificuldade de manejo"] },
  { label: "Reconhecer os sinais de hipoglicemia e manter sempre algo doce por perto", sigs: ["Hipoglicemia recente"] },
  { label: "Tomar a estatina todos os dias e repetir o perfil lipídico no prazo combinado", sigs: ["Perfil lipídico alterado"] },
  { label: "Aprender sobre a minha doença: tirar dúvidas e participar do grupo educativo", sigs: ["Baixa compreensão das DCNT"] },
  { label: "Praticar atividade física pelo menos 150 minutos por semana (ex.: 30 minutos, 5 dias)", sigs: ["Exercício físico insuficiente", "Limitação física, alteração de força ou dor ao movimento"] },
  { label: "Reduzir o peso corporal gradualmente (meta definida com a equipe)", sigs: ["Excesso de peso ou obesidade"] },
  { label: "Reduzir a circunferência abdominal", sigs: ["Circunferência abdominal elevada"] },
  { label: "Reduzir o sal na comida e os alimentos industrializados", sigs: ["PA fora da meta nas últimas consultas", "PA elevada na consulta", "Consumo alimentar de risco"] },
  { label: "Reduzir ultraprocessados e açúcar (refrigerantes, biscoitos recheados, embutidos)", sigs: ["Consumo alimentar de risco", "Glicemia capilar elevada", "HbA1c acima de 7%"] },
  { label: "Trocar carboidratos refinados por integrais e comer mais frutas, verduras e legumes", sigs: ["Consumo alimentar de risco"] },
  { label: "Fazer pelo menos 3 refeições por dia, em horários regulares", sigs: ["Refeições irregulares"] },
  { label: "Beber líquidos sem açúcar na quantidade combinada com a equipe (cerca de 1,5 a 2 litros por dia)", sigs: ["Ingestão hídrica baixa"] },
  { label: "Parar de fumar com apoio da equipe ou do grupo de tabagismo", sigs: ["Tabagismo"] },
  { label: "Suspender ou reduzir suplementos sem indicação e avisar a equipe", sigs: ["Uso de suplementos"] },
  { label: "Cuidar dos pés todos os dias (higiene, hidratação, inspeção, calçados e meias adequados)", sigs: ["Pé diabético em risco"] },
  { label: "Dormir de 7 a 8 horas por noite, com horário regular", sigs: ["Alteração do sono"] },
  { label: "Não usar calmantes sem receita e conversar com a equipe sobre alternativas", sigs: ["Uso de sedativos"] },
  { label: "Participar de acompanhamento para a saúde emocional (psicologia, grupos, atividades coletivas)", sigs: ["Rastreio de depressão positivo (PHQ-2)", "Alteração do estado emocional"] },
  { label: "Contar com um familiar ou cuidador para apoiar o tratamento", sigs: ["Dependência para atividades", "Alteração de orientação ou cognição"] },
  { label: "Fazer a avaliação de visão e de audição", sigs: ["Alteração visual", "Alteração auditiva"] },
  { label: "Fazer o exame de fundo de olho todos os anos", sigs: ["Rastreio de retinopatia pendente"] },
  { label: "Fazer os exames de rotina solicitados (sangue, urina, eletrocardiograma)", sigs: ["Exames de rotina em atraso", "Exames laboratoriais alterados"] },
  { label: "Manter a higiene pessoal e a saúde bucal em dia", sigs: ["Higiene regular ou ruim", "Alteração de paladar ou hálito"] },
  { label: "Comparecer a todas as consultas e aos grupos de hipertensos e diabéticos", sigs: [] },
  { label: "Procurar a unidade de saúde nos sinais de alerta (dor no peito, falta de ar, fraqueza de um lado do corpo, glicemia muito alta ou muito baixa)", sigs: [] },
  { label: "Evitar bebida alcoólica ou reduzir ao mínimo", sigs: [] }
];
function metaMark(m, d, c) { return (m.sigs || []).map((l) => SIG.find((x) => x.label === l)).filter(Boolean).map((sg) => ({ sg, det: sg.on(d, c) })).filter((x) => x.det !== null && x.det !== undefined).map((x) => sigLine(x.sg.label, x.det)); }
const BEXCL = ['Metas pactuadas a reavaliar'];
const BOK = {"PA fora da meta nas últimas consultas": "PA dentro da meta", "Sem automonitorização da PA em casa": "automonitorização da PA em casa regular", "Insulina com dificuldade de manejo": "insulina usada com boa técnica", "Sem glicemia capilar em domicílio": "glicemia capilar domiciliar regular", "HbA1c acima de 7%": "HbA1c dentro da meta", "Perfil lipídico alterado": "perfil lipídico sem alteração", "Baixa compreensão das DCNT": "boa compreensão das DCNT", "Esquecimento de medicamentos": "sem esquecimento de medicamentos", "Dificuldade financeira para medicamentos": "sem dificuldade financeira para medicamentos", "Automedicação, chás ou fitoterápicos": "sem automedicação, chás ou fitoterápicos", "Hipoglicemia recente": "sem hipoglicemia", "Descompensação aguda no último ano": "sem descompensação aguda no último ano", "Rastreio de retinopatia pendente": "fundo de olho em dia", "Rastreio de depressão positivo (PHQ-2)": "rastreio de depressão negativo", "Alteração do estado emocional": "estado emocional estável", "Alteração de orientação ou cognição": "orientação e cognição preservadas", "Dependência para atividades": "independência para as atividades", "Higiene regular ou ruim": "boa higiene e aparência", "Comunicação prejudicada": "comunicação preservada", "Alteração visual": "visão preservada", "Alteração auditiva": "audição preservada", "Alteração de paladar ou hálito": "paladar e hálito normais", "Dor referida ou observada": "sem dor", "Uso de sedativos": "sem uso de sedativos", "Alteração do sono": "sono adequado", "Exercício físico insuficiente": "atividade física regular", "Ingestão hídrica baixa": "ingestão hídrica adequada", "Limitação física, alteração de força ou dor ao movimento": "sem limitação física ou dor ao movimento", "Refeições irregulares": "refeições regulares", "Consumo alimentar de risco": "alimentação adequada", "Uso de suplementos": "sem uso indevido de suplementos", "Queixas referidas": "sem queixas", "Excesso de peso ou obesidade": "peso adequado", "Circunferência abdominal elevada": "circunferência abdominal adequada", "Alerta de circunferência do braço ou da panturrilha": "circunferência do braço e da panturrilha adequadas", "PA elevada na consulta": "PA aferida dentro da meta", "Glicemia capilar elevada": "glicemia capilar dentro da meta", "SpO₂ abaixo de 95% ou frequência cardíaca alterada": "SpO₂ e frequência cardíaca adequadas", "Exames laboratoriais alterados": "exames laboratoriais dentro da meta", "Exames de rotina em atraso": "exames de rotina em dia", "Alteração no exame físico geral": "exame físico geral sem alterações", "Alteração cardiovascular ao exame": "exame cardiovascular sem alterações", "Alteração respiratória à ausculta": "ausculta respiratória sem alterações", "Alteração no exame do abdome": "exame do abdome sem alterações", "Pé diabético em risco": "pés sem risco", "Tabagismo": "não fumante", "Risco cardiovascular elevado": "risco cardiovascular não elevado"};
const okTxt = (lb) => BOK[lb] || ('sem ' + lb.toLowerCase());
function refStatus(d, c) { return SIG.filter((sg) => !BEXCL.includes(sg.label) && !(d.gestante === 'Sim' && sg.label === 'Excesso de peso ou obesidade')).map((sg) => { const r = sg.on(d, c); return (r !== null && r !== undefined) ? { sg, st: 'gap', det: r } : { sg, st: sigAnswered(sg, d) ? 'ok' : 'unk' }; }); }
function sigActive(d, c) { return SIG.map((sg) => ({ sg, det: sigOn(sg, d, c) })).filter((x) => x.det !== null); }
function sigAnswered(sg, d) { return sg.items.some((id) => !AUTO_IDS.includes(id) && _has(d[id])); }
function sigLine(label, det) { return label + (det ? ' (' + _clean(det) + ')' : ''); }
const SECTIONS = [
  /* =============== CADASTRO (só no PDF) =============== */
  {
    group: 'Cadastro', groupTitle: 'Identificação do paciente',
    groupNote: 'Nome completo e data de nascimento ficam só no PDF; o texto usa iniciais e idade.',
    id: 'cadastro', title: 'Nome e data de nascimento', nav: 'Paciente',
    items: [
      I('A', 'Nome completo', T('nome_completo', { title: true, w: 'xl', ph: 'Nome completo' })),
      I('B', 'Data de nascimento', D('dnasc', { birth: true })),
    ],
  },
  /* =============== SUBJETIVO =============== */
  {
    group: 'Subjetivo', groupTitle: 'Subjetivo — Identificação, Informações Sociais e Estado Geral de Saúde',
    id: 'ident', title: 'Identificação e informações sociais', nav: 'Identificação',
    items: [
      I('1', 'Nome (iniciais maiúsculas)', T('nome', { w: 'xl', ph: 'Ex.: I.L.S', initials: true })),
      I('11', 'Tipo de atendimento', S('motivo', ['Agendada', 'Espontânea', 'Busca Ativa'], { inline: true })),
      I('12', 'Forma de participação', S('tipo', ['Presencial', 'Visita Domiciliar', 'Chamada de Voz', 'Chamada de Vídeo', 'Através de Terceiros'])),
      I('2', 'Prontuário', T('pront', { w: 'md' })),
      I('6', 'Microárea', T('microarea', { w: 'sm' })),
      I('4', 'Idade (calculada pela data de nascimento)', N('idade', { unit: 'anos', auto: true })),
      I('7', 'Gênero', S('genero', ['Masculino', 'Feminino'], { inline: true })),
      I('7b', 'Estado civil', S('estcivil', ['Solteiro(a)', 'Casado(a)', 'União Estável', 'Divorciado(a)', 'Viúvo(a)'])),
      I('7c', 'Religião', S('religiao', ['Católica', 'Evangélica', 'Espírita', 'Matriz Africana', 'Nenhuma'])),
      I('5', 'Escolaridade', S('escolaridade', ['Analfabetismo', 'Ensino Fundamental Incompleto', 'Ensino Fundamental Completo', 'Ensino Médio Incompleto', 'Ensino Médio Completo', 'Ensino Superior'])),
      I('7a', 'Etnia', S('etnia', ['Branca', 'Parda', 'Preta', 'Indígena', 'Amarela'])),
      I('8', 'Emprego', S('emprego', ['Formal', 'Informal', 'Autônomo', 'Desempregado', 'Aposentado', 'Benefício'])),
      I('8a', 'Ocupação', T('ocupacao', { title: true, w: 'xl', ph: 'Ex.: Auxiliar administrativo', hint: 'Escreva a ocupação ou profissão.' })),
      I('8b', 'Situação de vulnerabilidade social', M('vulnerab', ['Não', 'PBF (Programa Bolsa Família)', 'BPC (Benefício de Prestação Continuada)'], { excl: 'Não' })),
      I('9', 'Horário de trabalho', S('horario', ['Diurno', 'Noturno', 'Misto'], { inline: true })),
      I('10', 'Reside - sozinho, cônjuge e c/ outras pessoas (informar a quantidade)', S('reside', ['Sozinho', 'Cônjuge', { v: 'c/ outras pessoas', label: 'c/ outras pessoas no total', sub: N('reside_n', { unit: 'pessoas', w: 'xs' }) }])),
      I('13', 'Pode contar c/ suporte familiar ou rede de apoio', S('suporte', NS)),
    ],
  },
  {
    group: 'Subjetivo', id: 'saude', title: 'Condições de saúde e tratamento', nav: 'Saúde e tratamento',
    items: [
      Object.assign(I('14', 'Diagnóstico de outras DCNT', M('dcnt_opts', ['Artrite / Reumatismo', 'Asma / Bronquite', 'Câncer', 'Depressão / Ansiedade / Tristeza profunda', 'Colesterol Alto / Dislipidemia', 'Problemas do Coração (Doença Arterial Coronariana)', 'Doença Renal Crônica (Problema nos Rins)', 'DPOC (Enfisema / Bronquite Crônica)', 'Hipotireoidismo (Tireoide preguiçosa)', 'Obesidade']), LIST('dcnt_lista', { label: 'Outras (uma doença por linha)', add: 'Adicionar doença', item: 'Doença' })), { desc: 'Marque todas as doenças crônicas que você tem diagnóstico. Não inclua Hipertensão nem Diabetes: elas são registradas em itens próprios.' }),
      I('15', 'Diagnóstico de Hipertensão Arterial Sistêmica (HAS)', S('has', ['Não', 'Sim, < 5 anos', 'Sim, > 5 anos'])),
      I('16', 'Nos últimos 6 meses sua pressão ficou controlada (abaixo de 140 X 90 mmHg)', S('pa_meta', ['Sim, sempre controlada', 'Às vezes fica alta', 'Quase sempre alta', 'Não sei / Não acompanhei'])),
      Object.assign(I('16b', 'Faz verificação da Pressão Arterial (PA) em Domicílio', S('pa_domic', ['Não tenho aparelho', 'Sim, meço regularmente (quase todos os dias)', 'Sim, mas só quando me sinto mal', 'Não sei usar / Não confio no aparelho'])), { desc: 'Você ou alguém da família mede sua pressão em casa com aparelho próprio?' }),
      I('17', 'Diagnóstico de Diabetes Mellitus (DIA)', S('dia', ['Não', 'Sim, < 10 anos', 'Sim, > 10 anos'])),
      I('18', 'Você está usando insulina atualmente?', S('insulina', ['Não uso insulina (insulino-independente)', 'Sim, todos os dias conforme prescrito', 'Sim, mas falto dias', 'Não uso mais'])),
      OFF(I('19', 'Você sabe fazer a aplicação da insulina corretamente (rodízio de locais, assepsia, ângulo)?', S('orient_ins', ['Sim, sem dúvidas', 'Tenho dúvidas', 'Não sei / Gostaria de aprender'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      OFF(I('20', 'Quem aplica sua insulina?', S('quem_apl', ['Eu mesmo(a)', 'Um familiar/cuidador', 'Profissional de saúde'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      OFF(I('21', 'Você muda ou quem aplica o local da picada (rodízio) a cada aplicação?', S('rodizio', ['Sim, sempre', 'Às vezes', 'Não, sempre no mesmo lugar'])), insOff, 'Desativado: aplica-se a quem usa insulina; confira a pergunta sobre o uso atual de insulina.'),
      I('22', 'Você tem aparelho para medir a glicose (glicosímetro) e faz o exame em casa?', S('glic_dom', ['Sim, faço regularmente', 'Tenho aparelho, mas não uso', 'Não tenho aparelho'])),
      I('23', 'Seu exame de sangue (Hemoglobina Glicada) dos últimos 12 meses mostrou que o açúcar está alto (acima de 7%)?', S('hba1c', ['Não, está bom', 'Sim, está alto', 'Não fiz o exame no último ano', 'Não sei'])),
      I('24', 'Seu exame de triglicerídeos dos últimos 12 meses está acima de 150 mg/dL (alto)?', S('trig', ['Não', 'Sim', 'Não fiz / Não sei'])),
      I('25', 'Seu exame de HDL (o "colesterol bom") está baixo (abaixo de 40 mg/dL)?', S('hdl', ['Sim, está baixo', 'Não, está bom', 'Não fiz / Não sei'])),
      I('25b', 'Colesterol Total dos últimos 12 meses está acima de 200 mg/dL?', S('colest_h', ['Sim', 'Não', 'Não fiz / Não sei'])),
      I('26', 'Você tem parentes de primeiro grau (pai, mãe, irmãos) com histórico de infarto, derrame ou morte súbita antes dos 55 anos (homens) ou 65 anos (mulheres)?', S('dac', ['Não', 'Sim', 'Não sei informar'])),
      I('27', 'Você entende bem o que é a sua doença crônica e como ela funciona no seu corpo?', S('compreensao', ['Sim, entendo bem e sei o que fazer', 'Entendo mais ou menos, tenho algumas dúvidas', 'Não entendo muito bem / Gostaria de saber mais', 'Prefiro não falar sobre isso'])),
      I('28', 'Você já deixou de comprar ou tomar algum remédio por falta de dinheiro ou dificuldade de acesso na farmácia?', S('dif_fin', ['Não, consigo acesso fácil', 'Sim, já deixei de tomar por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS', 'Não uso remédios contínuos'])),
      I('29', 'Com que frequência você esquece de tomar seus remédios de uso contínuo?', S('esquece', ['Nunca esqueço (tomo certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de tomar por conta própria'])),
      I('30', 'Você toma remédio para controlar o colesterol (ex: Sinvastatina) todos os dias?', S('estatina', ['Sim, tomo todos os dias', 'Tomei, mas parei', 'Não tomo'])),
    ],
  },
  {
    group: 'Subjetivo', id: 'acomp', title: 'Acompanhamento do tratamento', nav: 'Acompanhamento',
    items: [
      Object.assign(I('A1', 'Medicamentos em uso (um por linha: medicamento, dose e horário)', LIST('meds_lista', { label: 'Medicamento · dose · horário', add: 'Adicionar medicamento', item: 'Medicamento' })), { head: 'Medicamentos' }),
      I('A2', 'Além dos remédios receitados pelo médico, você costuma tomar outros remédios por conta própria, chás ou ervas para tratar sua saúde?', S('automed', ['Não, só tomo o que o médico receita', 'Sim, tomo chás ou ervas caseiras', 'Sim, tomo remédios por conta própria (automedicação)']), LIST('automed_lista', { label: 'Se sim, quais? (um por linha)', add: 'Adicionar item', item: 'Item' })),
      I('A3', 'Trouxe a receita ou as caixas dos medicamentos?', S('receita', NS)),
      Object.assign(OFF(I('H1', 'Nos últimos 3 meses, você teve algum episódio de crise hipertensiva (pressão muito alta, com dor de cabeça forte, visão embaçada, dor no peito ou falta de ar)?', S('hc_crise', OL([['Não', 'Não, nenhum episódio'], ['Sim, leve', 'Sim, tive episódios leves (consegui resolver sozinho(a) em casa, tomando o remédio ou relaxando)'], ['Sim, grave', 'Sim, tive episódio grave (precisei ir ao pronto-socorro ou fui internado(a))']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'), { head: 'Hipertensão: Controle e Complicações' }),
      OFF(I('H2', 'No último ano, você precisou ir ao pronto-socorro ou foi internado(a) por causa de complicações da hipertensão (ex: AVC, infarto, crise convulsiva, edema agudo de pulmão)?', S('hc_ps', ['Não, nenhuma vez', 'Sim, uma vez', 'Sim, mais de uma vez'])), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      OFF(I('H3', 'Quando foi a última vez que você fez exames para ver se a hipertensão afetou seus rins (ex: Creatinina, Ureia, Exame de Urina)?', S('hc_rim', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses (Encaminhar para avaliação de função renal)']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      OFF(I('H4', 'Quando foi a última vez que você fez exames para ver se a hipertensão afetou seu coração (ex: Eletrocardiograma ou Ecocardiograma)?', S('hc_cor', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses (Encaminhar para avaliação cardiológica)']]))), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
      Object.assign(OFF(I('A4', 'Nos últimos 3 meses, você teve algum episódio de hipoglicemia (açúcar baixo, com tremores, suor frio ou tontura)?', S('hipo', OL([['Não', 'Não, nenhum episódio'], ['Sim, leve (tratou sozinho)', 'Sim, tive episódios leves (consegui resolver sozinho(a) tomando algo doce)'], ['Sim, grave (precisou de ajuda)', 'Sim, tive episódio grave (precisei de ajuda de outra pessoa ou fui ao hospital)']]))), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'), { head: 'Diabetes: Controle e Complicações' }),
      OFF(I('A5', 'Quantas vezes aconteceu no último mês e você consegue perceber os sintomas antes de ficar mal?', N('hipo_freq', { label: 'Frequência', unit: 'vezes/mês', w: 'xs' }), S('hipo_perc', OL([['Percebe os sintomas', 'Consigo perceber os sintomas a tempo'], ['Não percebe os sintomas', 'Não percebo os sintomas (hipoglicemia assintomática)']]))), (d) => dmNo(d) || !d.hipo || d.hipo === 'Não', 'Desativado: ative apenas se houve hipoglicemia.'),
      OFF(I('A6', 'No último ano, você precisou ir ao pronto-socorro ou foi internado por causa de complicações do diabetes (ex: cetoacidose, desidratação grave)?', S('descomp', ['Não, nenhuma vez', 'Sim, uma vez', 'Sim, mais de uma vez'])), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
      OFF(I('A7', 'Quando foi a última vez que você fez o exame de fundo de olho (para ver se o diabetes afetou sua visão)?', S('fundo', OL([['Nunca fez', 'Nunca fiz'], ['Há menos de 12 meses', 'Fiz há menos de 12 meses'], ['Há mais de 12 meses', 'Fiz há mais de 12 meses']])), NOTE('fundoTxt')), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
      OFF(I('A8', 'Qual foi o resultado do seu último exame de fundo de olho?', N('fundo_ano', { label: 'Ano do exame', w: 'xs' }), S('fundo_res', OL([['Sem retinopatia', 'Sem sinais de retinopatia (visão saudável)'], ['Com retinopatia', 'Com sinais de retinopatia (alteração no fundo do olho)'], ['Não sabe', 'Não sei / Não lembro o resultado']]))), (d) => dmNo(d) || !d.fundo || d.fundo === 'Nunca fez', 'Desativado: ative apenas se já fez o fundo de olho.'),
      Object.assign(OFF(I('A9', 'Nas últimas 2 semanas, você sentiu pouco interesse ou prazer em fazer as coisas que normalmente gosta?', S('phq1', PHQ)), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'), { head: 'Diabetes: Rastreio de Depressão (PHQ-2)' }),
      OFF(I('A10', 'Nas últimas 2 semanas, você se sentiu para baixo, deprimido(a) ou sem esperança?', S('phq2', PHQ), NOTE('phqTxt')), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
    ],
  },
  {
    group: 'Subjetivo', id: 'comorb', title: 'Queixas (sinais e sintomas)', nav: 'Queixas',
    items: [
      I('31', 'Antecedentes e condições de saúde (Base CIAP-2; paciente entrevistado; múltiplas opções)',
        M('comorb', [
          { v: 'Hipertensão Arterial', label: 'Hipertensão Arterial', sub: S('has_sinal', ['Não complicada (K86)', 'Com complicações (K87)'], { label: 'Sinalização no sistema' }) },
          { v: 'Diabetes Mellitus', label: 'Diabetes Mellitus', sub: S('dm_sinal', ['Não insulino-dependente (T90)', 'Insulinodependente (T89)'], { label: 'Sinalização no sistema' }) },
          { v: 'Dislipidemia', label: 'Dislipidemia (Distúrbio lipídico) · T93' },
          { v: 'Obesidade', label: 'Obesidade · T82' },
          { v: 'Esteatose Hepática', label: 'Esteatose Hepática · D97' },
          { v: 'Depressão', label: 'Depressão · P76' },
          { v: 'Ansiedade', label: 'Ansiedade · P74' },
          { v: 'Insônia / Distúrbio do Sono', label: 'Insônia / Distúrbio do Sono · P06' },
          { v: 'Tabagismo', label: 'Tabagismo · P17', sub: N('tab_anos', { label: 'há', unit: 'anos', w: 'xs' }) },
          { v: 'Etilismo', label: 'Etilismo · P15 / P16', sub: N('etil_anos', { label: 'há', unit: 'anos', w: 'xs' }) },
          { v: 'Sedentarismo', label: 'Sedentarismo (Fator de risco) · A23' },
          { v: 'Tuberculose', label: 'Tuberculose · A70' },
          { v: 'Hanseníase', label: 'Hanseníase · A78' },
          { v: 'HIV / ISTs', label: 'HIV / ISTs', sub: S('ist_sinal', ['HIV (A79)', 'Outras ISTs (A78)'], { label: 'Sinalização no sistema' }) },
          { v: 'Hepatites Virais', label: 'Hepatites Virais · D72' },
          { v: 'Asma', label: 'Asma · R96' },
          { v: 'DPOC', label: 'DPOC (Doença Pulmonar Obstrutiva Crônica) · R95' },
          { v: 'Alergia', label: 'Alergia · A92' },
          { v: 'Lumbalgia / Dor Lombar', label: 'Lumbalgia / Dor Lombar · L03' },
          { v: 'Artrose', label: 'Artrose · L91' },
          { v: 'Doença Renal', label: 'Doença Renal Crônica', sub: S('drc_sinal', ['Sem diálise (U99)', 'Em diálise (U88)'], { label: 'Sinalização no sistema' }) },
          { v: 'Anemia', label: 'Anemia', sub: S('anemia_sinal', ['Ferropriva (B81)', 'Outras (B82)'], { label: 'Sinalização no sistema' }) },
          { v: 'Hipotireoidismo', label: 'Hipotireoidismo · T86' },
          { v: 'Mioma', label: 'Mioma (Fibromioma uterino) · X78' },
          { v: 'SOP', label: 'SOP (Síndrome dos Ovários Policísticos) · X99' },
        ]),
        LIST('comorb_lista', { label: 'Outras (uma condição por linha)', add: 'Adicionar condição', item: 'Condição' })),
      I('32', 'Você está sentindo algum desses sintomas ou incômodos no momento? (pode marcar quantas opções precisar)',
        M('queixas', null, { compactPdf: true, excl: 'Outros sintomas gerais: Nenhuma queixa no momento', groups: [
          G('Cabeça, Emoções e Pele', ['Ansiedade / Preocupação excessiva', 'Tristeza profunda / Desânimo / Apatia', 'Confusão mental / Esquecimento recente', 'Dor de cabeça frequente / Enxaqueca', 'Tontura / Vertigem / Sensação de desequilíbrio', 'Cabelos secos e quebradiços / Queda de cabelo', 'Acne / Espinhas / Cravos', 'Feridas na boca (aftas)', 'Coceira na pele / Alergias / Manchas', 'Feridas que demoram a cicatrizar'], '🗣️'),
          G('Boca, Garganta e Respiração', ['Rouquidão / Voz falhando', 'Dificuldade para engolir (engasgos)', 'Falta de ar / Cansaço fácil ao respirar', 'Tosse frequente / Chiado no peito', 'Dificuldade de aprendizagem / Leitura'], '👄'),
          G('Olhos e Ouvidos', ['Dificuldade para enxergar à noite (visão embaçada)', 'Problemas de audição / Zumbido no ouvido', 'Olhos secos ou irritados'], '👁️'),
          G('Coração, Circulação e Peso', ['Palpitações (coração acelerado ou batendo forte)', 'Pressão alta (Hipertensão)', 'Inchaço nas pernas ou pés', 'Aumento de peso recente sem explicação', 'Perda de peso sem explicação'], '❤️'),
          G('Estômago e Intestino', ['Azia / Queimação / Refluxo', 'Dor de estômago frequente', 'Diarreia frequente', 'Prisão de ventre (intestino preso)', 'Gases / Estufamento'], '🫄'),
          G('Ossos, Músculos e Articulações', ['Dor nas costas / Coluna', 'Dor nas articulações (joelhos, mãos, ombros)', 'Cãibras musculares frequentes', 'Fraqueza muscular / Falta de força', 'Formigamento ou dormência nas mãos e pés', 'Atrofia muscular (perda de músculo)', 'Dentes frágeis / Quebradiços', 'Dificuldade para caminhar / Claudicação'], '🦴'),
          G('Urina e Intestino (Bexiga)', ['Vontade frequente de urinar (várias vezes à noite)', 'Perda de urina (incontinência)', 'Ardência ou dor ao urinar', 'Contrações contínuas ou espasmos na bexiga'], '🚽'),
          G('Outros sintomas gerais', ['Agitação motora / Hiperatividade', 'Convulsões / Crises epilépticas', 'Cansaço extremo (Astenia)', 'Febre frequente', 'Nenhuma queixa no momento'], '⚠️'),
        ] }),
        LIST('queixas_lista', { label: 'Outras queixas (uma por linha)', add: 'Adicionar queixa', item: 'Queixa' })),
      I('Q2', 'Ocorrências ou relatos', T('queixas_relatos', { long: true, label: 'Descreva ocorrências ou relatos do paciente' })),
    ],
  },
  {
    group: 'Subjetivo', id: 'neuro', title: 'Estado emocional, cognição e sentidos', nav: 'Emocional e sentidos',
    items: [
      I('33', 'Como você descreveria seu estado emocional hoje? (marcar apenas uma opção)', S('emocional', OL([['Estável', 'Estável / Calmo'], ['Ansioso', 'Ansioso'], ['Angustiado', 'Angustiado'], ['Alegre', 'Alegre'], ['Choroso', 'Choroso / Triste'], ['Confuso / Desorientado', 'Confuso / Desorientado']]))),
      I('34', 'Durante a conversa de hoje, o paciente demonstrou estar:', S('orientacao', OL([['Orientado', 'Orientado (sabe onde está, data e seu nome)'], ['Confuso', 'Confuso (desorientado no tempo ou espaço)'], ['Colaborativo', 'Colaborativo (participa da conversa e responde)'], ['Prejudicada', 'Comunicação prejudicada (dificuldade de interagir)']]))),
      I('35', 'Você ou alguém da sua família percebeu alguma dificuldade recente de memória, esquecimento ou para entender as orientações?', S('deficit', OL([['Negado', 'Não, nenhuma dificuldade'], ['Relatado', 'Sim, tenho percebido alguns esquecimentos'], ['Relatado por familiares', 'Sim, familiares relataram que estou mais esquecido(a)']]))),
      I('36', 'Estado da Memória:', S('memoria', OL([['Preservada', 'Preservada (lembra das informações básicas e do tratamento)'], ['Prejudicada', 'Prejudicada (dificuldade em recordar informações recentes ou do tratamento)']]))),
      I('37', 'Para tomar remédios, medir a glicose ou ir às consultas, você:', S('dependencia', OL([['Independente', 'É independente (faz tudo sozinho(a))'], ['Parcialmente Dependente', 'Precisa de ajuda parcial (alguém lembra ou ajuda às vezes)'], ['Dependente', 'É dependente (precisa que outra pessoa faça ou administre)']]))),
      I('38', 'Higiene e Aparência:', S('higiene', OL([['Boa', 'Boa (cuidados pessoais preservados)'], ['Regular', 'Regular (higiene básica mantida)'], ['Ruim', 'Ruim (sinais de descuido ou dificuldade de autocuidado)']]))),
      I('39', 'Você consegue se comunicar e expressar o que sente de forma clara?', S('comunicacao', OL([['Sim', 'Sim, sem dificuldades'], ['Alguma dificuldade', 'Tenho alguma dificuldade (ex: voz fraca, gagueira, falta de palavras)'], ['Prejudicada', 'Minha comunicação é muito prejudicada (não consigo me expressar bem)']]))),
      I('40', 'Como está sua visão atualmente?', S('visual', OL([['Íntegra', 'Boa / Íntegra (vejo bem, com ou sem óculos)'], ['Diminuída', 'Diminuída (vejo pouco, mesmo com óculos)'], ['Uso de lente/óculos', 'Uso de lentes / óculos'], ['Retinopatia Diabética', 'Tenho retinopatia diabética (alteração na vista pelo diabetes)'], ['Deficiente Visual', 'Sou deficiente visual (cegueira parcial ou total)'], ['Outros problemas', 'Tenho outros problemas (ex: olhos secos, catarata, glaucoma)']]))),
      I('41', 'Como está sua audição?', S('audicao', OL([['Preservada', 'Preservada (ouço bem)'], ['Diminuída', 'Diminuída (ouço com dificuldade)'], ['Zumbidos', 'Tenho zumbidos (barulho no ouvido)'], ['Deficiente Auditivo', 'Sou deficiente auditivo'], ['Uso de Aparelho', 'Uso aparelho auditivo']]))),
      I('42', 'Você percebe alguma alteração no paladar ou no gosto dos alimentos?', S('paladar', OL([['Preservado', 'Normal (sinto os sabores normalmente)'], ['Diminuído (hipogeusia)', 'Diminuído (sinto menos o gosto das coisas - hipogeusia)'], ['Ausente (ageusia)', 'Ausente (não sinto gosto de nada - ageusia)'], ['Alterado (disgeusia)', 'Alterado (sinto gostos diferentes do normal - disgeusia)']]))),
      I('43', 'Você tem percebido ou alguém comentou que seu hálito está diferente?', S('halitose', OL([['Ausente', 'Não, nunca percebi'], ['Presente', 'Sim, sinto mau hálito frequentemente'], ['Ocasional', 'Às vezes percebo, principalmente ao acordar']]))),
      I('44', 'Você está sentindo alguma dor neste momento?', S('dor', [{ v: 'Sem Dor', label: 'Não estou sentindo dor' }, { v: 'Dor referida', label: 'Sim, estou sentindo dor', sub: N('dor_escala', { label: 'Intensidade da dor (peça para o paciente indicar numa escala de 0 a 10)', unit: '/10', w: 'xs' }) }])),
      I('45', 'Você faz uso de algum remédio para dormir, acalmar ou relaxar (sedativos/calmantes)?', S('sedativos', OL([['Não', 'Não, não uso'], ['Sim, com receita médica', 'Sim, uso com receita médica'], ['Sim, por conta própria', 'Sim, uso por conta própria ou por indicação de conhecidos']]))),
      I('46', 'Como é o seu sono na maioria das noites? (marcar apenas uma opção)', S('sono', OL([['Adequado', 'Adequado (durmo bem e acordo descansado)'], ['Dificuldades', 'Tenho dificuldades para pegar no sono'], ['Sonolento', 'Sinto muito sono durante o dia'], ['Acorda várias vezes à noite', 'Acordo várias vezes à noite (sono picado)'], ['Dorme durante o dia', 'Durmo durante o dia para compensar a noite']]))),
      I('47', 'O que mais atrapalha o seu sono? E quantas horas você dorme por noite, em média?', S('sono_alt', OL([['Não', 'Nada, meu sono é normal'], ['Ambientais', 'Fatores ambientais (barulho, luz, calor, colchão ruim)'], ['Individuais', 'Fatores individuais (dor, ansiedade, preocupações, vontade de urinar)'], ['Misto (individuais e ambientais)', 'Misto (ambientais e individuais)']])),
        N('sono_horas', { label: 'Média de horas de sono por noite', unit: 'horas', w: 'xs' })),
    ],
  },
  {
    group: 'Subjetivo', id: 'estilo', title: 'Atividade física e alimentação', nav: 'Atividade e alimentação',
    items: [
      I('48', 'Você faz algum tipo de exercício físico ou atividade física regular?', S('exercicio', ['Sim, regularmente', 'Sim, de vez em quando', 'Não'].map((v, i) => ({ v, label: ['Sim, faço regularmente', 'Sim, mas de vez em quando', 'Não, não pratico'][i] })))),
      OFF(I('49', 'Quantas vezes por semana você consegue praticar essa atividade?', N('exerc_freq', { unit: 'vezes por semana' })), (d) => !isSim(d.exercicio), 'Desativado: ative apenas se pratica exercício físico.'),
      I('50', 'Quantos litros de água (ou líquidos sem açúcar) você bebe por dia, em média?', N('hidrica', { unit: 'litros/dia', mask: 'dec1' })),
      I('51', 'Você sente alguma dificuldade ou limitação física (dor, falta de ar, cansaço extremo) que te impede de fazer suas atividades do dia a dia?', S('limitacao', OL([['Não', 'Não, faço tudo normalmente'], ['Sim, básico', 'Sim, tenho limitações, mas consigo fazer o básico'], ['Sim, grave', 'Sim, tenho limitações graves e preciso de ajuda']]))),
      Object.assign(I('52', 'Força Muscular', S('forca', OL([['Normotonia', 'Normotonia (força normal)'], ['Hipotonia', 'Hipotonia (músculos fracos/flácidos)'], ['Hipertonia', 'Hipertonia (músculos muito tensos/rígidos)']]))), { desc: 'Avaliação profissional (tônus muscular observado)' }),
      I('53', 'Você sente dor quando se move, caminha ou faz algum esforço?', S('dor_mov', OL([['Não', 'Não, não sinto dor'], ['Sim', 'Sim, sinto dor ao me movimentar']]))),
      I('54', 'Quais refeições você costuma fazer no seu dia a dia? (pode marcar mais de uma)', M('refeicoes', ['Café da manhã', 'Lanche da manhã', 'Almoço', 'Lanche da tarde', 'Jantar', 'Ceia'])),
      I('55', 'Onde você costuma fazer suas refeições com mais frequência? (marcar apenas uma opção)', S('refeic_local', OL([['Em casa', 'Em casa (mesa com a família)'], ['No trabalho', 'No trabalho'], ['Restaurante/lanchonetes', 'Restaurantes / Lanchonetes / Na rua']]))),
      I('56', 'Que tipo de alimento está mais presente no seu dia a dia?', S('consumo', OL([['Alimentos in natura', 'Alimentos in natura (frutas, verduras, carnes, arroz, feijão)'], ['Alimentos processados', 'Alimentos processados (enlatados, conservas, pães, queijos)'], ['Alimentos ultraprocessados', 'Alimentos ultraprocessados (salgadinhos, refrigerantes, biscoitos recheados, embutidos)']]))),
      I('57', 'Nas suas refeições principais, você consome mais carboidratos integrais ou simples (refinados)?', S('carbo', OL([['Simples', 'Simples (arroz branco, pão francês, massas brancas)'], ['Integral', 'Integral (raízes, legumes, saladas, frutas)'], ['Não sei diferenciar', 'Não sei diferenciar / Como os dois']]))),
      I('58', 'Na sua maior refeição (geralmente o almoço), como você divide o seu prato?',
        N('mac_prot', { label: 'Proteínas (carnes, ovos, feijão)', unit: '%', w: 'xs', next: 'mac_carb' }),
        N('mac_carb', { label: 'Carboidratos (arroz, batata, massas)', unit: '%', w: 'xs', next: 'mac_veg' }),
        N('mac_veg', { label: 'Legumes / Verduras / Saladas', unit: '%', w: 'xs' })),
      I('59', 'Você faz uso de algum suplemento alimentar (vitaminas, whey protein, etc.) sem indicação médica?', S('suplementos', OL([['Não', 'Não, não uso'], ['Sim, por conta própria', 'Sim, uso suplementos por conta própria'], ['Sim, com indicação', 'Sim, uso com indicação médica/nutricionista']])), LIST('suplem_lista', { label: 'Quais (um suplemento por linha)', add: 'Adicionar suplemento' })),
    ],
  },

  /* =============== OBJETIVO =============== */
  {
    group: 'Objetivo', groupTitle: 'Objetivo', id: 'medidas', title: 'Medidas, exames e cálculos', nav: 'Medidas',
    items: [
      I('1', 'Peso', N('peso', { unit: 'kg' })),
      I('2', 'Altura', N('altura', { unit: 'cm' })),
      I('3', 'IMC', N('imc', { unit: 'kg/m²', auto: true }), NOTE('imcTxt')),
      I('4', 'Glicemia Capilar', N('glicemia', { unit: 'mg/dL' }), S('glic_tipo', ['Jejum', 'Pós-prandial'])),
      I('5', 'Frequência Cardíaca (FC)', N('fc', { unit: 'bpm' })),
      I('6', 'Saturação de oxigênio (SpO₂)', N('spo2', { unit: '%', w: 'xs' }), NOTE('spo2Txt')),
      I('7', 'Pressão Arterial (PA)', N('pa_s', { w: 'xs' }), SEP('X'), N('pa_d', { unit: 'mmHg', w: 'xs' }), NOTE('paTxt')),
      I('8', 'Circunferência Abdominal (2 cm acima do umbigo)', N('ca', { unit: 'cm' })),
      I('9', 'Circunferência do Braço (ponto médio entre o acrômio, osso do ombro; e o olécrano, osso do cotovelo)', N('cb', { unit: 'cm' })),
      I('10', 'Circunferência da Panturrilha (área de maior diâmetro da panturrilha)', N('cp', { unit: 'cm' })),
      Object.assign(I('11', 'Classificação de risco pela circunferência abdominal (OMS, 2000)', S('ca_risco', CA_OPTS, { auto: true }), NOTE('caTxt')), { desc: 'Parâmetros: mulher, risco elevado ≥ 80 cm e muito elevado ≥ 88 cm; homem, risco elevado ≥ 94 cm e muito elevado ≥ 102 cm. Fonte: OMS, 2000 apud Barros, 2016.' }),
      Object.assign(I('11b', 'Classificação pela circunferência do braço (CB)', S('cb_risco', CB_OPTS, { auto: true }), NOTE('cbTxt')), { desc: 'Parâmetros: mulher, alerta abaixo de 23,0 cm; homem, alerta abaixo de 23,2 cm.' }),
      Object.assign(I('11c', 'Classificação pela circunferência da panturrilha (CP)', S('cp_risco', CP_OPTS, { auto: true }), NOTE('cpTxt')), { desc: 'Parâmetros: mulher, alerta abaixo de 33 cm; homem, alerta abaixo de 34 cm.' }),
      OFF(Object.assign(I('11d', 'Classificação da CP em idosos (≥ 60 anos)', S('cp_idoso', [{ v: CP_IDOSO[0], label: 'Sem Alerta (≥ 31 cm)' }, CP_IDOSO[1]], { auto: true })), { desc: 'Abaixo de 31 cm indica alerta importante.' }), (d) => !(parseInt(d.idade, 10) >= 60), 'Desativado: aplica-se a pessoas com 60 anos ou mais.'),
      I('12', 'IMC ≥ 30 kg/m²', S('imc30', SN, { auto: true })),
      I('13', 'Creatinina', N('creat', { unit: 'mg/dL' }), N('tfg', { label: 'TFG estimada', unit: 'mL/min/1,73 m²' }), D('tfg_data', { label: 'em' }), NOTE('tfgTxt')),
      I('14', 'Relação cintura/altura', N('rca', { auto: true, dec: 2 }), S('rca_cls', ['< 0,5', '≥ 0,5 (risco metabólico)'], { auto: true }), NOTE('rcaTxt')),
    ],
  },
  {
    group: 'Objetivo', id: 'exames', title: 'Resultados de exames laboratoriais', nav: 'Exames', labs: true, onlyFilled: true,
    items: LABS.map((l, i) => I('E' + (i + 1), l.name, N(l.id, { unit: l.unit }), ...(l.abs ? [N(l.id + '_abs', { unit: '/mm³', label: 'absoluto' })] : [])))
      .concat([I('U1', 'Urina Tipo I (Elementos Anormais e do Sedimento)', ...URINA.map((u) => T(u.id, { label: u.label, w: u.id === 'u_bact' || u.id === 'u_est' ? 'md' : 'sm' })))]),
  },
  {
    group: 'Objetivo', id: 'rotina', title: 'Exames de rotina: data do último', nav: 'Exames em dia',
    items: ROT.map((r, i) => I('R' + (i + 1), r.name, MY(r.id, { label: 'Último em' }), M(r.id + '_nunca', ['Nunca fez']), NOTE(r.id + 'Txt'))),
  },
  {
    group: 'Objetivo', id: 'fisico', title: 'Exame físico', nav: 'Exame físico',
    items: [
      I('15', 'Avaliação dos olhos', S('olhos', ['Simétricos', 'Assimétricos'])),
      I('16', 'Aspecto das conjuntivas oculares', S('conjuntivas', ['Normocorada', 'Hipocorada', 'Ictérica'])),
      I('17', 'Avaliação da pele', M('pele', ['Íntegra', 'Cicatriz Cirúrgica', 'Equimose', 'Hematomas', 'Lesões'])),
      I('18', 'Perfusão tissular satisfatória', S('perfusao', NS)),
      I('19', 'Coloração da pele', S('coloracao', ['Normocorada', 'Hipocorada', 'Hipercorada', 'Ictérica', 'Palidez', 'Ressecada', 'Cianótica'])),
      I('20', 'Turgor/elasticidade preservada', S('turgor', NS)),
      I('21', 'MMII com edemas', S('edema', ['Não', { v: 'Sim', sub: N('edema_cruz', { label: '+', unit: '/+4', w: 'xs' }) }])),
    ],
  },
  {
    group: 'Objetivo', id: 'cardio', title: 'Aparelho cardiovascular', nav: 'Cardiovascular',
    items: [
      Object.assign(I('99', 'Inspeção e palpação', M('cv_ip', ['Sem alterações',
        { v: 'Abaulamento', sub: T('cv_abaul', { w: 'xl', ph: 'Localização / descrição' }) },
        { v: 'Ictus cordis alterado', sub: S('cv_ictus', ['Deslocado', 'Hiperdinâmico', 'Difuso', 'Impalpável']) },
        { v: 'Frêmito cardiovascular', sub: S('cv_fremito', ['Sistólico', 'Diastólico', 'Contínuo']) }], { excl: 'Sem alterações' })), { head: 'Aparelho Cardiovascular', head2: 'Inspeção e palpação' }),
      Object.assign(I('99', 'Ritmo cardíaco', S('cv_ritmo', ['Regular (RCR)', { v: 'Irregular (RCI)', sub: T('cv_rci', { w: 'xl', ph: 'Descrição (ex.: arritmia, extrassístoles)' }) }])), { head2: 'Ausculta' }),
      I('99', 'Bulhas cardíacas', M('cv_bulhas', ['Normofonéticas (BNF)',
        { v: 'Hipofonéticas', sub: T('cv_hipo', { w: 'xl', ph: 'Qual bulha / foco' }) },
        { v: 'Hiperfonéticas', sub: T('cv_hiper', { w: 'xl', ph: 'Qual bulha / foco' }) }], { excl: 'Normofonéticas (BNF)' })),
      I('99', 'Registro padronizado da ausculta cardiovascular (ACV: RCR em 2T, BNF s/RA)',
        S('cv_tempos', [{ v: '2T', label: '2T (duas bulhas)' }, { v: '3T', label: '3T (terceira bulha, galope)' }, { v: '4T', label: '4T (quarta bulha, galope)' }], { label: 'Tempos' }),
        S('cv_ra', [{ v: 's/RA', label: 's/RA (sem ruídos adventícios)' }, { v: 'c/RA', label: 'c/RA (com ruídos adventícios)', sub: M('cv_ra_tipo', ['Estertores', 'Sibilos', 'Roncos']) }], { label: 'Ruídos adventícios (RA)' }),
        NOTE('cvTxt')),
      I('99', 'Sopros', S('cv_sopro', ['Ausentes', 'Presentes'])),
      OFF(I('99', 'Características do sopro', M('cv_sopro_foco', ['Mitral', 'Aórtico', 'Pulmonar', 'Tricúspide'], { label: 'Foco' }), S('cv_sopro_fase', ['Sistólico', 'Diastólico', 'Contínuo'], { label: 'Fase' }), N('cv_sopro_int', { label: 'Intensidade', unit: '/6', w: 'xs' })), (d) => d.cv_sopro !== 'Presentes', 'Desativado: marque "Presentes" em Sopros para descrever.'),
      I('99', 'Outros achados cardiovasculares', T('cv_outros', { w: 'xl', ph: 'Outros achados' })),
    ],
  },
  {
    group: 'Objetivo', id: 'resp', title: 'Aparelho respiratório', nav: 'Respiratório',
    items: [
      Object.assign(I('99', 'Murmúrio vesicular (MV)', S('ar_mv', [{ v: 'MV +', label: 'MV + (presente, universal)' }, { v: 'MV ↓', label: 'MV ↓ (diminuído)' }, { v: 'MV abolido', label: 'MV abolido' }])), { head: 'Aparelho Respiratório', head2: 'Ausculta respiratória (AR)' }),
      I('99', 'Distribuição do achado', S('ar_loc', [{ v: 'AHT', label: 'AHT (ambos os hemitóraces)' }, { v: 'HTD', label: 'HTD (hemitórax direito)' }, { v: 'HTE', label: 'HTE (hemitórax esquerdo)' }]), T('ar_loc_det', { w: 'xl', label: 'Região (opcional)', ph: 'Ex.: bases, ápice direito' })),
      I('99', 'Ruídos adventícios (RA)', S('ar_ra', [{ v: 's/RA', label: 's/RA (sem ruídos adventícios)' }, { v: 'c/RA', label: 'c/RA (com ruídos adventícios)', sub: M('ar_ra_tipo', ['Estertores crepitantes', 'Estertores subcrepitantes', 'Sibilos', 'Roncos', 'Estridor', 'Atrito pleural']) }]), NOTE('arTxt')),
      I('99', 'Outros achados respiratórios', T('ar_outros', { w: 'xl', ph: 'Ex.: expansibilidade, frêmito toracovocal, percussão' })),
    ],
  },
  {
    group: 'Objetivo', id: 'abdome', title: 'Abdome', nav: 'Abdome',
    items: [
      Object.assign(I('99', 'Forma do abdome', S('abd_forma', ['Normal', 'Plano', 'Obeso', 'Globoso', 'Escavado', 'De batráquio', 'Em avental'])), { head: 'Abdome', head2: 'Inspeção' }),
      I('99', 'Abaulamentos', S('abd_abaul', ['Ausentes', { v: 'Presentes', sub: T('abd_abaul_loc', { w: 'xl', ph: 'Localização / descrição' }) }])),
      I('99', 'Cicatrizes', S('abd_cicatriz', ['Ausentes', { v: 'Presentes', sub: T('abd_cicatriz_desc', { w: 'xl', ph: 'Localização / tipo' }) }])),
      Object.assign(I('99', 'Ruídos hidroaéreos (RHA)', S('abd_rha', ['Presentes', 'Diminuídos', 'Ausentes', 'Aumentados'])), { head2: 'Ausculta' }),
      I('99', 'Outros achados à ausculta', T('abd_aus_outros', { w: 'xl', ph: 'Ex.: sopro abdominal' })),
      Object.assign(I('99', 'Percussão', S('abd_perc', ['Timpânica', 'Maciça', 'Submaciça', 'Macicez móvel', { v: 'Outro', sub: T('abd_perc_outro', { w: 'xl', ph: 'Descreva' }) }])), { head2: 'Percussão' }),
      I('99', 'Espaço de Traube', S('abd_traube', ['Timpânico', 'Maciço'])),
      Object.assign(I('99', 'Palpação', S('abd_palp', ['Indolor', { v: 'Dolorosa', sub: T('abd_dor_loc', { w: 'xl', ph: 'Local / quadrante' }) }])), { head2: 'Palpação' }),
      I('99', 'Massas', S('abd_massas', ['Ausentes', { v: 'Presentes', sub: T('abd_massas_desc', { w: 'xl', ph: 'Localização / característica' }) }])),
      I('99', 'Visceromegalias', S('abd_visc', ['Ausentes', { v: 'Presentes', sub: T('abd_visc_desc', { w: 'xl', ph: 'Qual víscera / tamanho' }) }])),
      I('99', 'Hepatimetria', N('abd_hepat', { unit: 'cm', w: 'xs' })),
    ],
  },
  {
    group: 'Objetivo', groupTitle: 'Avaliação da Condição Diabetes', groupNote: 'Considerar quando for sinalizada a condição de diabetes.',
    id: 'diabetes', title: 'Pele, pés e circulação', nav: 'Pé diabético', diabetes: true,
    items: [
      I('22', 'Avaliação da pele/pés (múltiplas opções)', M('pes', ['Pele Seca/Rachadura', 'Unhas Encravadas/Mal Cortadas', 'Maceração/Micose', 'Ulceração', 'Calosidade', 'Pele Fria/Cianose/Palidez', 'Pele Quente/Eritema/Edema', 'Queimação'])),
      I('23', 'Usa meias compressivas', S('meias', ['Não', 'Sim'])),
      I('24', 'Deformidades', M('deform', ['Desabamento do Pé', 'Dedos em Garra', 'Joanetes e Dedos Cavalgados'])),
      I('25', 'Rastreamento de neuropatia (monofilamento 10 g)', S('monofil', ['Sensível em todas as áreas', 'Uma ou mais áreas insensíveis'])),
      I('26', 'Avaliação vascular (múltiplas opções)',
        // SOAPP v1: opção explícita para "nenhum pulso palpável"; antes, todos ausentes = campo vazio = sem doença arterial
        M('vasc', ['Pé direito: pulso pedioso palpável', 'Pé direito: pulso tibial posterior palpável', 'Pé esquerdo: pulso pedioso palpável', 'Pé esquerdo: pulso tibial posterior palpável', 'Nenhum pulso palpável'], { excl: 'Nenhum pulso palpável' })),
      I('27', 'Último exame dos pés por profissional', S('pe_ult', ['Nunca', 'Há menos de 12 meses', 'Há mais de 12 meses'])),
      I('28', 'Calçado habitual', S('pe_calc', ['Adequado', 'Inadequado (chinelo, descalço)'])),
      I('29', 'Úlcera ou amputação prévia', S('pe_ulc', ['Não', 'Sim'])),
      I('30', 'Risco do pé (classificação automática: monofilamento, pulsos, deformidades e histórico)', S('pe_risco', PE_RISCO, { auto: true }), NOTE('peTxt')),
    ],
  },
  {
    group: 'Objetivo', groupTitle: 'Risco Cardiovascular (OPAS/HEARTS)',
    groupNote: 'Risco de infarto, AVC ou morte cardiovascular em 10 anos, pelas tabelas da OMS 2019 usadas pela OPAS (região América Latina Tropical, Brasil). Vale de 40 a 74 anos.',
    id: 'risco', title: 'Calculadora de risco cardiovascular', nav: 'Risco cardiovascular',
    items: [
      I('31', 'Doença Cardiovascular Estabelecida (IAM, AVC, Angina, Revascularização ou Doença Arterial Periférica)', S('dcv', NS), NOTE('dcvTxt')),
      I('32', 'Doença Renal Crônica', S('drc', NS), NOTE('drcTxt')),
      I('33', 'Diabetes Mellitus (informado na Identificação do Paciente)', S('dm_auto', NS, { auto: true })),
      I('34', 'Fumante Atual', S('fumante', NS)),
      I('35', 'Colesterol Total', N('colest', { unit: 'mg/dL' }), NOTE('cholTxt')),
      OFF(I('36', 'Risco Cardiovascular em 10 Anos (célula da tabela OMS/OPAS)', S('risco_tab', ['< 5%', '5% a < 10%', '10% a < 20%', '20% a < 30%', '≥ 30%'])), cvOver, 'Desativado: a classificação é automática por doença cardiovascular, diabetes ou doença renal crônica.'),
    ],
  },
];

SECTIONS.push({
  group: 'Plano', groupTitle: 'Plano — Metas Pactuadas e Retorno', groupNote: 'Metas combinadas com o paciente e prazo de reavaliação.',
  id: 'metas', title: 'Metas pactuadas', nav: 'Metas',
  items: [
    OFF(Object.assign(I('M1', 'Meta de pressão arterial', N('meta_pas', { w: 'xs' }), SEP('X'), N('meta_pad', { unit: 'mmHg', w: 'xs' })), { mflag: 'pa' }), hasNo, 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.'),
    OFF(Object.assign(I('M2', 'Meta de HbA1c (até)', N('meta_hba1c', { unit: '%', w: 'xs' })), { mflag: 'hba1c' }), dmNo, 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'),
    Object.assign(I('M3', 'Meta de peso', N('meta_peso', { unit: 'kg', w: 'xs' })), { mflag: 'peso' }),
    Object.assign(I('M4', 'Meta de atividade física', N('meta_ativ', { unit: 'min/semana', w: 'xs' })), { mflag: 'ativ' }),
    I('M6', 'Reavaliar em', S('reav', ['15 dias', '1 mês', '3 meses'], { inline: true })),
    Object.assign(I('M7', 'Metas de autocuidado escolhidas pelo paciente', M('metas_esc', META.map((m) => m.label), { metaTbl: true }), LIST('metas_lista', { label: 'Outras metas escolhidas pelo paciente (uma por linha)', add: 'Adicionar meta', item: 'Meta' })), { desc: 'Coluna da esquerda: marcação identificada ao responder o questionário. Coluna da direita: marque a meta escolhida pelo paciente. Na consulta de seguimento será avaliada a adesão a cada meta.' }),
  ],
});
SECTIONS.find((s) => s.diabetes)
.items.forEach((it) => { it.off = dmOff; it.offMsg = 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.'; });
const DESC_PRIM = ' (Focada no acolhimento inicial, anamnese completa, avaliação do risco e estabelecimento do plano terapêutico inicial)';
const DESC_SEG = ' (Focada na avaliação da evolução, adesão ao plano, manejo de intercorrências e reavaliação do projeto terapêutico)';
const TIPO = {
  prim: { eSF: 'Primeira Consulta eSF' + DESC_PRIM, eSB: 'Primeira Consulta eSB' + DESC_PRIM, eMulti: 'Primeira Consulta eMulti' + DESC_PRIM, APS: 'Primeira Consulta na APS' + DESC_PRIM },
  seg: { eSF: 'Consulta de Seguimento eSF' + DESC_SEG, eSB: 'Consulta de Seguimento eSB' + DESC_SEG, eMulti: 'Consulta de Seguimento eMulti' + DESC_SEG, APS: 'Consulta de Seguimento na APS' + DESC_SEG },
  puer: { eSF: 'Consulta Puerperal na eSF (até 42 dias após o parto)' },
};
const TIPO_OPTS = [];
Object.keys(TIPO).forEach((k) => Object.keys(TIPO[k]).forEach((f) => TIPO_OPTS.push({ v: TIPO[k][f], forms: [f] })));
{ const rk = { eSF: 0, eSB: 1, eMulti: 2, APS: 3 }; TIPO_OPTS.sort((x, y) => rk[x.forms[0]] - rk[y.forms[0]]); }
function condOn(d) { return (!!d.has && d.has !== 'Não') || (!!d.dia && d.dia !== 'Não'); }
function isNutAPS(d) { return d.formulario === 'APS' && /Nutrição/.test(d.comp_area || '') && ['prim', 'seg'].includes(tipoKey(d.tipo_consulta)); }
function tipoKey(v) { return !v ? '' : /^Primeira/.test(v) ? 'prim' : /^Consulta de Seguimento/.test(v) ? 'seg' : /Puerperal/.test(v) ? 'puer' : ''; }
const SN_MAP = {};
(function () {
  const sec = SECTIONS.find((x) => x.id === 'saude');
  const a = sec.items.findIndex((it) => it.parts.some((q) => q.id === 'dcnt_opts'));
  const by = (id) => sec.items.find((x) => x.parts.some((q) => q.id === id));
  { const ac = SECTIONS.find((x) => x.id === 'acomp'); const am = ac.items.find((it) => it.parts.some((q) => q.id === 'automed')); ac.items = ac.items.filter((it) => !it.parts.some((q) => ['meds_lista', 'automed', 'receita'].includes(q.id))); sec.items.push(am); }
  [
    Object.assign(I('DM1', 'Nos últimos 3 meses, sua glicemia (açúcar no sangue) ficou controlada?', S('dm_ctl', ['Sim, sempre controlada', 'Às vezes fica alta', 'Quase sempre alta', 'Não sei / Não acompanhei'])), { desc: 'Para diabetes, geralmente avalia-se o controle pelos últimos 3 meses por meio da hemoglobina glicada ou da média das medições.' }),
    Object.assign(I('DM2', 'Faz a verificação da glicemia capilar (HGT) em domicílio?', S('dm_hgt', ['Não tenho aparelho / Não recebo tiras de teste', 'Sim, meço regularmente (conforme prescrição médica)', 'Sim, mas só quando me sinto mal (ex: tontura, fraqueza)', 'Não sei usar / Não confio no aparelho'])), { desc: 'Você ou alguém da família mede a glicemia em casa com aparelho próprio?' }),
    I('DM3', 'Com que frequência você esquece de tomar seus remédios (de uso contínuo)?', S('dm_esq', ['Nunca esqueço (tomo certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de tomar por conta própria'])),
    I('DM3b', 'Com que frequência você esquece de aplicar a insulina?', S('dm_esqi', ['Não uso insulina', 'Nunca esqueço (aplico certinho)', 'Esqueço raramente (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)', 'Parei de aplicar por conta própria'])),
    I('DM4', 'Você já deixou de comprar ou tomar algum remédio (ou de buscar as tiras de glicemia/insulina) por falta de dinheiro ou dificuldade de acesso na farmácia/UBS?', S('dm_fin', ['Não, consigo acesso fácil', 'Sim, já deixei de tomar/usar por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS', 'Não uso remédios contínuos'])),
    I('DM5', 'Além dos remédios receitados pelo médico, você costuma tomar outros remédios por conta própria, chás ou ervas para tentar controlar o diabetes?', S('dm_autoc', ['Não, só tomo o que o médico receita', 'Sim, tomo chás ou ervas caseiras (ex: chá de pata-de-vaca, carqueja)', 'Sim, tomo remédios por conta própria (automedicação)', 'Sim, suspendo o remédio do médico para usar apenas alternativas naturais'])),
    Object.assign(I('DM6', 'Você costuma examinar seus pés diariamente?', S('dm_pe', ['Sim, todos os dias (procuro feridas, rachaduras ou mudanças de cor)', 'Às vezes, só quando sinto dor ou desconforto', 'Raramente ou nunca examino', 'Não consigo enxergar ou alcançar meus pés'])), { desc: 'Essencial para prevenção do pé diabético.' }),
  ].forEach((it) => sec.items.push(it));
  const order = ['has', 'dia', 'pa_meta', 'pa_domic', 'esquece', 'dif_fin', 'automed', 'dm_ctl', 'dm_hgt', 'dm_esq', 'dm_esqi', 'dm_fin', 'dm_autoc', 'dm_pe', 'insulina', 'orient_ins', 'quem_apl', 'rodizio', 'glic_dom', 'hba1c', 'dcnt_opts', 'dac', 'compreensao', 'trig', 'hdl', 'colest_h', 'estatina'];
  sec.items = order.map(by);
  by('pa_meta').head = 'Hipertensão - Atividades de Autocuidado'; ['pa_meta', 'pa_domic', 'esquece', 'dif_fin', 'automed'].forEach((id) => { const it = by(id), h0 = it.hideIf; it.hideIf = (d) => !!d.dia && d.dia !== 'Não' && hasNo(d); });
  { const ac = SECTIONS.find((x) => x.id === 'acomp'); ac.items.forEach((it) => { if (it.parts.some((q) => ['hc_crise', 'hc_ps', 'hc_rim', 'hc_cor'].includes(q.id))) it.hideIf = (d) => !!d.dia && d.dia !== 'Não' && hasNo(d); }); } { const ac = SECTIONS.find((x) => x.id === 'acomp'); ac.items.forEach((it) => { if (it.parts.some((q) => ['hipo', 'hipo_freq', 'descomp', 'fundo', 'fundo_ano', 'phq1', 'phq2'].includes(q.id))) it.hideIf = (d) => !!d.has && d.has !== 'Não' && dmNo(d); }); } by('dm_ctl').head = 'Diabetes Mellitus - Atividades de Autocuidado'; by('insulina').head = 'Diabetes Mellitus e Insulinoterapia'; by('insulina').head = 'Diabetes Mellitus e Insulinoterapia'; by('trig').head = 'Perfil Lipídico'; by('dcnt_opts').head = 'Comorbidades';
  Object.assign(by('estatina'), { off: (d) => d.colest_h !== 'Sim', offMsg: 'Desativado: aplica-se apenas quando o colesterol total dos últimos 12 meses está acima de 200 mg/dL (item anterior = Sim).' });
  Object.assign(by('pa_meta'), { off: hasNo, offMsg: 'Desativado porque Hipertensão Arterial não foi sinalizada na Identificação do Paciente.' });
  ['dm_ctl', 'dm_hgt', 'dm_esq', 'dm_esqi', 'dm_fin', 'dm_autoc', 'dm_pe', 'insulina', 'orient_ins', 'quem_apl', 'rodizio', 'glic_dom', 'hba1c'].forEach((id) => Object.assign(by(id), { hideIf: (d) => !!d.has && d.has !== 'Não' && dmNo(d), off: dmNo, offMsg: 'Desativado porque Diabetes Mellitus não foi sinalizado na Identificação do Paciente.' }));
  ['dm_esq', 'dm_fin', 'dm_autoc'].forEach((id) => { const it = by(id), h0 = it.hideIf; it.hideIf = (d) => h0(d) || (!!d.has && d.has !== 'Não'); });
})();
const SEG_SECTION = {
    group: 'Seguimento', groupTitle: 'Consulta de Seguimento: Continuidade do Cuidado', groupNote: 'Cole o texto da consulta anterior para marcar as pendências de continuidade e comparar a evolução. O instrumento não guarda dados: tudo é lido do texto colado.',
    id: 'seguim', title: 'Continuidade e evolução desde a última consulta', nav: 'Seguimento',
    items: [
      I('1', 'Data da consulta anterior', D('seg_data')),
      Object.assign(I('2', 'Texto da consulta anterior (Subjetivo, Objetivo, Avaliação e Plano)', T('seg_texto', { long: true, label: 'Cole aqui o texto gerado na consulta anterior' }), NOTE('segTxt')), { noPdf: true }),
      Object.assign(I('3', 'Sinalizações de continuidade lidas do texto anterior (somente leitura)', NOTE('segSig')), { desc: 'Apenas informativo: o texto colado não preenche as respostas. Abaixo, cada pergunta mostra a resposta anterior e o formulário compara com o que você registrar agora.' }),
      I('4', 'Comparação automática com a consulta anterior', NOTE('segCmp')),
      I('5', 'Retorno em relação ao agendado', S('seg_retorno', ['No prazo', 'Antes do prazo (intercorrência)', 'Atrasado'])),
      I('6', 'Intercorrências desde a última consulta', S('seg_interc', ['Nenhuma', { v: 'Sim', sub: T('seg_interc_desc', { w: 'xl', ph: 'Descreva' }) }])),
      I('7', 'Atendimento de urgência ou internação desde a última consulta', S('seg_urg', ['Não', { v: 'Sim', sub: T('seg_urg_desc', { w: 'xl', ph: 'Local, motivo e data' }) }])),
      I('8', 'Seguiu o plano combinado (orientações e medicamentos)', S('seg_plano', ['Totalmente', 'Parcialmente', 'Não seguiu'])),
      I('9', 'Mudança de medicamentos desde a última consulta', S('seg_med', ['Não', { v: 'Sim', sub: T('seg_med_desc', { w: 'xl', ph: 'Quais e por quê' }) }])),
      I('10', 'Metas pactuadas anteriormente', S('seg_metas', ['Atingidas', 'Parcialmente atingidas', 'Não atingidas', 'Não havia metas'])),
      I('11', 'Exames solicitados na consulta anterior', S('seg_exames', ['Todos realizados', 'Parte realizados', 'Nenhum realizado', 'Não havia solicitação'])),
      I('12', 'Encaminhamentos da consulta anterior', S('seg_enc', ['Concluídos', 'Em andamento', 'Não realizados', 'Não havia'])),
      I('13', 'Sintomas novos ou piora de sintomas', S('seg_sint', ['Não', { v: 'Sim', sub: T('seg_sint_desc', { w: 'xl', ph: 'Descreva' }) }])),
    ],
  };
const OBJ_N = {};
const objN = (id) => OBJ_N[id] || '?';
(function restructure() {
  const find = (id) => { for (const s of SECTIONS) { const k = s.items.findIndex((it) => it.parts && it.parts.some((p) => p.id === id)); if (k >= 0) return { s, k }; } return null; };
  const take = (id) => { const f = find(id); return f.s.items.splice(f.k, 1)[0]; };
  const copy = (id) => { const f = find(id); return Object.assign({}, f.s.items[f.k]); };
  const cad = SECTIONS.find((s) => s.id === 'cadastro');
  cad.title = 'Dados do paciente, atendimento e diagnósticos'; cad.groupTitle = 'Identificação do Paciente';
  cad.groupNote = 'Nome completo e data de nascimento ficam só no PDF; o texto usa iniciais e idade.';
  const gest = OFF(I('G', 'Gestante', S('gestante', SN, { inline: true }), D('dum', { label: 'DUM' }), NOTE('igTxt')), (d) => d.genero === 'Masculino', 'Desativado: aplica-se ao gênero feminino.');
  const itNome = take('nome'), itMotivo = take('motivo'), itTipo = take('tipo'), itIdade = take('idade');
  const itNomeC = cad.items.find((it) => it.parts.some((q) => q.id === 'nome_completo'));
  const itNasc = cad.items.find((it) => it.parts.some((q) => q.id === 'dnasc'));
  cad.items.length = 0;
  cad.items.push(itNomeC, itNome, itNasc, itIdade, take('genero'), gest, itMotivo, itTipo, copy('has'), copy('dia'));
  { const sv = SECTIONS.find((x) => x.id === 'saude'); sv.items = sv.items.filter((it) => !it.parts.some((q) => q.id === 'has' || q.id === 'dia')); }
  itNomeC.head = 'Dados do paciente'; itMotivo.head = 'Demanda da Consulta'; cad.items[8].head = 'Diagnósticos';

  cad.items.forEach((it) => { if (it.label === 'Diagnóstico de Hipertensão Arterial Sistêmica (HAS)') it.label = 'Hipertensão Arterial Sistêmica (HAS)'; if (it.label === 'Diagnóstico de Diabetes Mellitus (DIA)') it.label = 'Diabetes Mellitus (DIA)'; });
  const ant1 = { group: 'Antecedentes', groupTitle: 'Antecedentes', groupNote: '', id: 'cidadao', title: 'Cidadão', nav: 'Cidadão', items: [] };
  ['pront', 'microarea'].forEach((id) => take(id));
  ['estcivil', 'religiao', 'escolaridade', 'etnia', 'emprego', 'ocupacao', 'vulnerab', 'horario', 'reside', 'suporte', 'comorb'].forEach((id) => ant1.items.push(take(id)));
  const SIMDESC = (id, desc, ph) => S(id, ['Não', { v: 'Sim', label: 'Sim. ' + ph, sub: T(id + '_desc', { w: 'xl', title: true }) }]);
  const YL = (id, label, add) => LIST(id + '_lista', { label, add, item: 'Registro', year: true });
  ant1.items.push(
    I('C1', 'Já realizou alguma cirurgia?', S('cirurgia', SN), YL('cirurgia', 'Qual cirurgia e em que ano? (um registro por linha)', 'Adicionar cirurgia')),
    I('C2', 'Já precisou de internação hospitalar?', S('internacao', SN), YL('internacao', 'Qual o motivo e em que ano? (um registro por linha)', 'Adicionar internação')),
    I('C3', 'Possui alergia a medicamentos, alimentos ou outras substâncias?', S('alergia_med', SN), YL('alergia_med', 'Qual substância, qual reação e em que ano? (um registro por linha)', 'Adicionar alergia')),
    I('C4', 'Apresenta alguma sequela, limitação física ou condição permanente que interfira nas atividades diárias ou no cuidado em saúde?', SIMDESC('sequela', 'sequela', 'Descreva:')));
  const gineco = [
    I('G1', 'Ciclos menstruais regulares (entre 21 e 35 dias)', S('ciclo_reg', ['Sim', 'Não']), N('ciclo_dias', { label: 'Duração', unit: 'dias em média', w: 'xs' })),
    I('G2', 'Apresenta dores pré-menstruais nos ciclos (nos últimos 6 meses antes da gravidez)', S('dor_pre', ['Não', 'Sim (03 ou mais vezes)', 'Às vezes (até 02 vezes)'])),
    I('G3', 'Menarca precoce (< 12 anos)', S('menarca', [{ v: 'Sim', sub: N('menarca_idade', { label: 'Idade da menarca', unit: 'anos', w: 'xs' }) }, 'Não'])),
    I('G4', 'Último método contraceptivo que utilizava', S('contracep', ['Nenhum', 'Oral', 'Injetável mensal', 'Injetável trimestral']), N('contracep_meses', { label: 'Maior duração sem interromper', unit: 'meses em média', w: 'xs' })),
    I('G5', 'Tratamento de infertilidade (uso de medicamentos)', S('infert', ['Sim', 'Não'])),
    I('G6', 'Relata histórico de candidíase recorrente', S('candid', ['Sim', 'Não'])),
    I('G7', 'Relata histórico de dispareunia (dor na relação sexual)', S('dispar', ['Sim', 'Não'])),
  ];
  gineco.forEach((it) => { it.hideIf = (d) => d.genero === 'Masculino'; });
  gineco[0].head = 'Ginecológicos';
  ant1.items.push(...gineco);
  const obst = [];
  const QTD = (id) => S(id, ['Não', { v: 'Sim', sub: N(id + '_qtd', { label: 'Quantidade', w: 'xs' }) }], { inline: true });
  const O = (...a) => { const it = I(...a); obst.push(it); return it; };
  O('O1', 'Nº de gestações prévias (excluir a atual)', N('gest_prev', { unit: 'gestações', w: 'xs' })).head = 'Obstétricos';
  obst[0].head2 = 'Gestações e partos';
  O('O2', 'Desfechos das gestações anteriores', N('nasc_vivos', { label: 'Nascidos vivos', w: 'xs' }), N('filhos_vivos', { label: 'Filhos vivos', w: 'xs' }), N('abortos', { label: 'Abortos (até 20 sem.)', w: 'xs' }), N('obitos_fetais', { label: 'Óbitos fetais', w: 'xs' }));
  O('O3', 'Tipo de parto', N('partos_vag', { label: 'Vaginais', w: 'xs' }), N('partos_ces', { label: 'Cesários', w: 'xs' }), M('ces2', ['2º ou mais cesárias prévias']));
  O('O4', 'Gravidez ectópica', S('ectopica', SN, { inline: true }));
  O('O5', 'Idade da primeira gestação', N('idade_1gest', { unit: 'anos', w: 'xs' }));
  O('O6', 'Intervalo desde a última gestação', S('intervalo', ['> 2 anos', '< 2 anos'], { inline: true }));
  O('O7', 'Recém-nascido pré-termo (< 37 semanas)', QTD('rn_pre')).head2 = 'Recém-nascidos de gestações anteriores';
  O('O8', 'Recém-nascido pós-termo (> 42 semanas)', QTD('rn_pos'));
  O('O9', 'Recém-nascido macrossômico (> 4000 g)', QTD('rn_4000'));
  O('O10', 'Recém-nascido com baixo peso (< 2500 g)', QTD('rn_2500'));
  O('O11', 'Histórico de pré-eclâmpsia', S('preeclampsia', SN, { inline: true })).head2 = 'Intercorrências';
  O('O12', 'Restrição de crescimento fetal', S('rcf', SN, { inline: true }));
  O('O13', 'Ganho ponderal > 12 kg na gestação anterior', S('ganho12', SN, { inline: true }));
  O('O14', 'Complicação no puerpério', S('compl_puer', SN, { inline: true }));
  O('O15', 'Psicose puerperal / depressão pós-parto', S('psicose_puer', SN, { inline: true }));
  O('O16', 'Amamentação por menos de 6 meses', S('amament6', SN, { inline: true })).head2 = 'Amamentação';
  O('O17', 'Histórico de mastite', S('mastite', SN, { inline: true }));
  const nulig = (d) => d.genero === 'Masculino' || d.gest_prev === '0';
  obst.forEach((it) => { it.hideIf = it.n === 'O1' ? ((d) => d.genero === 'Masculino') : nulig; });
  ant1.items.push(...obst);
  {
    const novos = [];
    const A1 = (nulo, ...a) => { const it = I(...a); it.t1 = true; it.hideIf = (d) => !tri1(d) || (nulo && d.gest_prev === '0'); novos.push(it); return it; };
    const ABO = ['A', 'B', 'AB', 'O', 'Não sabe'], RH = [{ v: '+', label: 'Rh +' }, { v: '-', label: 'Rh -' }, 'Não sabe'];
    A1(false, 'T1', 'Tipo sanguíneo da gestante', S('abo_mae', ABO), S('rh_mae', RH)).head2 = '1º Trimestre: tipagem, Rh e mamas';
    A1(false, 'T2', 'Tipo sanguíneo do pai do embrião/feto', S('abo_pai', ABO), S('rh_pai', RH));
    A1(false, 'T3', 'Isoimunização Rh', S('isoimun', ['Sim', 'Não', 'Não sabe'], { inline: true }));
    A1(false, 'T4', 'Mamilo invertido', S('mamilo_inv', SN, { inline: true }));
    A1(false, 'T5', 'Alteração de mamas (cirurgia)', S('cir_mama', SN, { inline: true }));
    A1(true, 'T6', 'Histórico de gemelaridade', S('gemelar_hist', SN, { inline: true })).head2 = '1º Trimestre: histórico obstétrico complementar';
    A1(true, 'T7', 'Acretismo placentário', S('acretismo', SN, { inline: true }));
    A1(true, 'T8', 'Incompetência istmocervical', S('iic', SN, { inline: true }));
    A1(true, 'T9', 'Mortes neonatais', N('morte_neo_prec', { label: 'Precoces (< 7 dias)', w: 'xs' }), N('morte_neo_tard', { label: 'Tardias (7 a 28 dias)', w: 'xs' }));
    A1(true, 'T10', 'Histórico de recém-nascido com', M('rn_hist', ['Icterícia', 'Transfusão', 'Hipoglicemia', 'Infecção', 'Nenhuma dessas'], { excl: 'Nenhuma dessas' }));
    const tip = novos.splice(0, 5);
    ant1.items.push(...novos);
    obst.forEach((it) => { it.t1ant = true; }); novos.forEach((it) => { it.t1ant = true; });

    const obj = [];
    const B1 = (...a) => { const it = I(...a); it.t1 = true; it.hideIf = (d) => !tri1(d); obj.push(it); return it; };
    const SNQ = ['Não', 'Sim'], EX = ['Solicitado', 'Avaliado', 'Não'];
    Object.assign(B1('OB1', 'Peso pré-gestacional (peso anterior)', N('peso_pre', { unit: 'kg' })), { head: 'Estado nutricional' });
    B1('OB2', 'IMC pré-gestacional', N('imc_pre', { unit: 'kg/m²', auto: true }), NOTE('imcPreTxt'));
    Object.assign(B1('OB3', 'Ganho ponderal até 13 semanas', N('ganho_pond', { unit: 'kg', auto: true }), S('ganho_cls', ['Adequado', 'Abaixo do recomendado', 'Acima do recomendado'], { auto: true }), NOTE('ganhoTxt')), { desc: 'Até 13 semanas: IMC < 18,5: 0,2 a 1,2 kg; 18,5 a 24,9: -1,8 a 0,7 kg; 25 a 29,9: -1,6 a -0,05 kg; ≥ 30: -1,6 a -0,05 kg.' });
    B1('OB4', 'Frequência respiratória (FR)', N('fr', { unit: 'rpm', w: 'xs' })).head = 'Avaliação obstétrica';
    B1('OB5', 'Batimentos cardiofetais (BCF) e altura uterina (AU)', N('bcf', { label: 'BCF', unit: 'bpm', w: 'xs' }), N('au', { label: 'AU', unit: 'cm', w: 'xs' }), M('intrapelvico', ['BCF e AU intrapélvicos']));
    B1('OB6', 'Urina (eliminação)', S('urina_elim', ['Normal', 'Alterada'], { inline: true }));
    B1('OB7', 'Eliminação intestinal', S('intestino', ['Regular', { v: 'Irregular', sub: N('intestino_dias', { label: 'Dias sem evacuar', w: 'xs' }) }]));
    B1('OB8', 'Palpação de pescoço, região cervical e axilar alterada', S('palp_cerv', SNQ, { inline: true })).head = 'Exame físico obstétrico';
    B1('OB9', 'Mucosa ocular', M('mucosa_oc', ['Normocorada', 'Hipocorada', 'Hidratada']));
    B1('OB10', 'Alterações de pele na gestação', M('pele_gest', ['Pitiríase versicolor', 'Cloasma', 'Estrias', 'Linha nigra']));
    B1('OB12', 'Linfonodos inguinais', S('linf_ing', ['Impalpáveis', 'Palpáveis'], { inline: true }));
    B1('OB13', 'Abdome gestacional', M('abd_gest', ['Inalterado', 'Distendido', 'Estrias'], { excl: 'Inalterado' }));
    B1('OB14', 'Varizes', S('varizes', SNQ, { inline: true }));
    B1('OB15', 'Queixas vaginais', M('queixa_vag', ['Sem queixas', 'Leucorreia', 'Prurido', 'Odor fétido', 'Sangramento', 'Edema das glândulas de Bartholin'], { excl: 'Sem queixas' }));
    B1('OB16', 'MMSS ou face com edemas', S('edema_sup', ['Não', { v: 'Sim', sub: N('edema_sup_cruz', { label: '+', unit: '/+4', w: 'xs' }) }]));
    B1('OB17', '1ª bateria de exames (até 12 semanas)', S('bateria1', ['Solicitada', 'Avaliada', 'Não'], { inline: true })).head = 'Exames do 1º trimestre';
    B1('OB18', 'Teste rápido do 1º trimestre (até 12 semanas)', S('tr1', ['Realizado', 'Não realizado'], { inline: true }));
    B1('OB19', 'USG do 1º trimestre (7 a 10 semanas)', S('usg1', EX, { inline: true }));
    B1('OB20', 'USG morfológica do 1º trimestre (11 a 14 semanas)', S('usg_morf', EX, { inline: true }));
    tip.slice(3).forEach((it) => { delete it.t1ant; obj.push(it); });
    {
      const med = SECTIONS.find((x) => x.id === 'medidas');
      ['peso_pre', 'imc_pre', 'ganho_pond', 'bcf'].forEach((id) => { const k = obj.findIndex((it) => it.parts.some((q) => q.id === id)); const it = obj.splice(k, 1)[0]; delete it.head; med.items.push(it); });
      let nx = 0;
      obj.forEach((it, i) => { const ex = it.parts.some((q) => ['bateria1', 'tr1', 'usg1', 'usg_morf'].includes(q.id)); it.n = ex ? 'EX' + (++nx) : 'OB' + (i + 1); delete it.head; });
    }
    SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'saude'), 0, { group: 'Subjetivo', groupTitle: 'Subjetivo — Gestação (1º Trimestre)', id: 'gestsub', title: 'Gestação atual: 1º Trimestre', nav: 'Gestação',
      items: GS.map(([id, q, , opts, head, lista], i) => {
        const it = I('SG' + (i + 1), q, (id === 'gs_diag' ? M : S)(id, opts));
        if (lista) { it.parts.push(LIST(id + '_lista', { label: lista, add: 'Adicionar linha', item: 'Registro' })); LISTCTRL[id + '_lista'] = id; TC_LISTS_GS.push(id + '_lista'); }
        if (head) it.head = head; it.t1 = true; it.hideIf = (d) => !tri1(d);
        if (id === 'gs_manteve') OFF(it, (d) => d.gs_medcont === 'Não', 'Desativado: a gestante não fazia uso contínuo de medicamentos antes da gravidez (item anterior = Não).');
        return it;
      }).concat([tip[0], tip[2], tip[1]].map((it, j) => { delete it.head2; delete it.t1ant; it.n = 'SG' + (GS.length + 1 + j); if (j === 0) it.head = 'Tipagem sanguínea e Rh';
        if (j === 1) OFF(it, (d) => d.rh_mae === '+', 'Desativado: gestante com Rh + (item de tipo sanguíneo da gestante); a isoimunização Rh se aplica a Rh negativo.'); return it; })) });
    {
      const cad = SECTIONS.find((x) => x.id === 'cadastro'), k6 = cad.items.findIndex((it) => it.parts.some((p) => p.id === 'gestante'));
      const mk = (n, q, id) => { const it = I(n, q, S(id, ['Sim', 'Não'], { inline: true })); it.t1 = true; it.fixo = true; it.hideIf = (d) => d.gestante !== 'Sim' || d.genero === 'Masculino'; return it; };
      cad.items.splice(k6 + 1, 0, mk('6a', 'Gestação foi planejada?', 'gest_planej'), mk('6b', 'Gestação desejada?', 'gest_desej'), mk('6c', 'Primeira consulta iniciada, oportunamente, até a 12ª semana?', 'gest_oport'));
    }
    SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'medidas') + 1, 0, { group: 'Objetivo', id: 'obst1t', title: 'Exames do 1º Trimestre', nav: 'Exames 1ºT', items: obj });
    // gestante sem HAS/DIA: circunferências de adulto não fazem parte do roteiro obstétrico
    SECTIONS.find((x) => x.id === 'medidas').items.forEach((it) => { if (it.parts.some((q) => ['ca', 'cb', 'cp', 'ca_risco', 'cb_risco', 'cp_risco', 'cp_idoso', 'imc30', 'creat', 'rca'].includes(q.id))) it.hideIf = (d) => tri1(d) && !condOn(d); });
  }
  { const cp = ant1.items.find((it) => it.parts.some((q) => q.id === 'comorb')).parts[0]; cp.opts.sort((x, y) => x.label.localeCompare(y.label, 'pt-BR', { sensitivity: 'base' })); }
  ant1.items[0].head = 'Geral';
  ant1.items.find((it) => it.parts.some((p) => p.id === 'comorb')).head = 'Histórico de Condições de Saúde';
  const FAM = ['Hipertensão Arterial', 'Diabetes Mellitus', 'Dislipidemia', 'Obesidade', 'AVC', 'IAM', 'ICC', 'Arritmias', 'Doença Renal', 'Neoplasia', 'Depressão', 'Sofrimento Mental', 'Hipotireoidismo', 'Osteoporose', 'Anemias', 'Hiperferritinemia', 'Asma', 'Epilepsia', 'Tuberculose', 'Doença de Chagas', 'Câncer de Mama', 'Câncer de Próstata', 'Câncer Colorretal', 'Dependência Química'];
  SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'ident'), 1);
  SECTIONS.find((x) => x.id === 'saude').groupTitle = 'Subjetivo — Condições de Saúde e Tratamento';
  const k = SECTIONS.findIndex((s) => s.id === 'saude');
  SECTIONS.splice(k, 0, ant1);
  { const iq = SECTIONS.findIndex((x) => x.id === 'comorb'); const q = SECTIONS.splice(iq, 1)[0]; q.nav = 'Queixas'; SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'estilo') + 1, 0, q); }
  { const gs = SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'gestsub'), 1)[0]; SECTIONS.splice(SECTIONS.findIndex((x) => x.id === 'saude'), 0, gs); }
  { const nm = nutModelo(), at = SECTIONS.findIndex((x) => x.id === 'gestsub');
    SECTIONS.splice(at, 0,
      { group: 'Subjetivo', groupTitle: 'Subjetivo — Nutrição (APS)', id: 'nutsub', title: 'Subjetivo nutricional', nav: 'Subj. Nutrição', items: nm.sub },
      { group: 'Objetivo', groupTitle: 'Objetivo — Avaliação nutricional (APS)', id: 'nutobj', title: 'Objetivo nutricional', nav: 'Obj. Nutrição', items: nm.obj }); }
  // numeração por capítulo: cada capítulo recomeça em 1 (Objetivo mantém a sua)
  const chap = (s) => (s.group === 'Antecedentes' ? s.id : s.group);
  const cnt = {};
  SECTIONS.forEach((s) => { if (s.group === 'Objetivo') return; s.items.forEach((it) => { if (it.fixo || s.id === 'gestsub') return; const key = chap(s); cnt[key] = (cnt[key] || 0) + 1; (SN_MAP[key] = SN_MAP[key] || {})[it.n] = String(cnt[key]); it.n = String(cnt[key]); }); });
  const OLD = {};
  Object.values(SN_MAP).forEach((m) => Object.assign(OLD, m));
  const fix = (t, key) => t.replace(/item (\d+[a-z]?)(?= \(| do Subjetivo)/g, (m, x) => 'item ' + ((SN_MAP[key] || {})[x] || x));
  SECTIONS.forEach((s) => s.items.forEach((it) => {
    if (it.offMsg) it.offMsg = fix(it.offMsg, 'Subjetivo');
    if (it.label && /do Subjetivo/.test(it.label)) it.label = fix(it.label, 'Subjetivo');
  }));
  { let n = 0; SECTIONS.forEach((s) => { if (s.group !== 'Objetivo') return; s.items.forEach((it) => { if (/^\d+$/.test(it.n)) { it.n = String(++n); } if (/^\d+$/.test(it.n)) it.parts.forEach((q) => { if (q.id) OBJ_N[q.id] = it.n; }); }); }); }
  SN_MAP.gen = 'Identificação do Paciente';
  SECTIONS.unshift(SEG_SECTION);
  SECTIONS.unshift({ group: 'Tipo', groupTitle: 'Tipo de Consulta', id: 'tipo', title: 'Tipo de consulta', nav: 'Tipo', items: [I('T', 'Tipo de consulta (opção única)', S('tipo_consulta', TIPO_OPTS)), Object.assign(OFF(I('C', 'Profissional do atendimento (APS)', S('comp_area', ['Profissional da Nutrição', 'Profissional da Pediatria'], { inline: true })), (d) => !['prim', 'seg'].includes(tipoKey(d.tipo_consulta)), 'Desativado: escolha a Primeira Consulta ou a Consulta de Seguimento.'), { hideIf: (d) => d.formulario !== 'APS' }), Object.assign(OFF(I('P', 'Data do parto', D('dparto', { label: 'Data do parto' }), NOTE('puerTxt')), (d) => tipoKey(d.tipo_consulta) !== 'puer', 'Desativado: aplica-se à Consulta Puerperal.'), { hideIf: (d) => (d.formulario && d.formulario !== 'eSF') })] });
})();

/* ====================================================================
   PERFIL GESTANTE 1º TRIMESTRE (até 13 semanas e 6 dias)
   Ativa na Primeira Consulta e na Consulta de Seguimento (subsequente) da eSF.
   ==================================================================== */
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

const AUTO_IDS = ['nu_imc', 'nu_var', 'nu_rca', 'imc_pre', 'ganho_pond', 'ganho_cls', 'idade', 'imc', 'imc30', 'ca_elev', 'ca_risco', 'cb_risco', 'cp_risco', 'cp_idoso', 'rca', 'rca_cls', 'dm_auto', 'pe_risco'];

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

/* ---------- cálculos automáticos ---------- */

function parseAnterior(txt) {
  if (_paMemo && _paMemo.k === txt) return _paMemo.v;
  const v = parseAnterior0(txt);
  _paMemo = { k: txt, v };
  return v;
}
function parseAnterior0(txt) {
  const t0 = String(txt || '').replace(/\*/g, '');
  if (!t0.trim()) return null;
  const t = t0;
  const num = (re) => { const m = t.match(re); return m ? parseFloat(m[1].replace(',', '.')) : null; };
  const pm = t.match(/press[aã]o arterial de (\d{2,3}) x (\d{2,3})/i);
  const sigs = [];
  const mk = t.match(/sinaliza[cç][õo]es de continuidade:\s*([^\n]*)/i);
  if (mk) {
    const line = mk[1], low = line.toLowerCase();
    SIG.forEach((sg) => {
      const i = low.indexOf(sg.label.toLowerCase());
      if (i < 0) return;
      const rest = line.slice(i + sg.label.length);
      const dm = rest.match(/^\s*\(([^)]*)\)/);
      sigs.push({ label: sg.label, det: dm ? dm[1].trim() : '' });
    });
  }
  const mm = t.match(/metas de autocuidado pactuadas:\s*([^\n]*)/i);
  const metas = mm ? mm[1].replace(/\.\s*$/, '').split(';').map((x) => x.split(' — ')[0].trim()).filter(Boolean) : [];
  const mo = t.match(/conformes com o perfil de refer[eê]ncia:\s*([^\n]*)/i);
  const okRef = mo ? mo[1].replace(/\.\s*$/, '').split(';').map((x) => x.trim()).filter(Boolean) : [];
  const rm = t.match(/retorno em ([^;.\n]+)/i);
  // SOAPP v1: as respostas anteriores vêm somente da linha "Registro para o seguimento",
  // que agora é visível e copiada junto com o texto. A antiga reconstrução por semelhança
  // de frases (reconstructRec) gerava respostas falsas e travava a tela por vários segundos.
  const rec = recParse(t);
  {
    if (Object.keys(rec).length && (!mk || !sigs.length)) {
      try {
        const dd = {};
        Object.keys(rec).forEach((id) => { const p = recPart(id); dd[id] = p && p.t === 'multi' ? rec[id].split('|') : rec[id]; });
        if (pm) { dd.pa_s = pm[1]; dd.pa_d = pm[2]; }
        [['peso', /\bpeso de ([\d.,]+) kg/i], ['ca', /circunfer[eê]ncia abdominal de ([\d.,]+) cm/i], ['glicemia', /glicemia de ([\d.,]+) mg/i], ['fc', /frequ[eê]ncia card[ií]aca de ([\d.,]+) bpm/i], ['spo2', /SpO₂\) de ([\d.,]+)%/i], ['altura', /altura de ([\d.,]+) cm/i]].forEach(([k, re]) => { const m = t.match(re); if (m) dd[k] = m[1].replace(',', '.'); });
        const cc = calc(dd);
        if (!sigs.length) sigActive(dd, cc).filter((x) => !BEXCL.includes(x.sg.label)).forEach((x) => sigs.push({ label: x.sg.label, det: x.det ? _clean(x.det) : '' }));
        if (!okRef.length) refStatus(dd, cc).filter((r) => r.st === 'ok').forEach((r) => okRef.push(r.sg.label));
      } catch (e) { /* ignora */ }
    }
  }
  return {
    sigs, metas, okRef, pend: sigs.map((x) => x.label),
    sys: pm ? +pm[1] : null, dia: pm ? +pm[2] : null,
    peso: num(/\bpeso de ([\d.,]+) kg/i), imc: num(/IMC de ([\d.,]+)/i), ca: num(/circunfer[eê]ncia abdominal de ([\d.,]+) cm/i),
    altura: num(/\baltura de ([\d.,]+) cm/i),
    cb: num(/circunfer[eê]ncia do bra[cç]o de ([\d.,]+) cm/i), cp: num(/circunfer[eê]ncia da panturrilha de ([\d.,]+) cm/i),
    glic: num(/glicemia de ([\d.,]+) mg/i), fc: num(/frequ[eê]ncia card[ií]aca de ([\d.,]+) bpm/i), spo2: num(/SpO₂\) de ([\d.,]+)%/i),
    retorno: rm ? rm[1].trim() : '',
    rec,
  };
}

/* ====================================================================
   REGISTRO DE RESPOSTAS E COMPARAÇÃO LONGITUDINAL (consulta de seguimento)
   ==================================================================== */
const REC_SKIP = ['medidas', 'rotina', 'metas', 'texto', 'seguim', 'cadastro', 'cidadao', 'tipo'];
const REC_GROUPS = ['Subjetivo', 'Objetivo'];
function recBuild(d) {
  const out = [];
  SECTIONS.forEach((sec) => {
    const ant = sec.id === 'cidadao' && tri1(d);
    if (!ant && (!REC_GROUPS.includes(sec.group) || (REC_SKIP.includes(sec.id) && !secLivre(sec.id, d)))) return;
    sec.items.forEach((it) => (ant && !it.t1ant ? [] : it.parts).forEach((p) => {
      if (!p.id || !['single', 'multi', 'num'].includes(p.t) || AUTO_IDS.includes(p.id)) return;
      const v = d[p.id];
      if (!_has(v)) return;
      const val = Array.isArray(v) ? v.map((x) => String(x).replace(/[;=|]/g, ',')).join('|') : String(v).replace(/[;=|]/g, ',');
      out.push(p.id + '=' + val);
    }));
  });
  return out.join('; ');
}
function recParse(t) {
  const m = String(t || '').replace(/⟦\/?h⟧/g, '').replace(/\*/g, '').match(/registro para o seguimento:\s*([^\n]*)/i);
  const rec = {};
  if (!m) return rec;
  m[1].split(/;\s*/).forEach((kv) => { const i = kv.indexOf('='); if (i > 0) rec[kv.slice(0, i).trim()] = kv.slice(i + 1).trim().replace(/\.$/, ''); });
  return rec;
}

/* ---- reconhecimento das respostas a partir do texto colado (sem a linha de registro) ----
   Para cada opção do questionário, gera-se o texto do Subjetivo/Objetivo que ela produz e guarda-se o
   trecho que a identifica; ao colar o texto da consulta anterior, procura-se cada trecho. */
let _recTab = null;
function recTable() {
  if (_recTab) return _recTab;
  const parts = [];
  SECTIONS.forEach((sec) => {
    if (!REC_GROUPS.includes(sec.group) || REC_SKIP.includes(sec.id)) return;
    sec.items.forEach((it) => it.parts.forEach((p) => { if (p.id && !it.t1 && ['single', 'multi', 'num'].includes(p.t) && !AUTO_IDS.includes(p.id)) parts.push(p); }));
  });
  const RICH = { has: 'Sim', dia: 'Sim', insulina: 'Sim, todos os dias conforme prescrito', exercicio: 'Sim, regularmente' };
  const ctxs = [{}, Object.assign({ genero: 'Masculino' }, RICH), Object.assign({ genero: 'Feminino' }, RICH)];
  const nt = (d) => { try { const n = narrative(d, calc(d)); return ((n.subjetivo || '') + '\n' + (n.objetivo || '')).replace(/\*/g, '').replace(/\s+/g, ' ').trim(); } catch (e) { return null; } };
  const clean = (x) => x.toLowerCase().replace(/^(e|,)\s+/, '').replace(/[\s.,;]+$/, '').trim();
  const diff = (a, b) => {
    if (a === null || b === null || a === b) return '';
    const x = a.split(' '), y = b.split(' ');
    let i = 0; while (i < x.length && i < y.length && x[i] === y[i]) i++;
    let j = 0; while (j < x.length - i && j < y.length - i && x[x.length - 1 - j] === y[y.length - 1 - j]) j++;
    const f = clean(y.slice(i, y.length - j).join(' '));
    return f.length >= 5 ? f : '';
  };
  const tab = [];
  const trim = (f) => f.replace(/^(e|,)\s+/, '').replace(/[\s.,;]+$/, '');
  parts.forEach((p) => {
    const vals = p.t === 'num' ? ['987'] : (p.opts || []).map((o) => (typeof o === 'string' ? o : o.v));
    const F = vals.map(() => new Set()), AP = vals.map(() => ''); let APB = '';
    ctxs.forEach((cx) => {
      const base = nt(cx);
      try { const a = assess(cx, calc(cx)); APB += ' ' + (a.avaliacao + ' ' + a.plano).replace(/\*/g, '').replace(/\s+/g, ' ').toLowerCase(); } catch (e) { /* ignora */ }
      const per = vals.map((v, k) => {
        const dv = Object.assign({}, cx, { [p.id]: p.t === 'multi' ? [v] : v });
        try { const a = assess(dv, calc(dv)); AP[k] += ' ' + (a.avaliacao + ' ' + a.plano).replace(/\*/g, '').replace(/\s+/g, ' ').toLowerCase(); } catch (e) { /* ignora */ }
        const f = diff(base, nt(dv));
        if (f) F[k].add(f);
        if (p.t === 'multi' && vals.length > 1) {
          const f0 = k === 0 ? vals[1] : vals[0];
          const g = diff(nt(Object.assign({}, cx, { [p.id]: [f0] })), nt(Object.assign({}, cx, { [p.id]: [f0, v] })));
          if (g) F[k].add(g);
        }
        return f;
      });
      if (p.t === 'single' && per.filter(Boolean).length >= 2) {
        // trecho que distingue a opção: remove a abertura da frase comum às opções
        const ws = per.map((f) => (f ? f.split(' ') : null));
        const ref = ws.find(Boolean); let pre = ref.length;
        ws.forEach((w) => { if (!w) return; let i = 0; while (i < pre && i < w.length && w[i] === ref[i]) i++; pre = Math.min(pre, i); });
        ws.forEach((w, k) => { if (!w) return; for (let n = 0; n <= 2; n++) { const st = pre - n; if (st < 0) continue; const core = trim(w.slice(st).join(' ')); if (core.length >= (n === 0 ? 14 : 5) && core !== per[k]) F[k].add(core); } });
      }
      if (p.t === 'num' && per[0]) {
        const w = per[0].split(' '), ix = w.findIndex((x) => x.includes('987'));
        if (ix > 0) for (let n = 1; n <= 3; n++) if (ix - n >= 0) F[0].add(trim(w.slice(ix - n).join(' ')));
      }
    });
    vals.forEach((v, k) => { [...F[k]].forEach((f) => { const ff = f.replace('987', ''); if (f.length < 40 && (APB.includes(ff) || vals.some((_, j) => j !== k && AP[j].includes(ff)))) F[k].delete(f); }); });
    vals.forEach((v, k) => { if (F[k].size) tab.push({ id: p.id, t: p.t, v: p.t === 'num' ? '' : v, frags: [...F[k]] }); });
  });
  return (_recTab = tab);
}
function reconstructRec(txt) {
  const rec = {};
  const T = String(txt || '').replace(/\*/g, '').replace(/\s+/g, ' ').toLowerCase();
  if (T.length < 20) return rec;
  const san = (v) => String(v).replace(/[;=|]/g, ',').replace(/\.$/, '');
  const by = {};
  recTable().forEach((e) => { (by[e.id] = by[e.id] || []).push(e); });
  Object.keys(by).forEach((id) => {
    const es = by[id];
    if (es[0].t === 'num') {
      for (const f of es[0].frags) {
        const rx = new RegExp(f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace('987', '([\\d.,]+)'));
        const m = T.match(rx);
        if (m && m[1]) { rec[id] = m[1].replace(',', '.').replace(/[.]$/, ''); break; }
      }
      return;
    }
    const hits = [];
    es.forEach((e) => { let L = 0; e.frags.forEach((f) => { if (T.includes(f) && f.length > L) L = f.length; }); if (L) hits.push({ e, L, fr: e.frags.filter((f) => T.includes(f)) }); });
    if (!hits.length) return;
    if (es[0].t === 'single') { hits.sort((a, b) => b.L - a.L); rec[id] = san(hits[0].e.v); return; }
    const keep = hits.filter((h) => !hits.some((o) => o !== h && o.L > h.L && h.fr.every((f) => o.fr.some((g) => g.includes(f)))));
    rec[id] = keep.map((h) => san(h.e.v)).join('|');
  });
  Object.assign(rec, recObst(T));
  {
    const m = T.match(/queixas referidas(?: por sistema)?: (.+?)\.(?: |$)/), q = recPart('queixas');
    if (m && q) {
      const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const achadas = q.opts.filter((o) => !/Nenhuma queixa/.test(o.v) && new RegExp('(^|, | e |: )' + esc(o.label.toLowerCase()) + '(?=$|,|;| e | de grau | nas | nos )').test(m[1])).map((o) => o.v);
      if (achadas.length) rec.queixas = achadas.join('|'); else delete rec.queixas;
    } else if (T.includes('nega queixas no momento') && q) { const n = q.opts.find((o) => /Nenhuma queixa/.test(o.v)); if (n) rec.queixas = n.v; }
  }
  return rec;
}
/* leitor das frases do 1º trimestre (T = texto em minúsculas, espaços simples) */
function recObst(T) {
  const r = {};
  const n = (id, re) => { const m = T.match(re); if (m) r[id] = m[1].replace(',', '.'); };
  const one = (id, pairs) => { const p = pairs.find((x) => T.includes(x[0])); if (p) r[id] = p[1]; };
  const multi = (id, txt) => { const q = recPart(id); if (!q || !txt) return; const v = q.opts.map((o) => (typeof o === 'string' ? o : o.v)).filter((o) => txt.includes(o.toLowerCase())); if (v.length) r[id] = v.join('|'); };
  const ini = T.indexOf('avaliação obstétrica do 1º trimestre:');
  if (ini >= 0) {
    n('peso_pre', /peso pré-gestacional de ([\d.,]*\d)/); n('fr', /frequência respiratória de (\d+) rpm/); n('bcf', /batimentos cardiofetais de (\d+) bpm/); n('au', /altura uterina de ([\d.,]*\d) cm/);
    n('intestino_dias', /intestinal irregular \((\d+) dia/); n('edema_sup_cruz', /edema em mmss ou face \(\+(\d)/);
    if (T.includes('bcf e altura uterina intrapélvicos')) r.intrapelvico = 'BCF e AU intrapélvicos';
    one('urina_elim', [['eliminação urinária normal', 'Normal'], ['eliminação urinária alterada', 'Alterada']]);
    one('intestino', [['eliminação intestinal irregular', 'Irregular'], ['eliminação intestinal regular', 'Regular']]);
    one('palp_cerv', [['sem alterações à palpação', 'Não'], ['alteração à palpação de pescoço', 'Sim']]);
    one('linf_ing', [['linfonodos inguinais impalpáveis', 'Impalpáveis'], ['linfonodos inguinais palpáveis', 'Palpáveis']]);
    one('varizes', [['ausência de varizes', 'Não'], ['presença de varizes', 'Sim']]);
    one('edema_sup', [['sem edema em mmss ou face', 'Não'], ['edema em mmss ou face', 'Sim']]);
    const bloco = T.slice(ini).split('exames do 1º trimestre:')[0];
    const seg = (re) => { const m = bloco.match(re); return m ? m[1] : ''; };
    multi('mucosa_oc', seg(/mucosa ocular ([^;.]+)/)); multi('pele_gest', seg(/achados cutâneos: ([^;.]+)/)); multi('torax', seg(/tórax: ([^;.]+)/)); multi('abd_gest', seg(/abdome gestacional: ([^;.]+)/));
    if (bloco.includes('sem queixas vaginais')) r.queixa_vag = 'Sem queixas'; else multi('queixa_vag', seg(/queixas vaginais: ([^;.]+)/));
  }
  one('bateria1', [['1ª bateria de exames solicitada', 'Solicitada'], ['1ª bateria de exames avaliada', 'Avaliada'], ['1ª bateria de exames sem solicitação', 'Não']]);
  one('tr1', [['teste rápido do 1º trimestre não realizado', 'Não realizado'], ['teste rápido do 1º trimestre realizado', 'Realizado']]);
  [['usg1', 'usg do 1º trimestre'], ['usg_morf', 'usg morfológica do 1º trimestre']].forEach(([id, k]) => one(id, [[k + ' solicitado', 'Solicitado'], [k + ' avaliado', 'Avaliado'], [k + ' sem solicitação', 'Não']]));
  // pele (a ordem anatômica muda a frase do exame físico)
  if (ini >= 0) {
    const v = T.includes('pele íntegra') ? ['Íntegra'] : [];
    const m = T.match(/pele (?:íntegra e )?com (.+?)(?:, turgor|, perfusão|, olhos|, conjuntivas|\.)/);
    if (m) recPart('pele').opts.map((o) => (typeof o === 'string' ? o : o.v)).forEach((o) => { if (o !== 'Íntegra' && m[1].includes(o.toLowerCase())) v.push(o); });
    if (v.length) r.pele = v.join('|');
  }
  // gestação atual
  one('gest_oport', [['primeira consulta não iniciada oportunamente', 'Não'], ['primeira consulta iniciada oportunamente', 'Sim']]);
  one('gest_planej', [['gestação não planejada', 'Não'], ['gestação planejada: não', 'Não'], ['gestação planejada', 'Sim']]);
  one('gest_desej', [['gestação não desejada', 'Não'], ['gestação desejada: não', 'Não'], ['gestação desejada', 'Sim']]);
  GS.forEach(([id, , rot, opts]) => one(id, opts.slice().sort((a, b) => b.length - a.length).map((o) => [rot.toLowerCase() + ': ' + o.toLowerCase(), o])));
  gsLer(T, r);
  { const cap1 = (x) => x.charAt(0).toUpperCase() + x.slice(1); let m = T.match(/massa muscular (preservada|reduzida|suspeita de redução)/); if (m) r.nu_massa = cap1(m[1]); m = T.match(/força muscular (preservada|reduzida|não avaliada)/); if (m && T.includes('exame físico nutricional:')) r.nu_forca = cap1(m[1]); }
  // antecedentes (quando o texto de Antecedentes também é colado)
  const sn = (id, y, no) => one(id, [[no, 'Não'], [y, 'Sim']]);
  sn('isoimun', 'refere isoimunização rh', 'nega isoimunização rh'); sn('mamilo_inv', 'apresenta mamilo invertido', 'sem mamilo invertido'); sn('cir_mama', 'alteração de mamas por cirurgia', 'sem cirurgia mamária');
  sn('gemelar_hist', 'histórico de gemelaridade', 'sem histórico de gemelaridade'); sn('acretismo', 'histórico de acretismo', 'sem histórico de acretismo'); sn('iic', 'histórico de incompetência', 'sem histórico de incompetência');
  n('morte_neo_prec', /mortes neonatais precoces \(< 7 dias\): (\d+)/); n('morte_neo_tard', /mortes neonatais tardias \(7 a 28 dias\): (\d+)/);
  [['abo_mae', 'rh_mae', 'gestante'], ['abo_pai', 'rh_pai', 'pai']].forEach(([a, h, q]) => { const m = T.match(new RegExp('tipo sanguíneo d[ao] ' + q + ': (ab|a|b|o)?\\s*(rh (positivo|negativo))?[.]')); if (m) { if (m[1]) r[a] = m[1].toUpperCase(); if (m[3]) r[h] = m[3] === 'positivo' ? '+' : '-'; } });
  const rn = T.match(/histórico de recém-nascido com ((?:icterícia|transfusão|hipoglicemia|infecção)[^.]*)\./);
  if (rn) multi('rn_hist', rn[1]);
  return r;
}
let _paMemo = null;
function recPart(id) {
  for (const sec of SECTIONS) for (const it of sec.items) for (const p of it.parts) if (p.id === id) return p;
  return null;
}
function itemLabelOf(id) {
  for (const sec of SECTIONS) for (const it of sec.items) if (it.parts.some((p) => p.id === id)) return it.label;
  return id;
}
// problema = true quando a resposta é desfavorável. Modelos: [mantém ok, novo problema, resolvido, persiste]
const PB = {
  pa_meta: { bad: paBad, unk: (v) => /^Não sei/.test(v), t: ['mantém PA dentro da meta', 'meta de níveis pressóricos inadequada (antes dentro da meta)', 'níveis pressóricos agora dentro da meta', 'persistem níveis pressóricos fora da meta'] },
  pa_domic: { bad: domBad, t: ['mantém autoaferição regular da PA em domicílio', 'deixou de realizar a autoaferição regular da PA em domicílio', 'adoção da autoaferição regular da PA em domicílio', 'continua sem automonitoramento domiciliar regular da PA'] },
  glic_dom: { bad: glicBad, t: ['mantém glicemia capilar regular em domicílio', 'deixou de fazer glicemia capilar em domicílio', 'adoção da glicemia capilar regular em domicílio', 'continua sem glicemia capilar em domicílio'] },
  compreensao: { bad: compBad, unk: (v) => /^Prefiro/.test(v), t: ['mantém boa compreensão das DCNT', 'perdeu a boa compreensão das DCNT', 'passou a verbalizar boa compreensão das DCNT', 'continua sem boa compreensão das DCNT'] },
  esquece: { bad: esqBad, t: ['mantém adesão sem esquecimento de medicamentos', 'passou a esquecer ou interromper medicamentos', 'sem esquecimentos de medicamentos (melhora da adesão)', 'continua esquecendo ou sem tomar medicamentos'] },
  dif_fin: { bad: finBad, unk: (v) => /^Não uso/.test(v), t: ['mantém acesso financeiro aos medicamentos', 'nova dificuldade financeira para adquirir medicamentos', 'superou a dificuldade financeira para medicamentos', 'persiste a dificuldade financeira para medicamentos'] },
  automed: { bad: isSim, t: ['mantém sem automedicação', 'passou a usar automedicação, chás ou fitoterápicos', 'cessou a automedicação, chás ou fitoterápicos', 'mantém uso de automedicação, chás ou fitoterápicos'] },
  hipo: { bad: (v) => v !== 'Não', t: ['mantém sem hipoglicemia', 'nova ocorrência de hipoglicemia', 'sem hipoglicemia no período', 'persistem episódios de hipoglicemia'] },
  descomp: { bad: isSim, t: ['mantém sem descompensação aguda', 'nova descompensação aguda', 'sem nova descompensação aguda', 'persiste descompensação aguda'] },
  sedativos: { bad: isSim, t: ['mantém sem uso de sedativos', 'iniciou uso de sedativos', 'suspendeu o uso de sedativos', 'mantém uso de sedativos'] },
  fumante: { bad: (v) => v === 'Sim', t: ['mantém-se sem tabagismo', 'retomou o tabagismo', 'cessou o tabagismo', 'persiste o tabagismo'] },
  exercicio: { bad: (v) => /^Não/.test(v), t: ['mantém prática de exercício físico', 'interrompeu a prática de exercício físico', 'iniciou a prática de exercício físico', 'continua sedentário'] },
  limitacao: { bad: isSim, t: ['mantém sem limitação física', 'nova limitação física', 'sem limitação física atual', 'persiste a limitação física'] },
  dor_mov: { bad: (v) => v === 'Sim', t: ['mantém sem dor ao movimento', 'nova dor ao movimento', 'cessou a dor ao movimento', 'persiste a dor ao movimento'] },
  insulina: { bad: (v) => /^Sim, mas/.test(v), unk: (v) => /^Não uso/.test(v), t: ['mantém uso regular de insulina', 'passou a faltar doses de insulina', 'voltou a usar a insulina conforme prescrito', 'persistem falhas no uso de insulina'] },
  orient_ins: { bad: orientBad, t: ['mantém domínio da técnica de aplicação de insulina', 'passou a ter dúvidas na técnica de aplicação de insulina', 'sem dúvidas na técnica de aplicação (melhora)', 'persistem dúvidas na técnica de aplicação de insulina'] },
  rodizio: { bad: rodBad, t: ['mantém rodízio dos locais de aplicação', 'deixou de fazer rodízio regular dos locais de aplicação', 'passou a fazer rodízio dos locais de aplicação', 'continua sem rodízio regular dos locais de aplicação'] },
  estatina: { bad: statBad, t: ['mantém uso diário de estatina', 'interrompeu o uso de estatina', 'retomou o uso diário de estatina', 'continua sem uso regular de estatina'] },
  hba1c: { bad: (v) => labSt(v) === 'pos', unk: (v) => labSt(v) === 'unk', t: ['mantém HbA1c dentro da meta', 'HbA1c passou a ficar acima de 7%', 'HbA1c agora dentro da meta', 'persiste HbA1c acima de 7%'] },
  trig: { bad: (v) => labSt(v) === 'pos', unk: (v) => labSt(v) === 'unk', t: ['mantém triglicerídeos dentro da meta', 'triglicerídeos passaram a ficar acima de 150 mg/dL', 'triglicerídeos agora dentro da meta', 'persistem triglicerídeos acima de 150 mg/dL'] },
  hdl: { bad: (v) => labSt(v) === 'pos', unk: (v) => labSt(v) === 'unk', t: ['mantém HDL adequado', 'HDL passou a ficar abaixo de 40 mg/dL', 'HDL agora adequado', 'persiste HDL abaixo de 40 mg/dL'] },
  colest_h: { bad: (v) => labSt(v) === 'pos', unk: (v) => labSt(v) === 'unk', t: ['mantém colesterol total dentro da meta', 'colesterol total passou a ficar acima de 200 mg/dL', 'colesterol total agora dentro da meta', 'persiste colesterol total acima de 200 mg/dL'] },
  deficit: { bad: (v) => /^Relatado/.test(v), t: ['mantém sem dificuldade de memória ou para entender orientações', 'nova queixa de esquecimento ou dificuldade para entender orientações', 'sem queixa atual de esquecimento (melhora)', 'persiste queixa de esquecimento ou dificuldade para entender orientações'] },
  comunicacao: { bad: (v) => v !== 'Sim', t: ['mantém comunicação verbal satisfatória', 'piora da comunicação verbal', 'melhora da comunicação verbal', 'persiste dificuldade de comunicação verbal'] },
  emocional: { bad: (v) => /Ansioso|Angustiado|Choroso|Confuso/.test(v), t: ['mantém estado emocional estável', 'passou a apresentar alteração do estado emocional', 'estado emocional agora estável (melhora)', 'persiste alteração do estado emocional'] },
  memoria: { bad: (v) => v === 'Prejudicada', t: ['mantém memória preservada', 'piora da memória', 'melhora da memória', 'persiste memória prejudicada'] },
  sono: { bad: (v) => v !== 'Adequado', t: ['mantém sono adequado', 'passou a ter sono alterado', 'sono agora adequado (melhora)', 'persiste sono alterado'] },
  carbo: { bad: (v) => v === 'Simples', unk: (v) => /^Não sei/.test(v), t: ['mantém consumo de carboidratos integrais', 'passou a consumir mais carboidratos simples', 'passou a consumir mais carboidratos integrais', 'persiste maior consumo de carboidratos simples'] },
  halitose: { bad: (v) => v !== 'Ausente', t: ['mantém sem alteração no hálito', 'nova alteração no hálito', 'sem alteração no hálito (melhora)', 'persiste alteração no hálito'] },
  higiene: { bad: (v) => v === 'Regular' || v === 'Ruim', t: ['mantém boa apresentação de higiene', 'piora da apresentação de higiene', 'melhora da apresentação de higiene', 'persiste apresentação de higiene inadequada'] },
  dependencia: { bad: (v) => v !== 'Independente', t: ['mantém independência', 'maior dependência para as atividades', 'recuperou a independência', 'persiste dependência para as atividades'] },
  pe_ult: { bad: (v) => v === 'Nunca' || v === 'Há mais de 12 meses', t: ['mantém exame dos pés em dia', 'exame dos pés agora desatualizado', 'exame dos pés atualizado', 'exame dos pés continua pendente'] },
  fundo: { bad: (v) => v === 'Nunca fez' || v === 'Há mais de 12 meses', t: ['mantém fundo de olho em dia', 'fundo de olho agora desatualizado', 'fundo de olho atualizado', 'fundo de olho continua pendente'] },
};
const PBN = {
  exerc_freq: { bad: (n) => n < 3, f: (n) => (n === 1 ? '1 dia' : n + ' dias') + ' por semana', t: ['mantida frequência adequada de exercícios', 'redução da frequência de exercícios', 'melhora: frequência de exercícios agora adequada', 'frequência de exercícios continua insuficiente'] },
  hidrica: { bad: (n) => n < 1.5, f: (n) => String(n).replace('.', ',') + ' L por dia', t: ['mantida ingestão hídrica adequada', 'redução da ingestão hídrica', 'melhora: ingestão hídrica agora adequada', 'ingestão hídrica continua baixa'] },
};
function cmpPrev(d, pv) {
  const R = { fav: [], mant: [], pior: [], mud: [] };
  if (!pv || !pv.rec) return R;
  const SEGLBL = { hipo: 'hipoglicemia nos últimos 3 meses', hipo_perc: 'percepção dos sintomas de hipoglicemia', hipo_freq: 'episódios de hipoglicemia no mês', descomp: 'ida ao pronto-socorro ou internação por diabetes', fundo: 'fundo de olho', fundo_res: 'resultado do fundo de olho', phq1: 'humor: pouco interesse ou prazer', phq2: 'humor: sentir-se para baixo ou sem esperança', emocional: 'estado emocional', orientacao: 'conduta na conversa', deficit: 'dificuldade de memória ou de entender orientações', memoria: 'estado da memória', dependencia: 'autonomia para medicamentos, glicemia e consultas', higiene: 'higiene e aparência', comunicacao: 'comunicação', visual: 'visão', audicao: 'audição', paladar: 'paladar', halitose: 'hálito', dor: 'dor hoje', sedativos: 'uso de sedativos', sono: 'sono', sono_alt: 'o que atrapalha o sono', sono_horas: 'horas de sono', exercicio: 'exercício físico', exerc_freq: 'frequência de exercícios', hidrica: 'ingestão hídrica', limitacao: 'limitação física', forca: 'força muscular', dor_mov: 'dor ao movimento', refeicoes: 'refeições diárias', refeic_local: 'local das refeições', consumo: 'tipo de alimento predominante', carbo: 'tipo de carboidrato', suplementos: 'suplementos', pa_meta: 'controle da PA nas últimas consultas', pa_domic: 'monitorização domiciliar da PA', dac: 'história familiar de DAC precoce', insulina: 'uso de insulina', orient_ins: 'técnica de aplicação de insulina', quem_apl: 'quem aplica a insulina', rodizio: 'rodízio dos locais de aplicação', glic_dom: 'glicemia capilar em domicílio', hba1c: 'HbA1c dos últimos 12 meses', trig: 'triglicerídeos dos últimos 12 meses', hdl: 'HDL dos últimos 12 meses', colest_h: 'colesterol total dos últimos 12 meses', estatina: 'uso de estatina', dcnt_opts: 'outras DCNT', compreensao: 'compreensão das DCNT', esquece: 'esquecimento de medicamentos', dif_fin: 'acesso financeiro aos medicamentos', automed: 'automedicação, chás ou ervas' };
  const rec = pv.rec, lbl = (id) => SEGLBL[id] || itemLabelOf(id);
  const sh1 = (x) => String(x).replace(/^[^:]+:\s*/, '').trim();
  Object.keys(rec).forEach((id) => {
    if (id === 'queixas') return;
    const prevRaw = rec[id], cur = d[id];
    if (!_has(cur)) return;
    const curRaw = Array.isArray(cur) ? cur.join('|') : String(cur);
    const spec = PB[id], specN = PBN[id];
    if (specN) {
      const a = toNum(prevRaw), b2 = toNum(curRaw);
      if (a === null || b2 === null || isNaN(a) || isNaN(b2)) return;
      const ba = specN.bad(a), bb = specN.bad(b2), tx = specN.t[ba ? (bb ? 3 : 2) : (bb ? 1 : 0)] + ' (' + (a === b2 ? specN.f(b2) : specN.f(a) + ' → ' + specN.f(b2)) + ')';
      (ba ? (bb ? R.pior : R.fav) : (bb ? R.pior : R.mant)).push(tx);
      return;
    }
    if (spec && !(spec.unk && (spec.unk(prevRaw) || spec.unk(curRaw)))) {
      const ba = spec.bad(prevRaw), bb = spec.bad(curRaw);
      const tx = spec.t[ba ? (bb ? 3 : 2) : (bb ? 1 : 0)];
      if (!tx) return;
      (ba ? (bb ? R.pior : R.fav) : (bb ? R.pior : R.mant)).push(tx);
      return;
    }
    const isMulti = Array.isArray(cur);
    if (isMulti) {
      const P = prevRaw.split('|').filter(Boolean), C = cur;
      const keep = C.filter((x) => P.includes(x)), gone = P.filter((x) => !C.includes(x)), nw = C.filter((x) => !P.includes(x));
      const l = lbl(id).toLowerCase();
      if (keep.length) R.mant.push(l + ': mantido(s) ' + keep.map(sh1).join(', '));
      if (gone.length) R.mud.push(l + ': não mais referido(s) ' + gone.map(sh1).join(', '));
      if (nw.length) R.mud.push(l + ': novo(s) ' + nw.map(sh1).join(', '));
      return;
    }
    if (/^\d+([.,]\d+)?$/.test(prevRaw) && /^\d+([.,]\d+)?$/.test(curRaw)) { const a = toNum(prevRaw), b2 = toNum(curRaw); if (a !== b2) R.mud.push(lbl(id).toLowerCase() + ': ' + prevRaw + ' → ' + curRaw + ' (' + (b2 > a ? '+' : '') + String(Math.round((b2 - a) * 100) / 100).replace('.', ',') + ')'); else R.mant.push(lbl(id).toLowerCase() + ' sem variação (' + curRaw + ')'); return; }
    if (prevRaw === curRaw) return;
    R.mud.push(lbl(id).toLowerCase() + ': antes ' + prevRaw + '; agora ' + curRaw);
  });
  // queixas: evolução individual das anteriores + novas
  if (rec.queixas !== undefined) {
    const P = rec.queixas.split('|').filter((q) => q && !/Nenhuma queixa/.test(q));
    const per = [], par = [], ces = [];
    P.forEach((q, i) => { const st = d['segq_' + i]; const n = sh1(q).toLowerCase(); if (st === 'Cessou') ces.push(n); else if (st === 'Melhorou parcialmente') par.push(n); else if (st === 'Persiste') per.push(n); });
    const nw = _A(d.queixas).filter((x) => !P.includes(x) && !/Nenhuma queixa/.test(x)).map((x) => sh1(x).toLowerCase()).concat(_A(d.queixas_lista).map((x) => (x || '').trim().toLowerCase()).filter(Boolean));
    const lst = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
    if (ces.length) R.fav.push('cessou totalmente: ' + lst(ces));
    if (par.length) R.fav.push('melhora parcial de ' + lst(par));
    if (per.length) R.pior.push('persiste: ' + lst(per));
    if (nw.length) R.pior.push('traz nova queixa de sinais e sintomas: ' + lst(nw));
    const sem = P.filter((q, i) => !d['segq_' + i]).length;
    if (sem && (ces.length + par.length + per.length)) R.mud.push(sem + ' queixa(s) anterior(es) sem evolução informada');
  }
  if (pv.metas && pv.metas.length) {
    const cu = [], pa = [], nc = []; const lo = (m) => m.charAt(0).toLowerCase() + m.slice(1);
    pv.metas.forEach((m, i) => { const st = d['segm_' + i]; if (st === 'Cumpriu') cu.push(lo(m)); else if (st === 'Cumpriu parcialmente') pa.push(lo(m)); else if (st === 'Não cumpriu') nc.push(lo(m)); });
    if (cu.length) R.fav.push('meta(s) de autocuidado cumprida(s): ' + cu.join(', '));
    if (pa.length) R.mud.push('meta(s) de autocuidado cumprida(s) parcialmente: ' + pa.join(', '));
    if (nc.length) R.pior.push('meta(s) de autocuidado não cumprida(s): ' + nc.join(', '));
    const sem = pv.metas.filter((m, i) => !d['segm_' + i]).length;
    if (sem && (cu.length + pa.length + nc.length)) R.mud.push(sem + ' meta(s) de autocuidado sem avaliação de adesão');
  }
  return R;
}
function segCompare(d, c) {
  const pv = parseAnterior(d.seg_texto);
  if (!pv) return { pv: null, lines: [] };
  const f = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  const cur = { peso: toNum(d.peso), imc: toNum(c.imc), ca: toNum(d.ca), glic: toNum(d.glicemia), fc: toNum(d.fc), spo2: toNum(d.spo2), sys: toNum(d.pa_s), dia: toNum(d.pa_d) };
  const ok = (x) => x !== null && x !== undefined && !isNaN(x);
  const lines = [];
  const cmp = (label, a, b, unit, lowerBetter, tol) => {
    if (!ok(a) || !ok(b)) return;
    const dlt = b - a;
    let tr = Math.abs(dlt) <= tol ? 'estável' : lowerBetter === null ? (dlt > 0 ? 'aumento' : 'redução') : ((dlt < 0) === lowerBetter ? 'melhora' : 'piora');
    lines.push(label + ': ' + f(a) + ' → ' + f(b) + ' ' + unit + ' (' + (dlt > 0 ? '+' : '') + f(dlt) + '; ' + tr + ')');
  };
  if (ok(pv.sys) && ok(cur.sys)) {
    const ds = cur.sys - pv.sys, dd = ok(pv.dia) && ok(cur.dia) ? cur.dia - pv.dia : 0;
    const tr = Math.abs(ds) <= 5 && Math.abs(dd) <= 5 ? 'estável' : (ds <= 0 && dd <= 0) ? 'melhora' : (ds >= 0 && dd >= 0) ? 'piora' : 'variação mista';
    lines.push('PA: ' + pv.sys + ' x ' + pv.dia + ' → ' + cur.sys + ' x ' + cur.dia + ' mmHg (' + tr + ')');
  }
  cmp('Peso', pv.peso, cur.peso, 'kg', null, 0.5);
  cmp('IMC', pv.imc, cur.imc, 'kg/m²', null, 0.2);
  cmp('Circunferência abdominal', pv.ca, cur.ca, 'cm', true, 1);
  cmp('Glicemia capilar', pv.glic, cur.glic, 'mg/dL', true, 10);
  cmp('Circunferência do braço', pv.cb, toNum(d.cb), 'cm', false, 0.5);
  cmp('Circunferência da panturrilha', pv.cp, toNum(d.cp), 'cm', false, 0.5);
  cmp('FC', pv.fc, cur.fc, 'bpm', null, 3);
  cmp('SpO₂', pv.spo2, cur.spo2, '%', false, 1);
  return { pv, lines };
}
function cvRec(d) {
  const b = Array.isArray(d.cv_bulhas) ? d.cv_bulhas : [];
  const rit = d.cv_ritmo ? (d.cv_ritmo.startsWith('Regular') ? 'RCR' : 'RCI') : '';
  const p1 = rit && d.cv_tempos ? rit + ' em ' + d.cv_tempos : (d.cv_tempos ? 'ritmo em ' + d.cv_tempos : rit);
  const bu = [];
  if (b.includes('Normofonéticas (BNF)')) bu.push('BNF');
  if (b.includes('Hipofonéticas')) bu.push('bulhas hipofonéticas' + ((d.cv_hipo || '').trim() ? ' (' + d.cv_hipo.trim().toLowerCase() + ')' : ''));
  if (b.includes('Hiperfonéticas')) bu.push('bulhas hiperfonéticas' + ((d.cv_hiper || '').trim() ? ' (' + d.cv_hiper.trim().toLowerCase() + ')' : ''));
  let ra = '';
  if (d.cv_ra === 's/RA') ra = 's/RA';
  else if (d.cv_ra === 'c/RA') { const t = (Array.isArray(d.cv_ra_tipo) ? d.cv_ra_tipo : []).map((x) => x.toLowerCase()); ra = 'c/RA' + (t.length ? ' (' + (t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0]) + ')' : ''); }
  const p2 = [bu.join(' e '), ra].filter(Boolean).join(' ');
  return [p1, p2].filter(Boolean).join(', ');
}
function arRec(d) {
  const t = (Array.isArray(d.ar_ra_tipo) ? d.ar_ra_tipo : []).map((x) => x.toLowerCase());
  const ra = d.ar_ra === 's/RA' ? 's/RA' : d.ar_ra === 'c/RA' ? 'c/RA' + (t.length ? ' (' + (t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0]) + ')' : '') : '';
  const loc = d.ar_loc ? 'em ' + d.ar_loc + ((d.ar_loc_det || '').trim() ? ' (' + d.ar_loc_det.trim().toLowerCase() + ')' : '') : '';
  return [d.ar_mv, loc, ra].filter(Boolean).join(' ');
}
function calc(data) {
  const r = { idade: '', imc: '', imc30: '', ca_elev: '', rca: '', rca_cls: '', notes: { imcTxt: '', caTxt: '', rcaTxt: '', igTxt: '', puerTxt: '' }, ageMsg: '' };

  // Idade (referência: data da avaliação, ou hoje se não informada)
  const birth = parseDate(data.dnasc);
  if (birth) {
    const ref = parseDate(data.data_aval) || new Date();
    const a = ageOn(birth, ref);
    if (a < 0) r.ageMsg = 'A data de nascimento é posterior à data da avaliação.';
    else if (a > 120) r.ageMsg = 'Confira a data de nascimento.';
    else r.idade = String(a);
  }

  // Idade gestacional (DUM -> data da avaliação ou hoje)
  r.puer = null;
  if (tipoKey(data.tipo_consulta) === 'puer') {
    const dp = parseDate(data.dparto);
    if (!data.dparto) r.notes.puerTxt = 'Informe a data do parto.';
    else if (!dp) r.notes.puerTxt = 'Confira a data do parto.';
    else {
      const ref = parseDate(data.data_aval) || new Date();
      const dias = Math.floor((Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate()) - Date.UTC(dp.getFullYear(), dp.getMonth(), dp.getDate())) / 86400000);
      if (dias < 0) r.notes.puerTxt = 'A data do parto é posterior à data da avaliação.';
      else { r.puer = { dias }; r.notes.puerTxt = 'Puerpério: ' + dias + ' dia(s) após o parto' + (dias > 42 ? ' (acima de 42 dias: fora do período puerperal)' : ' (dentro dos 42 dias)') + '.'; }
    }
  }
  r.ig = null; r.notes.igTxt = '';
  if (data.gestante === 'Sim') {
    const dum = parseDate(data.dum);
    if (!data.dum) r.notes.igTxt = 'Informe a DUM para calcular a idade gestacional.';
    else if (!dum) r.notes.igTxt = 'Confira a DUM.';
    else {
      const ref = parseDate(data.data_aval) || new Date();
      const dias = Math.floor((Date.UTC(ref.getFullYear(), ref.getMonth(), ref.getDate()) - Date.UTC(dum.getFullYear(), dum.getMonth(), dum.getDate())) / 86400000);
      if (dias < 0) r.notes.igTxt = 'A DUM é posterior à data da avaliação.';
      else if (dias > 300) r.notes.igTxt = 'DUM com mais de 42 semanas: confira a data.';
      else {
        const dpp = new Date(dum.getTime() + 280 * 86400000);
        r.ig = { sem: Math.floor(dias / 7), dias: dias % 7, dpp: fmtDate(dpp) };
        r.notes.igTxt = 'IG: ' + igCurta(r.ig) + ' (regra de Naegele). Data provável do parto: ' + r.ig.dpp + '.';
      }
    }
  }

  const peso = toNum(data.peso), alt = toNum(data.altura), ca = toNum(data.ca);
  const okAlt = alt >= 50 && alt <= 250;
  if (!isNaN(alt) && !okAlt) {
    r.notes.imcTxt = 'Informe a altura em centímetros (ex.: 170).';
    r.notes.rcaTxt = r.notes.imcTxt;
  }

  // 1º trimestre: IMC pré-gestacional e ganho ponderal
  if (tri1(data)) {
    const pp = toNum(data.peso_pre), pat = toNum(data.peso), h2 = toNum(data.altura);
    if (pp > 0 && h2 >= 50 && h2 <= 250) {
      const ip = pp / Math.pow(h2 / 100, 2); r.imc_pre = (Math.round(ip * 10) / 10).toFixed(1);
    } else r.notes.imcPreTxt = 'Informe o peso pré-gestacional e a altura (em cm).';
    if (pp > 0 && pat > 0) {
      const g = Math.round((pat - pp) * 100) / 100; r.ganho_pond = String(g);
      if (r.imc_pre) {
        const f = ganhoFaixa(+r.imc_pre), br = (x) => String(x).replace('.', ',');
        r.ganho_cls = g < f[0] ? 'Abaixo do recomendado' : g > f[1] ? 'Acima do recomendado' : 'Adequado';
        r.notes.ganhoTxt = 'Faixa até 13 semanas: ' + br(f[0]) + ' a ' + br(f[1]) + ' kg. Ganho: ' + br(g) + ' kg (' + r.ganho_cls.toLowerCase() + ').';
      }
    } else r.notes.ganhoTxt = 'Informe o peso atual (Medidas) e o peso pré-gestacional.';
  }


  // IMC
  let imc = NaN;
  if (okAlt && peso >= 1 && peso <= 500) {
    // SOAPP v1: classifica pelo valor exibido (1 casa), evitando "30,0" classificado como < 30 por erro de ponto flutuante
    imc = Math.round((peso / Math.pow(alt / 100, 2)) * 10) / 10;
    r.imc = fmtNum(imc, 1);
    r.imc30 = imc >= 30 ? 'Sim' : 'Não'; // SOAPP v1: obesidade pela OMS é IMC ≥ 30
    let cls;
    if (imc < 18.5) cls = 'Baixo peso';
    else if (imc < 25) cls = 'Peso adequado';
    else if (imc < 30) cls = 'Sobrepeso';
    else if (imc < 35) cls = 'Obesidade grau I';
    else if (imc < 40) cls = 'Obesidade grau II';
    else cls = 'Obesidade grau III';
    r.notes.imcTxt = cls + ' (OMS)';
  }

  // Circunferência abdominal elevada (depende do gênero)
  const gen = data.genero;
  const caOk = ca >= 20 && ca <= 300;
  if (caOk && gen) {
    const fem = gen !== 'Masculino';
    const l1 = fem ? 80 : 94, l2 = fem ? 88 : 102;
    const lv = ca >= l2 ? 2 : ca >= l1 ? 1 : 0;
    r.ca_elev = lv >= 1 ? 'Sim' : 'Não';
    r.ca_risco = CA_OPTS.find((o) => o.gen === gen && o.v.includes(['Sem risco aumentado', 'Risco elevado', 'Risco muito elevado'][lv])).v;
    r.notes.caTxt = 'Classificação OMS (2000): ' + ['sem risco aumentado', 'risco elevado', 'risco muito elevado'][lv] + ' (' + (fem ? 'mulher' : 'homem') + ').';
  } else if (caOk && !gen) {
    r.notes.caTxt = 'Informe o gênero (Identificação do Paciente) para classificar.';
  }

  { const rec = cvRec(data); if (data.cv_tempos || data.cv_ra) r.notes.cvTxt = 'ACV: ' + rec + '.'; }
  if (tipoKey(data.tipo_consulta) === 'seg') {
    const sc = segCompare(data, r);
    if (sc.pv) {
      const lidos = [sc.pv.sys ? 'PA' : '', sc.pv.peso ? 'peso' : '', sc.pv.imc ? 'IMC' : '', sc.pv.ca ? 'CA' : '', sc.pv.glic ? 'glicemia' : '', sc.pv.fc ? 'FC' : '', sc.pv.spo2 ? 'SpO₂' : ''].filter(Boolean);
      r.notes.segTxt = 'Texto lido: ' + (lidos.length ? lidos.join(', ') : 'nenhum valor numérico reconhecido') + '; ' + sc.pv.sigs.length + ' sinalização(ões) de continuidade' + (sc.pv.sigs.length ? ': ' + sc.pv.sigs.map((x) => sigLine(x.label, x.det)).join('; ') : ' (nenhuma encontrada no texto)') + (sc.pv.retorno ? '. Retorno previsto: ' + sc.pv.retorno : '') + (Object.keys(sc.pv.rec || {}).length ? '. Respostas reconhecidas no texto: ' + Object.keys(sc.pv.rec).length : '. Nenhuma resposta do questionário foi reconhecida; cole o Subjetivo, Objetivo, Avaliação e Plano na íntegra') + '.';
      r.notes.segSig = sc.pv.sigs.length ? sc.pv.sigs.map((x) => sigLine(x.label, x.det)).join('; ') : 'Nenhuma sinalização encontrada (a linha "Sinalizações de continuidade" do Plano não foi localizada).';
      r.notes.segCmp = sc.lines.length ? sc.lines.join(' · ') : 'Preencha as medidas desta consulta para comparar com os valores lidos.';
    } else r.notes.segCmp = 'Cole o texto da consulta anterior para comparar.';
  }
  if (data.ar_mv || data.ar_loc || data.ar_ra) r.notes.arTxt = 'AR: ' + arRec(data) + '.';
  // Circunferência do braço e da panturrilha (alerta por gênero; panturrilha também em idosos)
  {
    const cbv = toNum(data.cb), cpv = toNum(data.cp), fem = gen !== 'Masculino';
    const pick = (opts, key) => opts.find((o) => o.gen === gen && o.v.includes(key)).v;
    if (cbv >= 5 && cbv <= 80 && gen) {
      const al = cbv < (fem ? 23.0 : 23.2);
      r.cb_risco = pick(CB_OPTS, al ? 'Alerta' : 'Sem alerta');
      r.notes.cbTxt = al ? 'Alerta: abaixo de ' + (fem ? '23,0' : '23,2') + ' cm (' + (fem ? 'mulher' : 'homem') + ').' : 'Sem alerta (' + (fem ? 'mulher' : 'homem') + ').';
    } else if (cbv >= 5 && cbv <= 80) r.notes.cbTxt = 'Informe o gênero (Identificação do Paciente) para classificar.';
    if (cpv >= 5 && cpv <= 100 && gen) {
      const al = cpv < (fem ? 33 : 34);
      r.cp_risco = pick(CP_OPTS, al ? 'Alerta' : 'Sem alerta');
      r.notes.cpTxt = al ? 'Alerta: abaixo de ' + (fem ? '33' : '34') + ' cm (' + (fem ? 'mulher' : 'homem') + ').' : 'Sem alerta (' + (fem ? 'mulher' : 'homem') + ').';
    } else if (cpv >= 5 && cpv <= 100) r.notes.cpTxt = 'Informe o gênero (Identificação do Paciente) para classificar.';
    if (cpv >= 5 && cpv <= 100 && parseInt(r.idade, 10) >= 60) r.cp_idoso = cpv < 31 ? CP_IDOSO[1] : CP_IDOSO[0];
  }

  // Relação cintura/altura
  let rca = NaN;
  if (okAlt && caOk) {
    rca = ca / alt;
    r.rca = fmtNum(rca, 2);
    r.rca_cls = rca >= 0.5 ? '≥ 0,5 (risco metabólico)' : '< 0,5';
  }

  // Alertas de risco metabólico
  const mk = (key, label, state, detail) => ({ key, label, state, detail });
  r.alerts = [
    mk('imc', 'IMC ≥ 30 kg/m²',
      isNaN(imc) ? 'na' : imc >= 30 ? 'alert' : 'ok',
      isNaN(imc) ? 'Informe peso e altura.' : 'IMC ' + r.imc + ' kg/m²'),
    mk('ca', 'Circunferência abdominal elevada',
      r.ca_elev === '' ? 'na' : r.ca_elev === 'Sim' ? 'alert' : 'ok',
      r.ca_elev === '' ? (caOk ? 'Informe o gênero.' : 'Informe a circunferência abdominal e o gênero.') : fmtNum(ca, 1).replace(',0', '') + ' cm · ' + r.notes.caTxt.toLowerCase()),
    mk('rca', 'Relação cintura/altura ≥ 0,5',
      isNaN(rca) ? 'na' : rca >= 0.5 ? 'alert' : 'ok',
      isNaN(rca) ? 'Informe altura e circunferência abdominal.' : 'Relação ' + r.rca),
  ];
  r.alertCount = r.alerts.filter((a) => a.state === 'alert').length;
  r.alertKnown = r.alerts.filter((a) => a.state !== 'na').length;
  r.notes.rcaTxt = r.notes.rcaTxt || (r.rca ? '' : '');

  // diabetes (item 17) e itens derivados dos exames
  r.dm_auto = data.dia ? (data.dia !== 'Não' ? 'Sim' : 'Não') : '';
  const ln = (id) => toNum(data[id]);
  r.derive = {
    hba1c: isNaN(ln('lab_hba1c')) ? '' : ln('lab_hba1c') > 7 ? 'Sim, está alto' : 'Não, está bom',
    trig: isNaN(ln('lab_trig')) ? '' : ln('lab_trig') > 150 ? 'Sim' : 'Não',
    hdl: isNaN(ln('lab_hdl')) ? '' : ln('lab_hdl') < 40 ? 'Sim, está baixo' : 'Não, está bom',
    colest_h: isNaN(ln('colest')) ? '' : ln('colest') > 200 ? 'Sim' : 'Não',
  };

  // TFG pela creatinina (CKD-EPI 2021, sem raça)
  const scr = ln('creat'), ageN = toNum(r.idade);
  if (scr > 0.1 && scr < 20 && !isNaN(ageN) && data.genero) {
    const fe = data.genero === 'Feminino', k = fe ? 0.7 : 0.9, al = fe ? -0.241 : -0.302;
    const e = 142 * Math.pow(Math.min(scr / k, 1), al) * Math.pow(Math.max(scr / k, 1), -1.2) * Math.pow(0.9938, ageN) * (fe ? 1.012 : 1);
    r.notes.tfgTxt = 'Pela creatinina (CKD-EPI 2021): ' + Math.round(e) + ' mL/min/1,73 m²';
  }
  if (data.lab_tfgalt) r.notes.tfgTxt = (r.notes.tfgTxt ? r.notes.tfgTxt + '. ' : '') + 'RFG do laudo usada: ' + (data.etnia === 'Preta' ? 'afro-americanos' : 'não afro-americanos') + (data.etnia ? ' (etnia: ' + data.etnia.toLowerCase() + ', item 7a)' : ' (etnia não informada no item 7a)') + '.';

  // PA muito elevada, pé diabético, fundo de olho, humor e exames de rotina
  r.pe_risco = ''; r.phq = null; r.rot = [];
  {
    const sp = toNum(data.spo2);
    if (data.spo2 && (isNaN(sp) || sp < 50 || sp > 100)) r.notes.spo2Txt = 'Informe a SpO₂ entre 50% e 100%.';
    else if (sp < 95) r.notes.spo2Txt = 'SpO₂ abaixo de 95%: reavaliar a medida e investigar a causa.';
    const sb = toNum(data.pa_s), db = toNum(data.pa_d);
    if (sb >= 180 || db >= 110) r.notes.paTxt = 'PA ≥ 180 x 110 mmHg: reavaliar a aferição, investigar sintomas de lesão de órgão-alvo e avaliar encaminhamento.';
    if (data.fundo === 'Nunca fez' || data.fundo === 'Há mais de 12 meses') r.notes.fundoTxt = 'Encaminhar à oftalmologia para fundo de olho.';
    const pq = (v) => { const m = /\((\d)\)/.exec(v || ''); return m ? +m[1] : null; };
    const p1 = pq(data.phq1), p2 = pq(data.phq2);
    if (p1 !== null && p2 !== null) { r.phq = p1 + p2; r.notes.phqTxt = 'PHQ-2: ' + r.phq + ' ponto' + (r.phq === 1 ? '' : 's') + (r.phq >= 3 ? '. Positivo: aplicar o PHQ-9.' : '. Negativo.'); }
    const dmOn = !!data.dia && data.dia !== 'Não';
    if (dmOn) {
      const vasc = Array.isArray(data.vasc) ? data.vasc : [];
      const lops = data.monofil === 'Uma ou mais áreas insensíveis';
      const pad = vasc.includes('Nenhum pulso palpável') || (vasc.length > 0 && vasc.length < 4);
      const defs = Array.isArray(data.deform) && data.deform.length > 0;
      const ulc = data.pe_ulc === 'Sim' || (Array.isArray(data.pes) && data.pes.includes('Ulceração'));
      if (data.monofil || vasc.length || data.pe_ulc || ulc) {
        r.pe_risco = ulc ? PE_RISCO[3] : ((lops && pad) || (lops && defs) || (pad && defs)) ? PE_RISCO[2] : (lops || pad) ? PE_RISCO[1] : PE_RISCO[0];
        r.notes.peTxt = 'Sugestão com base no IWGDF; confirme com o protocolo da rede.' + (data.pe_ult === 'Nunca' || data.pe_ult === 'Há mais de 12 meses' ? ' Exame dos pés atrasado: realizar hoje.' : '');
      }
    }
    const ref = parseDate(data.data_aval) || new Date();
    const mIdx = (y, m) => y * 12 + (m - 1);
    ROT.forEach((x) => {
      let st = '', months = null, txt = '';
      const mm = /^(\d{2})\/(\d{4})$/.exec(data[x.id] || '');
      if (data[x.id] && (!mm || +mm[1] < 1 || +mm[1] > 12)) txt = 'Informe o mês e o ano (mm/aaaa).';
      else if (mm) months = mIdx(ref.getFullYear(), ref.getMonth() + 1) - mIdx(+mm[2], +mm[1]);
      else if (x.lab.some((id) => data[id]) && parseDate(data.lab_data)) { const ld = parseDate(data.lab_data); months = mIdx(ref.getFullYear(), ref.getMonth() + 1) - mIdx(ld.getFullYear(), ld.getMonth() + 1); }
      if (!txt) {
        if (months !== null) { if (months < 0) txt = 'A data é posterior à data da avaliação.'; else { st = months <= 12 ? 'ok' : 'venc'; txt = (st === 'ok' ? 'Em dia' : 'Vencido: solicitar') + ' (há ' + months + (months === 1 ? ' mês' : ' meses') + ')'; } }
        else if ((data[x.id + '_nunca'] || []).length) { st = 'nunca'; txt = 'Nunca realizado: solicitar.'; }
      }
      r.notes[x.id + 'Txt'] = txt;
      r.rot.push({ id: x.id, name: x.name, st, months });
    });
  }

  // risco cardiovascular
  r.cv = cvCalc(data, r);
  const cm = Array.isArray(data.comorb) ? data.comorb : [];
  if (data.dcv !== 'Sim' && (cm.includes('AVC') || cm.includes('IAM'))) r.notes.dcvTxt = 'Considerado "Sim": AVC ou IAM consta nas comorbidades.';
  if (data.drc !== 'Sim' && cm.includes('Doença Renal')) r.notes.drcTxt = 'Considerado "Sim": doença renal consta nas comorbidades.';
  else if (ln('tfg') < 60) r.notes.drcTxt = 'TFG estimada abaixo de 60: considere doença renal crônica.';
  const ch = ln('colest');
  if (ch >= 80 && ch <= 700) r.notes.cholTxt = '= ' + fmtNum(ch / 38.67, 1) + ' mmol/L';
  else if (data.colest) r.notes.cholTxt = 'Informe o colesterol total em mg/dL.';
  if (data.gestante === 'Sim' && r.imc) r.notes.imcTxt = '';
  nutCalc(data, r);
  return r;
}

const CV_CATS = {
  '< 5%': { label: 'Baixo', key: 'c1', range: '< 5%' },
  '5% a < 10%': { label: 'Moderado', key: 'c2', range: '5% a < 10%' },
  '10% a < 20%': { label: 'Alto', key: 'c3', range: '10% a < 20%' },
  '20% a < 30%': { label: 'Muito alto', key: 'c4', range: '20% a < 30%' },
  '≥ 30%': { label: 'Crítico', key: 'c5', range: '≥ 30%' },
};
function cvCalc(d, r) {
  const cm = Array.isArray(d.comorb) ? d.comorb : [];
  const dcv = d.dcv === 'Sim' || cm.includes('AVC') || cm.includes('IAM');
  const drc = d.drc === 'Sim' || cm.includes('Doença Renal');
  const dm = !!d.dia && d.dia !== 'Não';
  const why = [];
  if (dcv) why.push('doença cardiovascular estabelecida');
  if (dm) why.push('diabetes');
  if (drc) why.push('doença renal crônica');
  const cv = { dcv, drc, dm, why, status: 'missing', cls: null, detail: '', coords: [] };
  const lst = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
  if (dcv) { cv.status = 'auto'; cv.cls = { label: 'Muito alto', key: 'c4', range: '' }; cv.detail = 'Classificação automática por ' + lst(why) + '.'; return cv; }
  if (dm || drc) { cv.status = 'auto'; cv.cls = { label: 'Alto', key: 'c3', range: '' }; cv.detail = 'Classificação automática por ' + lst(why) + '.'; return cv; }

  const age = toNum(r.idade), sbp = toNum(d.pa_s), chol = toNum(d.colest), imc = toNum(r.imc);
  if (!isNaN(age) && (age < 40 || age > 74)) {
    cv.status = 'ineligible';
    cv.detail = 'A tabela da OMS/OPAS vale de 40 a 74 anos. Esta pessoa tem ' + age + ' anos: use o julgamento clínico e o protocolo local.';
    return cv;
  }
  const miss = [];
  if (isNaN(age)) miss.push('data de nascimento (idade)');
  if (!d.genero) miss.push('gênero (Identificação do Paciente)');
  if (isNaN(sbp) || sbp < 60 || sbp > 300) miss.push('pressão arterial sistólica (item ' + objN('pa_s') + ')');
  if (!d.fumante) miss.push('fumante atual (item ' + objN('fumante') + ')');
  const cholOk = chol >= 80 && chol <= 700;
  if (!cholOk && isNaN(imc)) miss.push('colesterol total (item ' + objN('colest') + ') ou peso e altura (IMC)');
  if (miss.length) { cv.detail = 'Faltam: ' + lst(miss) + '.'; return cv; }

  const a0 = 40 + 5 * Math.floor((age - 40) / 5);
  const sb = sbp < 120 ? '< 120' : sbp < 140 ? '120–139' : sbp < 160 ? '140–159' : sbp < 180 ? '160–179' : '≥ 180';
  cv.coords.push(cholOk ? 'Tabela com colesterol total' : 'Tabela sem colesterol (usa o IMC)');
  cv.coords.push('Sexo ' + (d.genero === 'Masculino' ? 'masculino' : 'feminino'));
  cv.coords.push(d.fumante === 'Sim' ? 'Fumante' : 'Não fumante');
  cv.coords.push('Idade ' + a0 + '–' + (a0 + 4) + ' anos');
  cv.coords.push('PAS ' + sb + ' mmHg');
  if (cholOk) {
    const mm = chol / 38.67;
    const cb = mm < 4 ? '< 4,0' : mm < 5 ? '4,0–4,9' : mm < 6 ? '5,0–5,9' : mm < 7 ? '6,0–6,9' : '≥ 7,0';
    cv.coords.push('Colesterol total ' + cb + ' mmol/L (' + fmtNum(mm, 1) + ')');
  } else {
    const bb = imc < 20 ? '< 20' : imc < 25 ? '20–24,9' : imc < 30 ? '25–29,9' : imc < 35 ? '30–34,9' : '≥ 35';
    cv.coords.push('IMC ' + bb + ' kg/m² (' + fmtNum(imc, 1) + ')');
  }
  cv.status = 'ready';
  cv.detail = 'Abra a tabela indicada, encontre a célula e marque abaixo a faixa de risco dela.';
  if (d.risco_tab && CV_CATS[d.risco_tab]) { cv.cls = CV_CATS[d.risco_tab]; cv.status = 'done'; cv.detail = 'Faixa lida na tabela: ' + d.risco_tab + '.'; }
  return cv;
}




/* ====================================================================
   AVALIAÇÃO E PLANO: rascunho montado por regras clínicas a partir das respostas
   (sugestões para o profissional revisar; nada é enviado para fora do aparelho)
   ==================================================================== */
function assess(d, c) {
  const B = (s) => '**' + s + '**';
  const n = (k) => toNum(d[k]);
  const ok = (x) => x !== undefined && x !== null && !isNaN(x);
  const fem = d.genero === 'Feminino', male = d.genero === 'Masculino';
  const cm = Array.isArray(d.comorb) ? d.comorb : [];
  const list = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
  const arr0 = (id) => (Array.isArray(d[id]) ? d[id] : []);
  const f1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  const age = toNum(c.idade);
  const dm = !!d.dia && d.dia !== 'Não';
  const has = !!d.has && d.has !== 'Não';
  const cv = c.cv || {};
  const dcv = d.dcv === 'Sim' || cm.includes('AVC') || cm.includes('IAM');
  const A = [], P = [];
  const pos = (v) => !!v && /positiv|\+|presente|^reagente|tracos|traços/i.test(v) && !/nao reagente|não reagente/i.test(v);
  let uncontrolled = false;

  if (d.gestante === 'Sim') {
    const ig = c.ig;
    A.push(B('Gestação:') + ' gestante' + (ig ? ', com IG de ' + ig.sem + ' semanas e ' + ig.dias + ' dias (data provável do parto ' + ig.dpp + ')' : '') + (has || dm ? '; com ' + list([has ? 'hipertensão' : '', dm ? 'diabetes' : ''].filter(Boolean)) + ' associada(o), o que caracteriza gestação de risco' : '') + '.');
    P.push(B('Gestação:') + ' garantir pré-natal' + (has || dm ? ' de alto risco' : '') + ' e calendário de consultas; revisar com o médico os medicamentos em uso (alguns são contraindicados na gestação); orientar sinais de alerta.');
  }

  if (tri1(d)) {
    const at = [
      d.preeclampsia === 'Sim' ? 'pré-eclâmpsia' : '', d.rcf === 'Sim' ? 'restrição de crescimento fetal' : '', d.acretismo === 'Sim' ? 'acretismo placentário' : '', d.iic === 'Sim' ? 'incompetência istmocervical' : '',
      d.isoimun === 'Sim' ? 'isoimunização Rh' : '', d.ectopica === 'Sim' ? 'gravidez ectópica' : '', arr0('ces2').length ? '2 ou mais cesáreas prévias' : '', toNum(d.abortos) > 0 ? 'aborto' : '', toNum(d.obitos_fetais) > 0 ? 'óbito fetal' : '',
      toNum(d.morte_neo_prec) > 0 || toNum(d.morte_neo_tard) > 0 ? 'morte neonatal' : '', d.rn_pre === 'Sim' ? 'recém-nascido pré-termo' : '', d.rn_2500 === 'Sim' ? 'recém-nascido com baixo peso' : '', d.psicose_puer === 'Sim' ? 'psicose puerperal/depressão pós-parto' : '',
    ].filter(Boolean);
    if (at.length) { A.push(B('Antecedentes obstétricos de atenção:') + ' ' + list(at) + '.'); P.push(B('Antecedentes obstétricos:') + ' discutir com o médico a estratificação de risco gestacional.'); }
    const ach = [];
    if (d.ganho_cls && d.ganho_cls !== 'Adequado') ach.push('ganho ponderal ' + d.ganho_cls.toLowerCase());
    if (d.urina_elim === 'Alterada') ach.push('eliminação urinária alterada');
    if (d.palp_cerv === 'Sim') ach.push('alteração à palpação cervical/axilar');
    const tx = arr0('torax').filter((v) => v !== 'Normal'); if (tx.length) ach.push('tórax com ' + list(tx.map((v) => v.toLowerCase())));
    const qv = arr0('queixa_vag').filter((v) => v !== 'Sem queixas'); if (qv.length) ach.push('queixas vaginais (' + list(qv.map((v) => v.toLowerCase())) + ')');
    if (d.edema_sup === 'Sim') ach.push('edema em MMSS ou face');
    if (toNum(d.pa_s) >= 140 || toNum(d.pa_d) >= 90) ach.push('PA ≥ 140 x 90 mmHg (sinal de alarme)');
    if (ach.length) { A.push(B('Achados obstétricos alterados:') + ' ' + list(ach) + '.'); P.push(B('Achados obstétricos:') + ' avaliar em conjunto com o médico e reavaliar no retorno.'); }
    const al = [/^Sim/.test(d.gs_sangra || '') ? 'sangramento vaginal' : '', /^Forte/.test(d.gs_dor || '') ? 'dor abdominal ou cólica intensa' : '', d.gs_febre === 'Sim' ? 'febre ou calafrios' : '', ['Todos os dias', 'Várias vezes ao dia'].includes(d.gs_vomitos) ? 'vômitos frequentes' : '', d.gs_tontura === 'Já desmaiei' ? 'desmaio' : ''].filter(Boolean);
    if (al.length) { A.push(B('Sinais de alarme na gestação:') + ' ' + list(al) + '.'); P.push(B('Sinais de alarme:') + ' avaliação médica imediata e encaminhamento conforme o protocolo local.'); }
    const qx = [d.gs_disuria === 'Sim' ? 'ardência ou dor ao urinar' : '', d.gs_corrim === 'Sim' ? 'corrimento vaginal diferente do habitual' : '', /^(Não consigo|Estou com)/.test(d.gs_alimenta || '') ? 'não consegue se alimentar' : '', d.gs_manteve === 'Suspendeu por conta própria' ? 'suspensão de medicamentos por conta própria' : '', /^Sim/.test(d.gs_manteve || '') ? 'manutenção de medicamentos usados antes da gravidez' : '', d.gs_alcool === 'Sim, durante a gravidez' ? 'consumo de álcool na gestação' : '', d.gs_fumo === 'Sim, fuma' ? 'tabagismo' : d.gs_fumo === 'Sim, exposição passiva' ? 'exposição passiva ao tabaco' : '', ['Triste', 'Com medo', 'Ambivalente', 'Ansiosa', 'Preocupada'].includes(d.gs_emocao) ? 'necessidade de apoio emocional (' + d.gs_emocao.toLowerCase() + ')' : '', d.gs_apoio === 'Não' ? 'ausência de apoio' : '', d.gs_dific === 'Sim' ? 'dificuldades financeiras, familiares ou de moradia' : ''].filter(Boolean);
    if (qx.length) { A.push(B('Pontos de atenção na gestação atual:') + ' ' + list(qx) + '.'); P.push(B('Gestação atual:') + ' orientar, revisar medicamentos e queixas com o médico e acionar apoio da equipe multiprofissional conforme a necessidade.'); }
    const pend = [d.bateria1 === 'Não' ? 'solicitar a 1ª bateria de exames' : '', d.tr1 === 'Não realizado' ? 'realizar o teste rápido do 1º trimestre' : '', d.usg1 === 'Não' ? 'verificar a USG do 1º trimestre (7 a 10 semanas)' : '', d.usg_morf === 'Não' ? 'verificar a USG morfológica (11 a 14 semanas)' : ''].filter(Boolean);
    if (pend.length) P.push(B('Exames do 1º trimestre:') + ' ' + list(pend) + '.');
  }

  // ---- hipertensão
  const sbp = n('pa_s'), dbp = n('pa_d');
  if (has || ok(sbp)) {
    const meas = ok(sbp) && ok(dbp);
    const above = meas && (sbp >= 140 || dbp >= 90);
    const t = [];
    if (has) t.push('hipertensão arterial sistêmica' + (d.has === 'Sim, > 5 anos' ? ' de longa data (mais de 5 anos)' : ' (menos de 5 anos de diagnóstico)'));
    if (meas) t.push('PA aferida hoje em ' + sbp + ' x ' + dbp + ' mmHg, ' + (above ? 'acima' : 'dentro') + ' da meta usual (< 140 x 90 mmHg)');
    if (paBad(d.pa_meta)) t.push('PA fora da meta nos últimos 6 meses (' + (/^Quase/.test(d.pa_meta) ? 'quase sempre alta' : 'às vezes alta') + '), indicando controle inadequado');
    const p = [];
    if (above || paBad(d.pa_meta)) { uncontrolled = true; p.push('confirmar com nova aferição e, se possível, MRPA/MAPA', 'avaliar adesão, uso correto e necessidade de ajuste do esquema anti-hipertensivo (avaliação médica)', d.gestante === 'Sim' ? 'reforçar alimentação adequada com pouco sal e não consumir álcool' : 'reforçar redução de sal, controle de peso, atividade física e evitar álcool'); }
    else if (has) p.push('manter o esquema atual e as metas pressóricas', 'reforçar dieta com pouco sal e atividade física regular');
    if (ok(n('fc')) && (n('fc') > 100 || n('fc') < 50)) t.push('frequência cardíaca de ' + n('fc') + ' bpm fora do esperado');
    A.push(B('Hipertensão arterial:') + ' ' + t.join('; ') + '.');
    P.push(B('HAS:') + ' ' + p.join('; ') + '.');
  }

  // ---- diabetes
  const hb = ok(n('lab_hba1c')) ? n('lab_hba1c') : null;
  const gj = ok(n('lab_glic')) ? n('lab_glic') : null;
  const gc = ok(n('glicemia')) ? n('glicemia') : null;
  if (dm) {
    const t = ['diabetes mellitus' + (d.dia === 'Sim, > 10 anos' ? ' de longa data (mais de 10 anos)' : ' (menos de 10 anos de diagnóstico)')];
    const p = [];
    let bad = false;
    if (hb !== null) { t.push('HbA1c de ' + f1(hb) + '%, ' + (hb > 7 ? 'acima' : 'dentro') + ' da meta geral (≤ 7%, a individualizar)'); if (hb > 7) bad = true; }
    else if (labSt(d.hba1c) === 'pos') { t.push('histórico de HbA1c acima de 7%'); bad = true; }
    if (gj !== null) { t.push('glicemia de jejum de ' + gj + ' mg/dL' + (gj > 130 ? ', acima da meta (80 a 130 mg/dL)' : '')); if (gj > 130) bad = true; }
    if (gc !== null) t.push('glicemia capilar de ' + gc + ' mg/dL (' + (d.glic_tipo ? d.glic_tipo.toLowerCase() : 'sem tipo informado') + ')');
    if (isSim(d.insulina)) {
      t.push('em uso de insulina' + (/^Sim, mas/.test(d.insulina) ? ', com falhas (falta dias)' : ''));
      if (/^Sim, mas/.test(d.insulina)) p.push('investigar os motivos das faltas e reforçar a adesão à insulina');
      if (orientBad(d.orient_ins)) p.push('orientar técnica de aplicação, armazenamento e descarte' + (d.quem_apl === 'Eu mesmo(a)' ? '; treinar autoaplicação ou definir cuidador' : ''));
      if (rodBad(d.rodizio)) p.push('reforçar rodízio dos locais de aplicação (risco de lipodistrofia)');
      if (glicBad(d.glic_dom)) p.push('orientar automonitorização da glicemia capilar em domicílio');
      p.push('revisar sinais e conduta frente a hipoglicemia');
    }
    const foot = [];
    if (d.monofil === 'Uma ou mais áreas insensíveis') foot.push('perda da sensibilidade protetora (neuropatia)');
    const pes = Array.isArray(d.pes) ? d.pes : [];
    if (pes.some((x) => /ulc|úlc/i.test(x))) foot.push('úlcera no pé');
    if (pes.length && !pes.every((x) => /normal|sem altera|íntegr/i.test(x))) foot.push('alterações na pele/unhas dos pés (' + list(pes.map((x) => x.toLowerCase())) + ')');
    if (Array.isArray(d.deform) && d.deform.length) foot.push('deformidades (' + list(d.deform.map((x) => x.toLowerCase())) + ')');
    if (foot.length) { t.push('pé diabético em risco: ' + list(foot)); p.push('inspeção e cuidados dos pés a cada consulta, calçado adequado, encaminhar ao serviço de referência se úlcera ou alto risco'); }
    if (/Retinopatia/.test(d.visual || '')) t.push('retinopatia diabética referida');
    if (bad) { uncontrolled = true; p.push('revisar adesão, alimentação e tratamento (avaliação médica)', 'repetir HbA1c em cerca de 3 meses'); }
    else p.push('manter metas glicêmicas individualizadas; HbA1c a cada 6 meses se estável');
    p.push('exame dos pés e fundo de olho anuais; albuminúria (RAC) e creatinina anuais, se não houver resultado recente');
    A.push(B('Diabetes mellitus:') + ' ' + t.join('; ') + '.');
    P.push(B('DM:') + ' ' + p.join('; ') + '.');
  } else if (gj !== null || hb !== null) {
    const t = [];
    if (gj !== null && gj >= 126) t.push('glicemia de jejum de ' + gj + ' mg/dL, em faixa compatível com diabetes (confirmar com novo exame)');
    else if (gj !== null && gj >= 100) t.push('glicemia de jejum de ' + gj + ' mg/dL, alterada (pré-diabetes)');
    if (hb !== null && hb >= 6.5) t.push('HbA1c de ' + f1(hb) + '%, em faixa de diabetes (confirmar)');
    else if (hb !== null && hb >= 5.7) t.push('HbA1c de ' + f1(hb) + '%, em faixa de pré-diabetes');
    if (t.length) { A.push(B('Alteração glicêmica:') + ' ' + t.join('; ') + '.'); P.push(B('Glicemia:') + ' repetir/confirmar exame, orientar alimentação e atividade física e acompanhar a glicemia periodicamente.'); }
  }

  // ---- peso e medidas
  const imc = toNum(c.imc);
  if (d.gestante === 'Sim') {
    if (tri1(d) && c.imc_pre) { A.push(B('Estado nutricional gestacional:') + ' IMC pré-gestacional de ' + c.imc_pre.replace('.', ',') + ' kg/m²' + (c.ganho_cls ? '; ganho ponderal ' + c.ganho_cls.toLowerCase() + ' até 13 semanas' : '') + '.'); P.push(B('Nutrição na gestação:') + ' orientar alimentação adequada e acompanhar o ganho ponderal pela faixa do IMC pré-gestacional (não prescrever meta de perda de peso).'); }
  } else if (ok(imc) || c.ca_elev === 'Sim' || c.rca_cls || /Alerta/.test((c.cb_risco || '') + (c.cp_risco || '') + (c.cp_idoso || ''))) {
    const t = [], p = [];
    if (ok(imc) && imc >= 25) {
      const cls = imc >= 40 ? 'obesidade grau III' : imc >= 35 ? 'obesidade grau II' : imc >= 30 ? 'obesidade grau I' : 'sobrepeso';
      t.push('IMC de ' + f1(imc) + ' kg/m² (' + cls + ')');
      p.push('plano alimentar e meta inicial de perda de 5% a 10% do peso', 'atividade física: pelo menos 150 min/semana, conforme tolerância', 'considerar nutrição/eMulti');
    } else if (ok(imc) && imc < 18.5) { t.push('IMC de ' + f1(imc) + ' kg/m² (baixo peso)'); p.push('investigar causa e orientar adequação nutricional'); }
    else if (ok(imc)) t.push('IMC de ' + f1(imc) + ' kg/m² (eutrofia)');
    if (c.ca_elev === 'Sim') t.push('circunferência abdominal com ' + (c.ca_risco && /muito/.test(c.ca_risco) ? 'risco muito elevado' : 'risco elevado') + (d.ca ? ' (' + d.ca + ' cm)' : ''));
    if (c.rca_cls && /≥/.test(c.rca_cls)) t.push('relação cintura/altura ≥ 0,5, com risco metabólico');
    { const mus = []; if (/Alerta/.test(c.cb_risco || '')) mus.push('circunferência do braço (' + d.cb + ' cm)'); if (/Alerta/.test(c.cp_risco || '') || /Alerta/.test(c.cp_idoso || '')) mus.push('circunferência da panturrilha (' + d.cp + ' cm' + (/importante/.test(c.cp_idoso || '') ? ', alerta importante em idoso' : '') + ')');
      if (mus.length) { t.push('reserva de massa muscular/estado nutricional em alerta pela ' + list(mus)); p.push('investigar desnutrição e sarcopenia, avaliar ingestão alimentar e encaminhar à nutrição quando indicado'); } }
    if (t.length) { A.push(B('Peso e adiposidade:') + ' ' + t.join('; ') + '.'); if (p.length) P.push(B('Peso:') + ' ' + p.join('; ') + '.'); }
  }

  // ---- lipídios
  const ct = ok(n('colest')) ? n('colest') : null, ldl = ok(n('lab_ldl')) ? n('lab_ldl') : null, hdl = ok(n('lab_hdl')) ? n('lab_hdl') : null, tg = ok(n('lab_trig')) ? n('lab_trig') : null;
  {
    const t = [];
    if (ct !== null && ct >= 190) t.push('colesterol total de ' + ct + ' mg/dL, elevado');
    if (ldl !== null) { const meta = dcv ? 70 : dm ? 100 : 130; if (ldl >= meta) t.push('LDL de ' + ldl + ' mg/dL, acima da meta para o risco (< ' + meta + ')'); }
    if (hdl !== null && hdl < (fem ? 50 : 40)) t.push('HDL baixo (' + hdl + ' mg/dL)');
    if (tg !== null && tg >= 150) t.push('triglicerídeos de ' + tg + ' mg/dL, elevados');
    if (!t.length && (labSt(d.trig) === 'pos' || labSt(d.hdl) === 'pos' || labSt(d.colest_h) === 'pos')) t.push('histórico de ' + list([labSt(d.trig) === 'pos' ? 'triglicerídeos > 150 mg/dL' : '', labSt(d.hdl) === 'pos' ? 'HDL < 40 mg/dL' : '', labSt(d.colest_h) === 'pos' ? 'colesterol total > 200 mg/dL' : ''].filter(Boolean)));
    if (t.length) {
      A.push(B('Dislipidemia:') + ' ' + t.join('; ') + '.');
      const p = ['dieta com menos gorduras saturadas e ultraprocessados, atividade física'];
      if (statBad(d.estatina) && (dm || dcv) && (dcv || (age && age >= 40))) p.push('avaliar indicação de estatina (avaliação médica)');
      if (/^Tomei/.test(d.estatina || '')) p.push('investigar o motivo da interrupção da estatina');
      if (isSim(d.estatina)) p.push('manter a estatina e repetir o lipidograma em 3 meses se houve ajuste');
      p.push('repetir lipidograma conforme risco');
      P.push(B('Lipídios:') + ' ' + p.join('; ') + '.');
    }
  }

  // ---- rim
  {
    const t = [], p = [];
    const tfg = ok(n('tfg')) ? n('tfg') : null, rac = ok(n('lab_rac')) ? n('lab_rac') : null;
    if (tfg !== null && tfg < 60) { const g = tfg >= 45 ? 'G3a' : tfg >= 30 ? 'G3b' : tfg >= 15 ? 'G4' : 'G5'; t.push('TFG estimada de ' + tfg + ' mL/min/1,73 m² (' + g + ')'); }
    if (rac !== null && rac >= 30) t.push('relação albumina/creatinina de ' + rac + ' mg/g, com albuminúria' + (rac > 300 ? ' grave' : ' moderadamente aumentada'));
    if (d.drc === 'Sim' || cm.includes('Doença Renal')) t.push('doença renal crônica referida');
    if (pos(d.u_prot)) t.push('proteína na urina tipo I');
    if (t.length) {
      A.push(B('Função renal:') + ' ' + t.join('; ') + '. Alteração precisa ser confirmada após 3 meses para caracterizar doença renal crônica.');
      p.push('repetir creatinina/TFG e RAC em 3 meses para confirmação', 'evitar anti-inflamatórios e outros nefrotóxicos', 'controle rigoroso da pressão arterial e da glicemia', 'encaminhar à nefrologia conforme estágio e albuminúria');
      P.push(B('Rim:') + ' ' + p.join('; ') + '.');
    }
  }

  // ---- sangue e outros exames
  {
    const t = [], p = [];
    const hbl = ok(n('lab_hb')) ? n('lab_hb') : null;
    if ((hbl !== null && hbl < (d.gestante === 'Sim' ? 11 : fem ? 12 : 13)) || d.conjuntivas === 'Hipocorada') { // SOAPP v1: corte de 11 g/dL na gestação
      t.push('sinais de anemia' + (hbl !== null ? ' (hemoglobina ' + f1(hbl) + ' g/dL)' : ' (conjuntivas hipocoradas)'));
      p.push('investigar a causa da anemia (ferritina, vitamina B12, perdas) e tratar conforme achado');
    }
    const fer = n('lab_ferr'), vd = n('lab_vitd'), b12 = n('lab_b12'), tsh = n('lab_tsh'), k = n('lab_k'), na = n('lab_na'), ua = n('lab_urico'), tgo = n('lab_tgo'), tgp = n('lab_tgp'), pl = n('lab_plaq'), lc = n('lab_leuc');
    if (ok(fer) && fer < 30) t.push('ferritina baixa (' + fer + ' ng/mL)');
    if (ok(vd) && vd < 20) { t.push('vitamina D baixa (' + vd + ' ng/mL)'); p.push('orientar exposição solar e avaliar reposição de vitamina D'); }
    if (ok(b12) && b12 < 300) { t.push('vitamina B12 ' + (b12 < 200 ? 'baixa' : 'limítrofe') + ' (' + b12 + ' pg/mL), atenção ao uso de metformina'); p.push('avaliar reposição de vitamina B12'); }
    if (ok(tsh) && (tsh > 4.5 || tsh < 0.4)) { t.push('TSH de ' + f1(tsh) + ' µUI/mL, fora do habitual'); p.push('complementar a avaliação da tireoide (T4 livre)'); }
    if (ok(k) && (k < 3.5 || k > 5)) { t.push('potássio de ' + f1(k) + ' mEq/L, alterado'); p.push('repetir potássio e revisar medicamentos que o alteram'); }
    if (ok(na) && (na < 135 || na > 145)) { t.push('sódio de ' + na + ' mEq/L, alterado'); p.push('repetir sódio e investigar causa'); }
    if (ok(ua) && ua > (fem ? 6 : 7)) t.push('ácido úrico elevado (' + f1(ua) + ' mg/dL)');
    if ((ok(tgo) && tgo > 40) || (ok(tgp) && tgp > 40)) { t.push('transaminases elevadas'); p.push('investigar causa das transaminases elevadas (esteatose, medicamentos, álcool)'); }
    if (ok(pl) && (pl < 150000 || pl > 450000)) t.push('plaquetas fora do habitual (' + pl + '/mm³)');
    if (ok(lc) && (lc < 4000 || lc > 11000)) t.push('leucócitos fora do habitual (' + lc + '/mm³)');
    const u = [];
    if (pos(d.u_glic)) u.push('glicosúria');
    if (pos(d.u_nit) || pos(d.u_est) || /presen/i.test(d.u_bact || '')) u.push('sinais urinários de possível infecção');
    if (pos(d.u_hb)) u.push('hemoglobina na urina');
    if (u.length) { t.push('urina tipo I com ' + list(u)); p.push('correlacionar a urina tipo I com sintomas; considerar urocultura se houver sintomas'); }
    if (t.length) { A.push(B('Outras alterações laboratoriais:') + ' ' + list(t) + '.'); if (p.length) P.push(B('Exames:') + ' ' + p.join('; ') + '.'); }
  }

  // ---- risco cardiovascular
  if (cv && cv.cls) {
    const why = cv.why && cv.why.length ? ' (por ' + list(cv.why) + ')' : '';
    A.push(B('Risco cardiovascular:') + ' classificado como ' + cv.cls.label.toLowerCase() + ' pela classificação OPAS/HEARTS' + why + (d.dac === 'Sim' ? '; história familiar de doença arterial coronariana' : '') + '.');
    if (cv.cls.key === 'c3' || cv.cls.key === 'c4' || cv.cls.key === 'c5') P.push(B('Risco cardiovascular:') + ' controle rigoroso de PA, glicemia e lipídios; avaliar uso de estatina e antiagregante conforme indicação (avaliação médica); abordar tabagismo e atividade física.');
  }

  // ---- estilo de vida
  {
    const t = [], p = [];
    if (cm.includes('Tabagismo') || d.fumante === 'Sim') { t.push('tabagismo'); p.push('oferecer abordagem para cessação do tabagismo'); }
    if (cm.includes('Etilismo')) { t.push('uso de álcool'); p.push('orientar redução do consumo de álcool'); }
    if (d.exercicio === 'Não') { t.push('sedentarismo'); p.push('incentivar atividade física progressiva (meta de 150 min/semana)'); }
    if (d.consumo === 'Alimentos ultraprocessados' || d.consumo === 'Alimentos processados') { t.push('consumo predominante de alimentos ' + d.consumo.replace('Alimentos ', '').toLowerCase()); p.push('orientação alimentar: priorizar alimentos in natura'); }
    if (d.carbo === 'Simples') { t.push('carboidratos simples com mais frequência'); p.push('trocar por carboidratos integrais'); }
    if (d.hidrica) { const h = toNum(d.hidrica); if (ok(h) && h < 1.5) { t.push('baixa ingestão hídrica (' + d.hidrica + ' L/dia)'); p.push('estimular ingestão hídrica adequada'); } }
    if (/Dificuldades|Acorda|Sonolento/.test(d.sono || '')) { t.push('sono alterado'); p.push('orientar higiene do sono'); }
    if (t.length) { A.push(B('Estilo de vida:') + ' ' + list(t) + '.'); P.push(B('Estilo de vida:') + ' ' + p.join('; ') + '.'); }
  }

  // ---- adesão, compreensão e fatores sociais
  {
    const t = [], p = [];
    if (esqBad(d.esquece)) { t.push('baixa adesão medicamentosa (' + esqShort(d.esquece) + ')'); p.push('estratégias de adesão: caixa organizadora, alarmes, apoio familiar'); }
    if (finBad(d.dif_fin)) { t.push('dificuldade financeira para adquirir medicamentos'); p.push('verificar acesso na farmácia da UBS e Farmácia Popular; acionar assistência social'); }
    if (compBad(d.compreensao)) { t.push('baixa compreensão das doenças crônicas'); p.push('educação em saúde com linguagem simples e material ilustrado'); }
    if (/^Relatado/.test(d.deficit || '') || d.memoria === 'Prejudicada') { t.push('déficit cognitivo ou de memória'); p.push('envolver cuidador na administração dos medicamentos'); }
    if (d.suporte === 'Não') { t.push('sem suporte familiar ou rede de apoio'); p.push('mapear rede de apoio'); }
    if (Array.isArray(d.vulnerab) && d.vulnerab.length && !d.vulnerab.includes('Não')) { t.push('vulnerabilidade social'); p.push('articular com assistência social/CRAS'); }
    if (d.dependencia && d.dependencia !== 'Independente') { t.push('dependência ' + d.dependencia.toLowerCase() + ' para atividades'); p.push('avaliar necessidade de cuidador e visita domiciliar'); }
    if (t.length) { A.push(B('Adesão e contexto:') + ' ' + list(t) + '.'); P.push(B('Adesão e contexto:') + ' ' + p.join('; ') + '.'); }
  }

  // ---- saúde mental
  {
    const t = [];
    ['Depressão', 'Ansiedade', 'Sofrimento Mental'].forEach((x) => { if (cm.includes(x)) t.push(x.toLowerCase()); });
    if (['Ansioso', 'Angustiado', 'Choroso', 'Confuso / Desorientado'].includes(d.emocional)) t.push('estado emocional ' + d.emocional.toLowerCase());
    if (t.length) { A.push(B('Saúde mental:') + ' ' + list(t) + '.'); P.push(B('Saúde mental:') + ' escuta qualificada, avaliação de risco e encaminhamento ao CAPS/eMulti se necessário.'); }
  }

  // ---- queixas e achados físicos
  {
    const q = (Array.isArray(d.queixas) ? d.queixas : []).filter((v) => !/Nenhuma queixa/.test(v));
    const t = [];
    if (q.length) t.push(q.length + ' queixa(s) referida(s): ' + list(q.slice(0, 5).map((x) => x.replace(/^[^:]+: /, '').toLowerCase())) + (q.length > 5 ? ' e outras' : ''));
    if (d.edema === 'Sim') t.push('edema em membros inferiores');
    if (d.perfusao === 'Não') t.push('perfusão tissular inadequada');
    if (/^(Diminuída|Deficiente)/.test(d.visual || '')) t.push('acuidade visual comprometida');
    if (['Diminuída', 'Deficiente Auditivo'].includes(d.audicao)) t.push('audição comprometida');
    if (d.dor_mov === 'Sim' || isSim(d.limitacao)) t.push('dor ou limitação ao movimento');
    if (t.length) { A.push(B('Queixas e achados:') + ' ' + t.join('; ') + '.'); P.push(B('Queixas e achados:') + ' investigar e conduzir cada queixa conforme a avaliação clínica; encaminhar à oftalmologia/audiologia/fisioterapia quando indicado.'); }
  }


  // ---- aparelho respiratório
  {
    const rs = [], rp = [];
    if (d.ar_mv === 'MV ↓' || d.ar_mv === 'MV abolido') rs.push('murmúrio vesicular ' + (d.ar_mv === 'MV ↓' ? 'diminuído' : 'abolido'));
    const rt = arr0('ar_ra_tipo');
    if (d.ar_ra === 'c/RA') rs.push('ruídos adventícios' + (rt.length ? ' (' + list(rt.map((x) => x.toLowerCase())) + ')' : ''));
    if (rs.length) {
      A.push(B('Aparelho respiratório:') + ' ' + list(rs) + '.');
      rp.push('avaliar sintomas respiratórios, SpO₂ e frequência respiratória; considerar radiografia de tórax e avaliação médica' + (rt.some((x) => /Sibilos|Roncos/.test(x)) ? '; sibilos/roncos: investigar asma/DPOC e considerar espirometria' : '') + (rt.some((x) => /Estertores/.test(x)) ? '; estertores: avaliar congestão pulmonar/infecção' : '') + '.');
      P.push(B('Respiratório:') + ' ' + rp.join(' '));
    }
  }
  // ---- aparelho cardiovascular e abdome
  {
    const t = [], pp = [];
    const ca = [];
    if (d.cv_ritmo && d.cv_ritmo.startsWith('Irregular')) { ca.push('ritmo irregular'); pp.push('solicitar ECG e avaliação médica do ritmo.'); }
    if (d.cv_sopro === 'Presentes') { ca.push('sopro presente'); pp.push('avaliação médica do sopro; considerar ecocardiograma.'); }
    if (arr0('cv_ip').includes('Frêmito cardiovascular')) ca.push('frêmito cardiovascular');
    if (arr0('cv_ip').includes('Ictus cordis alterado')) ca.push('ictus cordis alterado');
    if (arr0('cv_bulhas').some((x) => x === 'Hipofonéticas' || x === 'Hiperfonéticas')) ca.push('alteração de bulhas');
    if (ca.length) { A.push(B('Aparelho cardiovascular:') + ' ' + list(ca) + '.'); P.push(B('Cardiovascular:') + ' ' + (pp.length ? pp.join(' ') : 'correlacionar clínica e avaliar necessidade de ECG/ecocardiograma.')); }
    const ab = [], pa = [];
    if (d.abd_massas === 'Presentes') { ab.push('massa abdominal palpável'); pa.push('investigar a massa com imagem (ultrassonografia) e encaminhar para avaliação médica.'); }
    if (d.abd_visc === 'Presentes') { ab.push('visceromegalia'); pa.push('investigar com ultrassonografia e exames laboratoriais.'); }
    if (d.abd_palp === 'Dolorosa') { ab.push('dor à palpação abdominal'); pa.push('avaliar sinais de alarme (descompressão brusca, defesa) e conduzir/encaminhar conforme gravidade.'); }
    if (d.abd_rha === 'Ausentes' || d.abd_rha === 'Aumentados' || d.abd_rha === 'Diminuídos') { ab.push('ruídos hidroaéreos ' + d.abd_rha.toLowerCase()); pa.push('correlacionar com sintomas (distensão, vômitos, dor) e avaliar necessidade de encaminhamento.'); }
    if (d.abd_abaul === 'Presentes') ab.push('abaulamento abdominal');
    if (ab.length) { A.push(B('Abdome:') + ' ' + list(ab) + '.'); P.push(B('Abdome:') + ' ' + (pa.length ? pa.join(' ') : 'reavaliar na próxima consulta.')); }
  }
  // ---- acompanhamento: hipoglicemia, retina, pés, humor, exames e PA muito elevada
  {
    if (ok(sbp) && ok(dbp) && (sbp >= 180 || dbp >= 110)) { A.push(B('PA muito elevada:') + ' ' + sbp + ' x ' + dbp + ' mmHg.'); P.push(B('PA muito elevada:') + ' reavaliar a aferição; investigar sintomas de lesão de órgão-alvo (dor no peito, falta de ar, déficit neurológico, alteração visual); avaliar encaminhamento conforme sintomas.'); }
    { const sp = n('spo2'); if (ok(sp) && sp < 95) { A.push(B('Saturação de oxigênio:') + ' SpO₂ de ' + sp + '%, abaixo do esperado.'); P.push(B('SpO₂:') + ' reavaliar a medida (perfusão, esmalte, mãos frias); investigar causa respiratória ou cardíaca' + (sp < 90 ? '; SpO₂ < 90%: avaliação médica imediata' : '; avaliar encaminhamento conforme sintomas') + '.'); } }
    if (d.hipo && d.hipo !== 'Não') { const gr = /grave/.test(d.hipo); A.push(B('Hipoglicemia:') + ' referida (' + (gr ? 'grave' : 'leve') + ') nos últimos 3 meses' + (d.hipo_perc === 'Não percebe os sintomas' ? ', sem percepção dos sintomas' : '') + '.'); P.push(B('Hipoglicemia:') + ' revisar doses, horários e alimentação; orientar reconhecimento e conduta' + (gr ? '; hipoglicemia grave: solicitar reavaliação do tratamento pelo médico com prioridade' : '') + '.'); }
    if (isSim(d.descomp)) { A.push(B('Descompensação aguda:') + ' houve ida ao pronto-socorro ou internação por complicações do diabetes no último ano (' + (/mais de uma/.test(d.descomp) ? 'mais de uma vez' : 'uma vez') + ').'); P.push(B('Descompensação:') + ' revisar fatores desencadeantes e plano de ação para dias de doença.'); }
    if (d.fundo === 'Nunca fez' || d.fundo === 'Há mais de 12 meses') { A.push(B('Rastreamento de retinopatia:') + ' fundo de olho ' + (d.fundo === 'Nunca fez' ? 'nunca realizado' : 'há mais de 12 meses') + '.'); P.push(B('Retinopatia:') + ' encaminhar à oftalmologia para fundo de olho dilatado.'); }
    else if (d.fundo_res === 'Com retinopatia') { A.push(B('Retinopatia diabética:') + ' referida em exame de fundo de olho.'); P.push(B('Retinopatia:') + ' manter seguimento oftalmológico e controle rigoroso de glicemia e PA.'); }
    if (c.pe_risco && c.pe_risco[0] !== '0') { A.push(B('Pé diabético:') + ' risco categoria ' + c.pe_risco[0] + '.'); P.push(B('Pé diabético:') + ' inspeção e cuidados dos pés em cada consulta, calçado adequado' + (c.pe_risco[0] >= '2' ? '; encaminhar ao serviço de referência' : '') + '; confirmar o intervalo de reavaliação com o protocolo da rede.'); }
    else if (d.pe_ult === 'Nunca' || d.pe_ult === 'Há mais de 12 meses') P.push(B('Pés:') + ' realizar o exame dos pés (monofilamento e pulsos) na consulta.');
    if (c.phq !== null && c.phq !== undefined && c.phq >= 3) { A.push(B('Rastreamento de depressão:') + ' PHQ-2 positivo (' + c.phq + ' pontos).'); P.push(B('Humor:') + ' aplicar o PHQ-9 e avaliar encaminhamento ao CAPS/eMulti.'); }
    const rv = (c.rot || []).filter((x) => x.st === 'venc' || x.st === 'nunca').map((x) => x.name.split(' (')[0].toLowerCase());
    if (rv.length) { A.push(B('Exames de rotina:') + ' ' + list(rv) + ' vencido(s) ou nunca realizado(s).'); P.push(B('Exames de rotina:') + ' solicitar ' + list(rv) + '.'); }
    const hv = (v) => v !== undefined && v !== null && v !== '';
    const mt = [];
    if (hv(d.meta_pas) && hv(d.meta_pad)) mt.push('PA < ' + d.meta_pas + ' x ' + d.meta_pad + ' mmHg');
    if (hv(d.meta_hba1c)) mt.push('HbA1c até ' + d.meta_hba1c + '%');
    if (hv(d.meta_peso)) mt.push('peso de ' + d.meta_peso + ' kg');
    if (hv(d.meta_ativ)) mt.push('atividade física de ' + d.meta_ativ + ' min/semana');
    if (mt.length) P.push(B('Metas pactuadas:') + ' ' + list(mt) + '.');
    { const esc = _A(d.metas_esc);
      const its = META.filter((m) => esc.includes(m.label)).map((m) => { return m.label; })
        .concat(_A(d.metas_lista).map((x) => (x || '').trim().replace(/;/g, ',')).filter(Boolean));
      if (its.length) P.push(B('Metas de autocuidado pactuadas:') + ' ' + its.join('; ') + '.'); }
  }

  // ---- continuidade do cuidado (consulta de seguimento)
  const isSeg = tipoKey(d.tipo_consulta) === 'seg';
  const pvPrev = isSeg ? parseAnterior(d.seg_texto) : null;
  const prevDet = {}; if (pvPrev) pvPrev.sigs.forEach((x) => { prevDet[x.label] = x.det; });
  const flagged = pvPrev ? pvPrev.pend : [];
  const notRe = [], carryOk = [];
  if (isSeg) {
    const sc = segCompare(d, c);
    if (sc.lines.length) A.push(B('Evolução desde a consulta anterior:') + ' ' + sc.lines.join('; ') + '.');
    const ev = [];
    if (d.seg_plano) ev.push(d.seg_plano === 'Totalmente' ? 'seguiu totalmente o plano combinado' : d.seg_plano === 'Parcialmente' ? 'seguiu parcialmente o plano combinado' : 'não seguiu o plano combinado');
    if (d.seg_metas && d.seg_metas !== 'Não havia metas') ev.push('metas pactuadas ' + d.seg_metas.toLowerCase());
    if (d.seg_retorno === 'Atrasado') ev.push('retorno atrasado');
    if (ev.length) A.push(B('Adesão ao plano:') + ' ' + list(ev) + '.');
    { const R = cmpPrev(d, pvPrev);
      if (R.fav.length) A.push(B('Evolução favorável:') + ' ' + R.fav.join('; ') + '.');
      if (R.mant.length) A.push('⟦h⟧' + B('Mantido:') + ' ' + R.mant.join('; ') + '.⟦/h⟧');
      if (R.pior.length) A.push(B('Persistência, piora ou novidade:') + ' ' + R.pior.join('; ') + '.');
      if (R.mud.length) A.push(B('Mudanças:') + ' ' + R.mud.join('; ') + '.'); }
    {
      const RS = refStatus(d, c), stOf = (lb) => RS.find((x) => x.sg.label === lb);
      const prevOk = ((pvPrev && pvPrev.okRef) || []).filter((lb) => stOf(lb));
      const flg = flagged.filter((lb) => stOf(lb));
      const alc = [], per = [], mnt = [], perd = [], nov = [];
      flg.forEach((lb) => {
        const r = stOf(lb), antes = prevDet[lb] ? 'antes: ' + prevDet[lb] : 'lacuna na consulta anterior';
        if (r.st === 'ok') alc.push(okTxt(lb) + ' (' + antes + ')');
        else if (r.st === 'gap') per.push(lb + ' (' + antes + (r.det ? '; agora: ' + _clean(r.det) : '; persiste') + ')');
        else notRe.push(lb);
      });
      prevOk.forEach((lb) => { const r = stOf(lb); if (r.st === 'ok') mnt.push(okTxt(lb)); else if (r.st === 'gap') perd.push(sigLine(lb, r.det) + ' (antes: ' + okTxt(lb) + ')'); else carryOk.push(lb); });
      RS.filter((r) => r.st === 'gap' && !flg.includes(r.sg.label) && !prevOk.includes(r.sg.label)).forEach((r) => nov.push(sigLine(r.sg.label, r.det)));
      const nA = flg.length + prevOk.length, kA = prevOk.length, okC = RS.filter((r) => r.st === 'ok').length, nC = RS.filter((r) => r.st !== 'unk').length;
      if (nA || nC) A.push(B('Acompanhamento e cuidado:') + ' consulta anterior com ' + kA + ' de ' + nA + ' critérios em conformidade; consulta atual com ' + okC + ' de ' + nC + (nA && nC ? (okC / nC > kA / nA ? ' (aproximação do perfil de referência)' : okC / nC < kA / nA ? ' (afastamento do perfil de referência)' : ' (sem alteração da proporção)') : '') + '.');
      if (alc.length) A.push(B('Metas alcançadas (lacuna fechada):') + ' ' + alc.join('; ') + '.');
      if (per.length) A.push(B('Metas em andamento (lacuna persiste):') + ' ' + per.join('; ') + '.');
      if (mnt.length) A.push('⟦h⟧' + B('Conformidades mantidas:') + ' ' + mnt.join('; ') + '.⟦/h⟧');
      if (perd.length) A.push(B('Regressão (perda de conformidade anterior):') + ' ' + perd.join('; ') + '.');
      if (nov.length) A.push(B('Novas lacunas em relação ao perfil de referência:') + ' ' + nov.join('; ') + '.');
      if (notRe.length) A.push(B('Ainda não reavaliados nesta consulta:') + ' ' + notRe.join('; ') + '.');
      if (per.length || perd.length || nov.length) P.push(B('Rumo ao perfil de referência (B pleno):') + ' pactuar as lacunas persistentes, as regressões e as novas lacunas, mantendo as conformidades já alcançadas' + (mnt.length ? ' (' + list(mnt.slice(0, 4)) + (mnt.length > 4 ? ' e outras' : '') + ')' : '') + '.');
      else if (alc.length || mnt.length) P.push(B('Perfil de referência (B pleno):') + ' todas as lacunas anteriores foram fechadas; manter as conformidades e reforçar o autocuidado.');
    }
    if (((pvPrev && pvPrev.metas) || []).some((m, i) => d['segm_' + i] === 'Não cumpriu' || d['segm_' + i] === 'Cumpriu parcialmente')) P.push(B('Metas de autocuidado:') + ' investigar barreiras às metas não cumpridas, valorizar as cumpridas e repactuar metas menores e viáveis.');
    if (d.seg_plano === 'Parcialmente' || d.seg_plano === 'Não seguiu') P.push(B('Adesão:') + ' investigar barreiras ao plano combinado e pactuar metas menores e viáveis.');
    if (d.seg_exames === 'Parte realizados' || d.seg_exames === 'Nenhum realizado') P.push(B('Exames:') + ' reforçar a coleta dos exames pendentes e verificar dificuldades de acesso.');
    if (d.seg_enc === 'Não realizados' || d.seg_enc === 'Em andamento') P.push(B('Encaminhamentos:') + ' verificar barreiras e acompanhar a agenda do serviço de referência.');
    if (d.seg_urg === 'Sim') P.push(B('Urgência/internação:') + ' obter resumo de alta ou relatório do atendimento e revisar o plano terapêutico.');
  }
  {
    const act = sigActive(d, c).filter((x) => !BEXCL.includes(x.sg.label)).map((x) => sigLine(x.sg.label, x.det));
    notRe.forEach((lb) => { if (!act.some((x) => x.startsWith(lb))) act.push(sigLine(lb, prevDet[lb])); });
    if (act.length) P.push('⟦h⟧' + B('Sinalizações de continuidade:') + ' ' + act.join('; ') + '.⟦/h⟧');
    { const okL = refStatus(d, c).filter((r) => r.st === 'ok').map((r) => r.sg.label); carryOk.forEach((lb) => { if (!okL.includes(lb)) okL.push(lb); });
      if (okL.length) P.push('⟦h⟧Conformes com o perfil de referência: ' + okL.join('; ') + '.⟦/h⟧'); }
    const rb = recBuild(d);
    if (rb) P.push('⟦h⟧Registro para o seguimento: ' + rb + '.⟦/h⟧');
  }

  // ---- seguimento
  if (A.length) {
    const g = [];
    if (tri1(d)) g.push(B('Seguimento:') + (d.reav ? ' retorno em ' + d.reav : ' retorno conforme o calendário de pré-natal') + '; reforçar sinais de alarme (sangramento vaginal, dor abdominal intensa, febre, vômitos incoercíveis, cefaleia intensa, alterações visuais) e vacinação em dia; reavaliar exames pendentes.');
    else g.push(B('Seguimento:') + (d.reav ? ' retorno em ' + d.reav + ' para reavaliar as metas pactuadas' : uncontrolled ? ' retorno em 2 a 4 semanas para reavaliar o controle de PA e/ou glicemia' : ' retorno em cerca de 3 meses, ou antes se houver sintomas') + '; reforçar sinais de alerta (dor no peito, falta de ar, déficit neurológico, glicemia muito alta ou baixa) e vacinação em dia; reavaliar exames pendentes.');
    P.push(...g);
  }
  return { avaliacao: A.join('\n'), plano: P.join('\n') };
}

/* ====================================================================
   LEITURA DE EXAMES: reconhece resultados em linhas de texto de laudos
   ==================================================================== */
const LAB_RULES = [
  { id: 'lab_glic', re: /\b(glicose|glicemia)\b/, not: /urin|capilar|pos|media|estimada|tolerancia|curva|sobrecarga|apos|\b2 ?h\b/, min: 30, max: 800 },
  { id: 'lab_hba1c', re: /hemoglobina glic|\bhba1c\b|\ba1c\b|glico ?hemoglobina|hemoglobina a1c/, not: /media|estimada/, min: 3, max: 20 },
  { id: 'colest', re: /colesterol,? total|colesterol total/, not: /\bhdl\b|\bldl\b|vldl|nao[ -]?hdl/, min: 50, max: 700 },
  { id: 'lab_hdl', re: /colesterol hdl|hdl[ -]?colesterol|\bhdl\b/, not: /nao[ -]?hdl|relacao|razao|\bct ?\/ ?hdl/, min: 10, max: 200 },
  { id: 'lab_ldl', re: /colesterol ldl|ldl[ -]?colesterol|\bldl\b/, not: /vldl|relacao|razao/, min: 10, max: 500 },
  { id: 'lab_trig', re: /triglicer/, not: /vldl/, min: 20, max: 3000 },
  { id: 'creat', re: /creatinina/, not: /depura|clearance|urin|relacao|razao|albumin|\bclear/, min: 0.2, max: 20 },
  { id: 'tfg', re: /filtracao glomerular|\btfg\b|\begfr\b|\brfg\b|ckd-?epi|\bmdrd\b/, not: /urin|afro|negro/, min: 3, max: 200 },
  { id: 'lab_ureia', re: /\bureia\b/, not: /urin|nitrogenio/, min: 5, max: 400 },
  { id: 'lab_urico', re: /acido urico/, not: /urin/, min: 1, max: 25 },
  { id: 'lab_tgo', re: /\btgo\b|\bast\b|transaminase (glutamico )?oxalacetica|aspartato/, not: /relacao|razao/, min: 5, max: 3000 },
  { id: 'lab_tgp', re: /\btgp\b|\balt\b|transaminase (glutamico )?piruvica|alanina amino/, not: /relacao|razao/, min: 5, max: 3000 },
  { id: 'lab_hem', re: /\bhemacias\b|eritrocitos|globulos vermelhos/, not: /volume|hemoglobina|concentracao|distribuicao|urin/, min: 0.5, max: 12 },
  { id: 'lab_ht', re: /hematocrito|\bhct\b/, not: /^$/, min: 5, max: 70 },
  { id: 'lab_vcm', re: /\bvcm\b|volume corpuscular medio/, not: /^$/, min: 40, max: 150 },
  { id: 'lab_hcm', re: /\bhcm\b|hemoglobina corpuscular media/, not: /concentracao/, min: 10, max: 50 },
  { id: 'lab_chcm', re: /\bchcm\b|concentracao (media )?de hemoglobina corpuscular/, not: /^$/, min: 20, max: 45 },
  { id: 'lab_rdw', re: /\brdw\b|distribuicao (do )?(tamanho|volume)? ?(das )?hemacias|amplitude de distribuicao/, not: /^$/, min: 5, max: 40 },
  { id: 'lab_leuc', re: /leucocitos|globulos brancos/, not: /segmentad|linfoc|eosin|basof|monoc|bastonet|neutrof|diferencial|esterase|urin|campo/, min: 0.5, max: 500000, k: true },
  { id: 'lab_seg', re: /segmentados/, not: /^$/, min: 0, max: 100000, diff: true },
  { id: 'lab_eos', re: /eosinofilos/, not: /^$/, min: 0, max: 100000, diff: true },
  { id: 'lab_bas', re: /basofilos/, not: /^$/, min: 0, max: 100000, diff: true },
  { id: 'lab_linfrel', re: /linfocitos relativ/, not: /^$/, min: 0, max: 100, diff: true },
  { id: 'lab_linf', re: /linfocitos/, not: /relativ|atipic/, min: 0, max: 100000, diff: true },
  { id: 'lab_mono', re: /monocitos/, not: /^$/, min: 0, max: 100000, diff: true },
  { id: 'lab_plaq', re: /plaquetas/, not: /volume|\bvpm\b|medio/, min: 5, max: 2000000, k: true },
  { id: 'lab_hb', re: /hemoglobina/, not: /glic|corpuscular|media|\bhcm\b|\bchcm\b|a1c|fetal|\bs\b|concentracao|urin/, min: 3, max: 25 },
  { id: 'lab_tsh', re: /\btsh\b|hormonio tireoestimulante|tireotrofico/, not: /anticorpo|receptor/, min: 0.01, max: 200 },
  { id: 'lab_ferr', re: /ferritina/, not: /^$/, min: 1, max: 6000 },
  { id: 'lab_vitd', re: /vitamina ?d\b|hidroxivitamina ?d|25[ -]?(oh|hidroxi)/, not: /^$/, min: 3, max: 250 },
  { id: 'lab_b12', re: /vitamina ?b ?-?12|cobalamina/, not: /^$/, min: 50, max: 4000 },
  { id: 'lab_k', re: /\bpotassio\b/, not: /urin/, min: 2, max: 9 },
  { id: 'lab_na', re: /\bsodio\b/, not: /urin/, min: 110, max: 180 },
  { id: 'lab_rac', re: /relacao albumina|microalbumin|albuminuria|\brac\b/, not: /^$/, min: 0, max: 20000 },
];
const LAB_CONV = { // unidade lida -> fator para a unidade do formulário
  colest: { 'mmol/l': 38.67 }, lab_hdl: { 'mmol/l': 38.67 }, lab_ldl: { 'mmol/l': 38.67 },
  lab_trig: { 'mmol/l': 88.57 }, lab_glic: { 'mmol/l': 18.016 }, creat: { 'umol/l': 1 / 88.4, 'µmol/l': 1 / 88.4 },
};
function labNorm(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
function labNumber(str) {
  let t = str;
  if (t.includes('.') && t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (t.includes(',')) t = t.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const x = parseFloat(t);
  return isFinite(x) ? x : NaN;
}
function labPick(rem, rule) {
  const re = /([<>]=?)?\s*(\d+(?:[.,]\d+)*)\s*([a-zµ%\/][a-zµ%\/0-9²\.]*)?/gi;
  let m;
  while ((m = re.exec(rem))) {
    const before = rem.slice(0, m.index);
    if (/valor|referenc|desejav|otimo|normal|\bate\b|inferior|superior|menor|maior|ideal|risco|metodo|material/.test(before)) return null;
    const numStart = m.index + (m[0].length - m[0].trimStart().length) + (m[1] ? m[0].indexOf(m[2]) - (m[0].length - m[0].trimStart().length) : 0);
    const at = rem.indexOf(m[2], m.index);
    const prev = rem[at - 1];
    if (prev && /[a-z]/i.test(prev)) continue;
    if (m[1]) continue;
    const tail = rem.slice(at);
    if (/^\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4}/.test(tail) || /^\d{1,2}:\d{2}/.test(tail)) continue;
    if (/^\d+\s*-\s*[a-z]/i.test(tail)) continue;
    let v = labNumber(m[2]);
    if (isNaN(v)) continue;
    let unit = (m[3] || '').toLowerCase().replace(/\.$/, '');
    const f = (LAB_CONV[rule.id] || {})[unit];
    if (f) v = v * f;
    if (v < rule.min || v > rule.max) continue;
    return { v, raw: m[2], unit };
  }
  return null;
}

const URINA_RULES = [
  ['u_ph', /\bph\b/], ['u_dens', /densidade/], ['u_hb', /hemoglobina|sangue oculto/], ['u_prot', /proteina/],
  ['u_glic', /glicose/], ['u_cet', /corpos? cetonicos?|cetonas?/], ['u_uro', /urobilinogenio/], ['u_bili', /bilirrubina/],
  ['u_nit', /nitrito/], ['u_est', /esterase( leucocitaria)?/],
];
const URINA_START = /urina (tipo|rotina)|\beas\b|elementos anormais|exame (qualitativo )?de urina|sumario de urina|urina i\b/;
const URINA_STOP = /hemograma|colesterol|triglicer|creatinina|hemoglobina glic|\btsh\b|ferritina|\bureia\b|potassio|\bsodio\b|\btgo\b|\btgp\b|vitamina|acido urico|plaquetas|parasit|fezes|leucograma/;
function urinaVal(origRest, normRest) {
  const t = normRest.replace(/^[\s:.\-–…]+/, '');
  const off = normRest.length - t.length;
  const m = /^(negativ[oa]s?|positiv[oa]s?|normal|ausentes?|presentes?|nao reagente|reagente|tracos?|indicios|\+{1,4}|raras?|\d+(?:[.,]\d+)?(?:\s*(?:mg\/dl|mg|g\/l|u\/ml|e\.?u\.?\/dl|eu\/dl|ug\/dl))?|[<>]\s*\d+)/.exec(t);
  if (!m) return '';
  const raw = origRest.length === normRest.length ? origRest.slice(off, off + m[0].length) : m[0];
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
function parseLabs(lines, afro) {
  const orig = lines.map((s) => String(s).replace(/\s+/g, ' ').trim());
  const norm = orig.map((s) => labNorm(s).replace(/\b(c\.h\.c\.m|h\.c\.m|r\.d\.w|v\.c\.m)\.?/g, (m) => m.replace(/\./g, '')));
  const full = norm.join('\n');
  let date = '';
  const dm = /(coleta|colhid[oa]|data do exame|data de realizacao|realizado em|recebimento)[^0-9]{0,30}(\d{2}\/\d{2}\/\d{4})/.exec(full);
  if (dm) date = dm[2];
  const found = {};
  const urine = {};
  const alt = {};
  // bloco da urina tipo I
  const skip = new Set();
  let us = norm.findIndex((l) => URINA_START.test(l));
  if (us >= 0) {
    let ue = Math.min(norm.length, us + 45);
    for (let k = us + 3; k < ue; k++) if (URINA_STOP.test(norm[k]) && !/urin/.test(norm[k])) { ue = k; break; }
    for (let k = us; k < ue; k++) skip.add(k);
    for (let k = us; k < ue; k++) {
      const l = norm[k];
      for (const [id, re] of URINA_RULES) {
        if (urine[id]) continue;
        const m = re.exec(l);
        if (!m || m.index > 30) continue;
        let v = urinaVal(orig[k].slice(m.index + m[0].length), l.slice(m.index + m[0].length));
        if (!v && k + 1 < ue && norm[k + 1].length < 25 && !URINA_RULES.some(([, r2]) => r2.test(norm[k + 1]))) v = urinaVal(orig[k + 1], norm[k + 1]);
        if (v) urine[id] = v;
      }
      const bm = /bacteria/.exec(l);
      if (bm && !urine.u_bact) {
        const rest = l.slice(bm.index + bm[0].length);
        if (!/ausen|nao (obs|visual|detect)|negativ|inexist|nao ha|^\s*$/.test(rest)) {
          const q = /raras?|poucas?|escassas?|moderadas?|numerosas?|muitas?|abundantes?|algumas?|\++/.exec(rest);
          urine.u_bact = 'Presença de bactérias' + (q ? ' (' + q[0] + ')' : '');
        }
      }
    }
  }
  const otherRe = LAB_RULES.map((r) => r.re);
  const resText = (i, from) => {
    for (let j = i; j <= i + 4 && j < norm.length; j++) {
      if (j > i && (otherRe.some((r) => r.test(norm[j])) || skip.has(j))) break;
      const p = norm[j].indexOf('resultado', j === i ? from : 0);
      if (p >= 0) { const t = norm[j].slice(p + 9).replace(/^[\s:.\-]+/, ''); return t || (norm[j + 1] || ''); }
    }
    return '';
  };
  const nums = (t) => {
    const cut = t.search(/valor|referenc|desejav|otimo|\bnormal\b|\bate\b|inferior|superior|menor|maior|ideal/);
    const s = cut >= 0 ? t.slice(0, cut) : t;
    const out = []; const re = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?/g; let m;
    while ((m = re.exec(s))) {
      if (/[a-z]/.test(s.charAt(m.index - 1) || ' ')) continue;
      const after = s.slice(m.index + m[0].length, m.index + m[0].length + 10);
      if (/^[\/.]\d/.test(after) && /^\/\d{1,2}\/\d/.test(after)) continue;
      const v = parseFloat(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : ''));
      out.push({ v, raw: m[0], after });
    }
    return out;
  };
  const dec = (v) => String(Math.round(v * 100) / 100).replace('.', ',');
  const diffPick = (t) => {
    const ns = nums(t);
    let p = ns.find((n) => /^\s*%/.test(n.after));
    let a = ns.find((n) => /^\s*(\/\s*(mm|ul|µl|ml)|mil\b|x ?10)/.test(n.after));
    if (!p && !a) {
      if (ns.length >= 2 && ns[0].v <= 100) { p = ns[0]; a = ns[1]; }
      else if (ns.length >= 1) { if (ns[0].v <= 100) p = ns[0]; else a = ns[0]; }
    }
    if (p && !a) { const nx = ns.find((n) => n !== p && ns.indexOf(n) > ns.indexOf(p)); if (nx) a = nx; }
    return { p, a };
  };
  LAB_RULES.forEach((rule) => {
    for (let i = 0; i < norm.length; i++) {
      if (skip.has(i)) continue;
      const line = norm[i];
      const m = rule.re.exec(line);
      if (!m || rule.not.test(line)) continue;
      const from = m.index + m[0].length;
      const cands = [];
      const rs = resText(i, from);
      if (rs) cands.push(rs);
      cands.push(line.slice(from));
      for (let k = 1; k <= 2 && i + k < norm.length; k++) {
        const nx = norm[i + k];
        if (otherRe.some((r) => r.test(nx)) || rule.not.test(nx) || skip.has(i + k)) break;
        cands.push(nx);
      }
      if (rule.diff) {
        for (const t of cands) {
          const { p, a } = diffPick(t);
          if (p || a) {
            if (p && p.v >= rule.min && (rule.id === 'lab_linfrel' ? p.v <= 100 : true)) found[rule.id] = { value: dec(p.v), num: p.v, unit: '%' };
            if (a && rule.id !== 'lab_linfrel') found[rule.id + '_abs'] = { value: String(Math.round(a.v < 100 && /mil/.test(a.after) ? a.v * 1000 : a.v)), num: a.v, unit: '/mm3' };
            if (found[rule.id] || found[rule.id + '_abs']) return;
          }
        }
        continue;
      }
      let hit = null;
      for (const t of cands) { hit = labPick(t, rule); if (hit) break; }
      if (hit) {
        let v = hit.v;
        if (rule.k && v < (rule.id === 'lab_plaq' ? 2000 : 200)) v = v * 1000;
        const conv = LAB_CONV[rule.id] && v !== labNumber(hit.raw);
        const str = rule.k ? String(Math.round(v)) : conv ? String(Math.round(v * 10) / 10).replace('.', ',') : hit.raw.replace(/\.(?=\d{3}$)/, '').replace('.', ',');
        found[rule.id] = { value: str, num: v, unit: hit.unit };
        return;
      }
    }
  });
  // TFG/RFG por etnia (afro-americanos x não afro-americanos)
  const tfgRe = LAB_RULES.find((r) => r.id === 'tfg').re;
  for (let i = 0; i < norm.length; i++) {
    const m = /(nao[ -]?)?(afro[- ]?(americanos?|descendentes?|brasileir[oa]s?)?|negros?)/.exec(norm[i]);
    if (!m || skip.has(i)) continue;
    if (!(tfgRe.test(norm[i]) || tfgRe.test(norm[i - 1] || '') || tfgRe.test(norm[i - 2] || ''))) continue;
    const isNon = !!m[1] || /nao[ -]?(afro|negro)/.test(norm[i]);
    const rule = { id: 'tfg', min: 3, max: 200 };
    const cands = [norm[i].slice(m.index + m[0].length), norm[i + 1] || ''];
    let hit = null;
    for (const t of cands) { hit = labPick(t, rule); if (hit) break; }
    if (hit) alt[isNon ? 'nafro' : 'afro'] = hit.raw.replace(/\.(?=\d{3}$)/, '').replace('.', ',');
  }
  if (alt.afro || alt.nafro) {
    const v = afro ? (alt.afro || alt.nafro) : (alt.nafro || alt.afro);
    found.tfg = { value: v, num: labNumber(v), unit: 'ml/min' };
  }
  return { date, found, urine, alt };
}


/* ====================================================================
   TABELA UNIFICADA SIGTAP (procedimentos laboratoriais): código e descrição
   ==================================================================== */
const LAB_CATALOG = [["202090019","ACIDO URICO LIQUIDO NO SINOVIAL E DERRAMES"],["202090027","ADENOGRAMA"],["202050017","ANALISE DE CARACTERES FISICOS, ELEMENTOS E SEDIMENTO DA URINA"],["202080013","ANTIBIOGRAMA"],["202080021","ANTIBIOGRAMA C/ CONCENTRACAO INIBITORIA MINIMA"],["202080030","ANTIBIOGRAMA P/ MICOBACTERIAS"],["202080056","BACILOSCOPIA DIRETA P/ BAAR (HANSENIASE)"],["202080064","BACILOSCOPIA DIRETA P/ BAAR TUBERCULOS (CONTROLE)"],["202080048","BACILOSCOPIA DIRETA P/ BAAR TUBERCULOSE (DIAGNÓSTICA)"],["202080072","BACTEROSCOPIA (GRAM)"],["202090035","CITOLOGIA P/ CLAMIDIA"],["202090043","CITOLOGIA P/ HERPESVIRUS"],["202020010","CITOQUIMICA HEMATOLOGICA"],["202050025","CLEARANCE DE CREATININA"],["202050033","CLEARANCE DE FOSFATO"],["202050041","CLEARANCE DE UREIA"],["202010015","CLEARANCE OSMOLAR"],["202050050","CONTAGEM DE ADDIS"],["202030016","CONTAGEM DE LINFOCITOS B"],["202030024","CONTAGEM DE LINFOCITOS CD4/CD8"],["202030032","CONTAGEM DE LINFOCITOS T TOTAIS"],["202020029","CONTAGEM DE PLAQUETAS"],["202020037","CONTAGEM DE RETICULOCITOS"],["202090051","CONTAGEM ESPECIFICA DE CELULAS NO LIQUOR"],["202090060","CONTAGEM GLOBAL DE CELULAS NO LIQUOR"],["202080080","CULTURA DE BACTERIAS P/ IDENTIFICACAO"],["202080099","CULTURA DO LEITE MATERNO (POS-PASTEURIZACAO)"],["202080102","CULTURA P/ HERPESVIRUS"],["202080110","CULTURA PARA BAAR"],["202080129","CULTURA PARA BACTERIAS ANAEROBICAS"],["202080137","CULTURA PARA IDENTIFICACAO DE FUNGOS"],["202030040","DETECCAO DE RNA DO HIV-1 (QUALITATIVO)"],["202030059","DETECCAO DE RNA DO VIRUS DA HEPATITE C (QUALITATIVO)"],["202110010","DETECCAO DE VARIANTES DA HEMOGLOBINA (DIAGNOSTICO TARDIO)"],["202110133","DETECÇÃO MOLECULAR DE MUTAÇÃO EM DEFICIÊNCIA DE BIOTINIDASE"],["202110028","DETECCAO MOLECULAR DE MUTACAO EM HEMOGLOBINOPATIAS (CONFIRMATORIO)"],["202110125","DETECÇÃO MOLECULAR DE MUTAÇÃO EM HIPERPLASIA ADRENAL CONGÊNITA"],["202110036","DETECCAO MOLECULAR EM FIBROSE CISTICA (CONFIRMATORIO)"],["202120015","DETERMINACAO DE ANTICORPOS ANTIPLAQUETARIOS"],["202010023","DETERMINACAO DE CAPACIDADE DE FIXACAO DO FERRO"],["202100014","DETERMINACAO DE CARIOTIPO EM CULTURA DE LONGA DURACAO (C/ TECNICA DE BANDAS)"],["202100022","DETERMINACAO DE CARIOTIPO EM MEDULA OSSEA E VILOSIDADES CORIONICAS (C/ TECNICA DE BANDAS)"],["202100030","DETERMINACAO DE CARIOTIPO EM SANGUE PERIFERICO (C/ TECNICA DE BANDAS)"],["202030067","DETERMINACAO DE COMPLEMENTO (CH50)"],["202010031","DETERMINACAO DE CROMATOGRAFIA DE AMINOACIDOS"],["202020045","DETERMINACAO DE CURVA DE RESISTENCIA GLOBULAR"],["202010040","DETERMINACAO DE CURVA GLICEMICA (2 DOSAGENS)"],["202010058","DETERMINACAO DE CURVA GLICEMICA C/ INDUCAO POR CORTISONA ( 5 DOSAGENS)"],["202010066","DETERMINACAO DE CURVA GLICEMICA C/ INDUCAO POR CORTISONA (4 DOSAGENS)"],["202010074","DETERMINACAO DE CURVA GLICEMICA CLASSICA (5 DOSAGENS)"],["202020053","DETERMINACAO DE ENZIMAS ERITROCITARIAS (CADA)"],["202030075","DETERMINACAO DE FATOR REUMATOIDE"],["202090078","DETERMINACAO DE FOSFOLIPIDIOS RELACAO LECITINA - ESFINGOMIELINA NO LIQUIDO AMNIOTICO"],["202060012","DETERMINACAO DE INDICE DE TIROXINA LIVRE"],["202050068","DETERMINACAO DE OSMOLALIDADE"],["202010082","DETERMINACAO DE OSMOLARIDADE"],["202060020","DETERMINACAO DE RETENCAO DE T3"],["202020061","DETERMINACAO DE SULFO-HEMOGLOBINA"],["202060039","DETERMINACAO DE T3 REVERSO"],["202020070","DETERMINACAO DE TEMPO DE COAGULACAO"],["202020088","DETERMINACAO DE TEMPO DE LISE DA EUGLOBULINA"],["202020100","DETERMINACAO DE TEMPO DE SANGRAMENTO DE IVY"],["202020096","DETERMINACAO DE TEMPO DE SANGRAMENTO -DUKE"],["202020118","DETERMINACAO DE TEMPO DE SOBREVIDA DE HEMACIAS"],["202020126","DETERMINACAO DE TEMPO DE TROMBINA"],["202020134","DETERMINACAO DE TEMPO DE TROMBOPLASTINA PARCIAL ATIVADA (TTP ATIVADA)"],["202020142","DETERMINACAO DE TEMPO E ATIVIDADE DA PROTROMBINA (TAP)"],["202020150","DETERMINACAO DE VELOCIDADE DE HEMOSSEDIMENTACAO (VHS)"],["202120023","DETERMINACAO DIRETA E REVERSA DE GRUPO ABO"],["202030083","DETERMINACAO QUANTITATIVA DE PROTEINA C REATIVA"],["202110109","DOSAGEM DA ATIVIDADE DA BIOTINIDASE EM AMOSTRAS DE SANGUE EM PAPEL DE FILTRO"],["202031195","DOSAGEM DA FRAÇÃO C1Q DO COMPLEMENTO"],["202110095","DOSAGEM DE 17 HIDROXI PROGESTERONA EM PAPEL DE FILTRO"],["202060047","DOSAGEM DE 17-ALFA-HIDROXIPROGESTERONA"],["202060055","DOSAGEM DE 17-CETOSTEROIDES TOTAIS"],["202060063","DOSAGEM DE 17-HIDROXICORTICOSTEROIDES"],["202010767","DOSAGEM DE 25 HIDROXIVITAMINA D"],["202010090","DOSAGEM DE 5-NUCLEOTIDASE"],["202010104","DOSAGEM DE ACETONA"],["202060071","DOSAGEM DE ACIDO 5-HIDROXI-INDOL-ACETICO (SEROTONINA)"],["202010112","DOSAGEM DE ACIDO ASCORBICO"],["202070018","DOSAGEM DE ACIDO DELTA-AMINOLEVULINICO"],["202070026","DOSAGEM DE ACIDO HIPURICO"],["202070034","DOSAGEM DE ACIDO MANDELICO"],["202070042","DOSAGEM DE ACIDO METIL-HIPURICO"],["202010120","DOSAGEM DE ACIDO URICO"],["202070050","DOSAGEM DE ACIDO VALPROICO"],["202010139","DOSAGEM DE ACIDO VANILMANDELICO"],["202050076","DOSAGEM DE ACUCARES (POR CROMATOGRAFIA)"],["202060080","DOSAGEM DE ADRENOCORTICOTROFICO (ACTH)"],["202070069","DOSAGEM DE ALA-DESIDRATASE"],["202070077","DOSAGEM DE ALCOOL ETILICO"],["202010147","DOSAGEM DE ALDOLASE"],["202060098","DOSAGEM DE ALDOSTERONA"],["202010155","DOSAGEM DE ALFA-1-ANTITRIPSINA"],["202010163","DOSAGEM DE ALFA-1-GLICOPROTEINA ACIDA"],["202010171","DOSAGEM DE ALFA-2-MACROGLOBULINA"],["202030091","DOSAGEM DE ALFA-FETOPROTEINA"],["202070085","DOSAGEM DE ALUMINIO"],["202010180","DOSAGEM DE AMILASE"],["202070093","DOSAGEM DE AMINOGLICOSIDEOS"],["202010198","DOSAGEM DE AMONIA"],["202060101","DOSAGEM DE AMP CICLICO"],["202060110","DOSAGEM DE ANDROSTENEDIONA"],["202070107","DOSAGEM DE ANFETAMINAS"],["202020169","DOSAGEM DE ANTICOAGULANTE CIRCULANTE"],["202031187","DOSAGEM DE ANTICORPOS ANTITRANSGLUTAMINAISE RECOMBINANTE HUMANO IGA"],["202070115","DOSAGEM DE ANTIDEPRESSIVOS TRICICLICOS"],["202030105","DOSAGEM DE ANTIGENO PROSTATICO ESPECIFICO (PSA)"],["202020177","DOSAGEM DE ANTITROMBINA III"],["202070123","DOSAGEM DE BARBITURATOS"],["202070131","DOSAGEM DE BENZODIAZEPINICOS"],["202030113","DOSAGEM DE BETA-2-MICROGLOBULINA"],["202010201","DOSAGEM DE BILIRRUBINA TOTAL E FRACOES"],["202070140","DOSAGEM DE CADMIO"],["202010210","DOSAGEM DE CALCIO"],["202010228","DOSAGEM DE CALCIO IONIZAVEL"],["202060128","DOSAGEM DE CALCITONINA"],["202070158","DOSAGEM DE CARBAMAZEPINA"],["202070166","DOSAGEM DE CARBOXI-HEMOGLOBINA"],["202010236","DOSAGEM DE CAROTENO"],["202010244","DOSAGEM DE CATECOLAMINAS"],["202010252","DOSAGEM DE CERULOPLASMINA"],["202070174","DOSAGEM DE CHUMBO"],["202070182","DOSAGEM DE CICLOSPORINA"],["202050084","DOSAGEM DE CITRATO"],["202010260","DOSAGEM DE CLORETO"],["202110141","DOSAGEM DE CLORETO NO SUOR"],["202070190","DOSAGEM DE COBRE"],["202010279","DOSAGEM DE COLESTEROL HDL"],["202010287","DOSAGEM DE COLESTEROL LDL"],["202010295","DOSAGEM DE COLESTEROL TOTAL"],["202010309","DOSAGEM DE COLINESTERASE"],["202030121","DOSAGEM DE COMPLEMENTO C3"],["202030130","DOSAGEM DE COMPLEMENTO C4"],["202060136","DOSAGEM DE CORTISOL"],["202010317","DOSAGEM DE CREATININA"],["202090086","DOSAGEM DE CREATININA NO LIQUIDO AMNIOTICO"],["202010325","DOSAGEM DE CREATINOFOSFOQUINASE (CPK)"],["202010333","DOSAGEM DE CREATINOFOSFOQUINASE FRACAO MB"],["202030148","DOSAGEM DE CRIOAGLUTININA"],["202060144","DOSAGEM DE DEHIDROEPIANDROSTERONA (DHEA)"],["202010341","DOSAGEM DE DESIDROGENASE ALFA-HIDROXIBUTIRICA"],["202010350","DOSAGEM DE DESIDROGENASE GLUTAMICA"],["202010368","DOSAGEM DE DESIDROGENASE LATICA"],["202010376","DOSAGEM DE DESIDROGENASE LATICA (ISOENZIMAS FRACIONADAS)"],["202070204","DOSAGEM DE DIGITALICOS (DIGOXINA, DIGITOXINA)"],["202060152","DOSAGEM DE DIHIDROTESTOTERONA (DHT)"],["202040011","DOSAGEM DE ESTERCOBILINOGENIO FECAL"],["202060160","DOSAGEM DE ESTRADIOL"],["202060179","DOSAGEM DE ESTRIOL"],["202060187","DOSAGEM DE ESTRONA"],["202070212","DOSAGEM DE ETOSSUXIMIDA"],["202020185","DOSAGEM DE FATOR II"],["202020193","DOSAGEM DE FATOR IX"],["202020207","DOSAGEM DE FATOR V"],["202020215","DOSAGEM DE FATOR VII"],["202020223","DOSAGEM DE FATOR VIII"],["202020231","DOSAGEM DE FATOR VIII (INIBIDOR)"],["202020240","DOSAGEM DE FATOR VON WILLEBRAND (ANTIGENO)"],["202020258","DOSAGEM DE FATOR X"],["202020266","DOSAGEM DE FATOR XI"],["202020274","DOSAGEM DE FATOR XII"],["202020282","DOSAGEM DE FATOR XIII"],["202110044","DOSAGEM DE FENILALANINA (CONTROLE / DIAGNOSTICO TARDIO)"],["202110052","DOSAGEM DE FENILALANINA E TSH OU T4"],["202110060","DOSAGEM DE FENILALANINA TSH OU T4 E DETECCAO DA VARIANTE DE HEMOGLOBINA"],["202070220","DOSAGEM DE FENITOINA"],["202070239","DOSAGEM DE FENOL"],["202010384","DOSAGEM DE FERRITINA"],["202010392","DOSAGEM DE FERRO SERICO"],["202020290","DOSAGEM DE FIBRINOGENIO"],["202010406","DOSAGEM DE FOLATO"],["202070247","DOSAGEM DE FORMALDEIDO"],["202090221","DOSAGEM DE FOSFATASE ÁCIDA NO ESPERMA"],["202010414","DOSAGEM DE FOSFATASE ACIDA TOTAL"],["202010422","DOSAGEM DE FOSFATASE ALCALINA"],["202090094","DOSAGEM DE FOSFATASE ALCALINA NO ESPERMA"],["202010430","DOSAGEM DE FOSFORO"],["202010449","DOSAGEM DE FRACAO PROSTATICA DA FOSFATASE ACIDA"],["202090108","DOSAGEM DE FRUTOSE"],["202090116","DOSAGEM DE FRUTOSE NO ESPERMA"],["202010457","DOSAGEM DE GALACTOSE"],["202010465","DOSAGEM DE GAMA-GLUTAMIL-TRANSFERASE (GAMA GT)"],["202060195","DOSAGEM DE GASTRINA"],["202010473","DOSAGEM DE GLICOSE"],["202090124","DOSAGEM DE GLICOSE NO LIQUIDO SINOVIAL E DERRAMES"],["202010481","DOSAGEM DE GLICOSE-6-FOSFATO DESIDROGENASE"],["202060209","DOSAGEM DE GLOBULINA TRANSPORTADORA DE TIROXINA"],["202060217","DOSAGEM DE GONADOTROFINA CORIONICA HUMANA (HCG, BETA HCG)"],["202040020","DOSAGEM DE GORDURA FECAL"],["202010490","DOSAGEM DE HAPTOGLOBINA"],["202020304","DOSAGEM DE HEMOGLOBINA"],["202020312","DOSAGEM DE HEMOGLOBINA - INSTABILIDADE A 37OC"],["202020320","DOSAGEM DE HEMOGLOBINA FETAL"],["202010503","DOSAGEM DE HEMOGLOBINA GLICOSILADA"],["202020339","DOSAGEM DE HEMOSSIDERINA"],["202010511","DOSAGEM DE HIDROXIPROLINA"],["202060225","DOSAGEM DE HORMONIO DE CRESCIMENTO (HGH)"],["202060233","DOSAGEM DE HORMONIO FOLICULO-ESTIMULANTE (FSH)"],["202060241","DOSAGEM DE HORMONIO LUTEINIZANTE (LH)"],["202060250","DOSAGEM DE HORMONIO TIREOESTIMULANTE (TSH)"],["202030156","DOSAGEM DE IMUNOGLOBULINA A (IGA)"],["202030164","DOSAGEM DE IMUNOGLOBULINA E (IGE)"],["202030172","DOSAGEM DE IMUNOGLOBULINA G (IGG)"],["202030180","DOSAGEM DE IMUNOGLOBULINA M (IGM)"],["202030199","DOSAGEM DE INIBIDOR DE C1-ESTERASE"],["202060268","DOSAGEM DE INSULINA"],["202010520","DOSAGEM DE ISOMERASE-FOSFOHEXOSE"],["202010538","DOSAGEM DE LACTATO"],["202010546","DOSAGEM DE LEUCINO-AMINOPEPTIDASE"],["202010554","DOSAGEM DE LIPASE"],["202070255","DOSAGEM DE LITIO"],["202010562","DOSAGEM DE MAGNESIO"],["202070263","DOSAGEM DE MERCURIO"],["202070280","DOSAGEM DE METABOLITOS DA COCAINA"],["202070271","DOSAGEM DE META-HEMOGLOBINA"],["202070298","DOSAGEM DE METOTREXATO"],["202050092","DOSAGEM DE MICROALBUMINA NA URINA"],["202010570","DOSAGEM DE MUCO-PROTEINAS"],["202050106","DOSAGEM DE OXALATO"],["202060276","DOSAGEM DE PARATORMONIO"],["202060284","DOSAGEM DE PEPTIDEO C"],["202010589","DOSAGEM DE PIRUVATO"],["202020347","DOSAGEM DE PLASMINOGENIO"],["202010597","DOSAGEM DE PORFIRINAS"],["202010600","DOSAGEM DE POTASSIO"],["202060292","DOSAGEM DE PROGESTERONA"],["202060306","DOSAGEM DE PROLACTINA"],["202030202","DOSAGEM DE PROTEINA C REATIVA"],["202050114","DOSAGEM DE PROTEINAS (URINA DE 24 HORAS)"],["202090132","DOSAGEM DE PROTEINAS NO LIQUIDO SINOVIAL E DERRAMES"],["202010619","DOSAGEM DE PROTEINAS TOTAIS"],["202010627","DOSAGEM DE PROTEINAS TOTAIS E FRACOES"],["202070301","DOSAGEM DE QUINIDINA"],["202060314","DOSAGEM DE RENINA"],["202070310","DOSAGEM DE SALICILATOS"],["202010635","DOSAGEM DE SODIO"],["202090140","DOSAGEM DE SODIO E CLORO NO SUOR (C/ COLETA)"],["202060322","DOSAGEM DE SOMATOMEDINA C (IGF1)"],["202060330","DOSAGEM DE SULFATO DE HIDROEPIANDROSTERONA (DHEAS)"],["202070328","DOSAGEM DE SULFATOS"],["202070336","DOSAGEM DE TEOFILINA"],["202060349","DOSAGEM DE TESTOSTERONA"],["202060357","DOSAGEM DE TESTOSTERONA LIVRE"],["202070344","DOSAGEM DE TIOCIANATO"],["202060365","DOSAGEM DE TIREOGLOBULINA"],["202060373","DOSAGEM DE TIROXINA (T4)"],["202060381","DOSAGEM DE TIROXINA LIVRE (T4 LIVRE)"],["202010643","DOSAGEM DE TRANSAMINASE GLUTAMICO-OXALACETICA (TGO)"],["202010651","DOSAGEM DE TRANSAMINASE GLUTAMICO-PIRUVICA (TGP)"],["202010660","DOSAGEM DE TRANSFERRINA"],["202010678","DOSAGEM DE TRIGLICERIDEOS"],["202060390","DOSAGEM DE TRIIODOTIRONINA (T3)"],["202110079","DOSAGEM DE TRIPSINA IMUNORREATIVA"],["202010686","DOSAGEM DE TRIPTOFANO"],["202031209","DOSAGEM DE TROPONINA"],["202110087","DOSAGEM DE TSH E T4 LIVRE (CONTROLE / DIAGNOSTICO TARDIO)"],["202010694","DOSAGEM DE UREIA"],["202010708","DOSAGEM DE VITAMINA B12"],["202070352","DOSAGEM DE ZINCO"],["202031217","DOSAGEM DO ANTÍGENO CA 125"],["202050122","DOSAGEM E/OU FRACIONAMENTO DE ACIDOS ORGANICOS"],["202110117","DOSAGEM QUANTITATIVA DA ATIVIDADE DA BIOTINIDASE EM AMOSTRAS DE SORO"],["202020355","ELETROFORESE DE HEMOGLOBINA"],["202010716","ELETROFORESE DE LIPOPROTEINAS"],["202010724","ELETROFORESE DE PROTEINAS"],["202090159","ELETROFORESE DE PROTEINAS C/ CONCENTRACAO NO LIQUOR"],["202020363","ERITROGRAMA (ERITROCITOS, HEMOGLOBINA, HEMATOCRITO)"],["202090167","ESPECTROFOTOMETRIA NO LIQUIDO AMNIOTICO"],["202090175","ESPLENOGRAMA"],["202040038","EXAME COPROLOGICO FUNCIONAL"],["202090183","EXAME DE CARACTERES FISICOS CONTAGEM GLOBAL E ESPECIFICA DE CELULAS"],["202080145","EXAME MICROBIOLOGICO A FRESCO (DIRETO)"],["202050130","EXAME QUALITATIVO DE CALCULOS URINARIOS"],["202120031","FENOTIPAGEM DE SISTEMA RH - HR"],["202010732","GASOMETRIA (PH PCO2 PO2 BICARBONATO AS2 (EXCETO BASE )"],["202030210","GENOTIPAGEM DE VIRUS DA HEPATITE C"],["202020371","HEMATOCRITO"],["202080153","HEMOCULTURA"],["202020380","HEMOGRAMA COMPLETO"],["202080161","IDENTIFICACAO AUTOMATIZADA DE MICROORGANISMOS"],["202120040","IDENTIFICACAO DE ANTICORPOS SERICOS IRREGULARES C/ PAINEL DE HEMACIAS"],["202040046","IDENTIFICACAO DE FRAGMENTOS DE HELMINTOS"],["202030229","IMUNOELETROFORESE DE PROTEINAS"],["202030237","IMUNOFENOTIPAGEM DE HEMOPATIAS MALIGNAS (POR MARCADOR)"],["202030245","INTADERMORREACAO COM DERIVADO PROTEICO PURIFICADO (PPD)"],["202020398","LEUCOGRAMA"],["202090191","MIELOGRAMA"],["202080170","PEQUISA DE PNEUMOCYSTI CARINI"],["202050149","PESQUISA / DOSAGEM DE AMINOACIDOS (POR CROMATOGRAFIA)"],["202050157","PESQUISA DE ALCAPTONA NA URINA"],["202050165","PESQUISA DE AMINOACIDOS NA URINA"],["202030253","PESQUISA DE ANTICORPO IGG ANTICARDIOLIPINA"],["202030261","PESQUISA DE ANTICORPO IGM ANTICARDIOLIPINA"],["202030377","PESQUISA DE ANTICORPOS ANTIADENOVIRUS"],["202030385","PESQUISA DE ANTICORPOS ANTIAMEBAS"],["202030393","PESQUISA DE ANTICORPOS ANTIASPERGILLUS"],["202030407","PESQUISA DE ANTICORPOS ANTIBRUCELAS"],["202030415","PESQUISA DE ANTICORPOS ANTICISTICERCO"],["202030423","PESQUISA DE ANTICORPOS ANTICLAMIDIA (POR IMUNOFLUORESCENCIA)"],["202030431","PESQUISA DE ANTICORPOS ANTICORTEX SUPRARENAL"],["202030270","PESQUISA DE ANTICORPOS ANTI-DNA"],["202030440","PESQUISA DE ANTICORPOS ANTIEQUINOCOCOS"],["202030458","PESQUISA DE ANTICORPOS ANTIESCLERODERMA (SCL 70)"],["202030466","PESQUISA DE ANTICORPOS ANTIESPERMATOZOIDES"],["202090213","PESQUISA DE ANTICORPOS ANTIESPERMATOZOIDES ( ELISA )"],["202030474","PESQUISA DE ANTICORPOS ANTIESTREPTOLISINA O (ASLO)"],["202030482","PESQUISA DE ANTICORPOS ANTIFIGADO"],["202030504","PESQUISA DE ANTICORPOS ANTIGLOMERULO"],["202030288","PESQUISA DE ANTICORPOS ANTI-HELICOBACTER PYLORI"],["202030296","PESQUISA DE ANTICORPOS ANTI-HIV-1 (WESTERN BLOT)"],["202030300","PESQUISA DE ANTICORPOS ANTI-HIV-1 + HIV-2 (ELISA)"],["202030318","PESQUISA DE ANTICORPOS ANTI-HTLV-1 + HTLV-2"],["202030512","PESQUISA DE ANTICORPOS ANTIILHOTA DE LANGERHANS"],["202030520","PESQUISA DE ANTICORPOS ANTIINSULINA"],["202030539","PESQUISA DE ANTICORPOS ANTILEPTOSPIRAS"],["202030547","PESQUISA DE ANTICORPOS ANTILISTERIA"],["202030555","PESQUISA DE ANTICORPOS ANTIMICROSSOMAS"],["202030563","PESQUISA DE ANTICORPOS ANTIMITOCONDRIA"],["202030571","PESQUISA DE ANTICORPOS ANTIMUSCULO ESTRIADO"],["202030580","PESQUISA DE ANTICORPOS ANTIMUSCULO LISO"],["202030598","PESQUISA DE ANTICORPOS ANTINUCLEO"],["202030601","PESQUISA DE ANTICORPOS ANTIPARIETAIS"],["202030610","PESQUISA DE ANTICORPOS ANTIPLASMODIOS"],["202030326","PESQUISA DE ANTICORPOS ANTI-RIBONUCLEOPROTEINA (RNP)"],["202030334","PESQUISA DE ANTICORPOS ANTI-SCHISTOSOMAS"],["202030342","PESQUISA DE ANTICORPOS ANTI-SM"],["202030350","PESQUISA DE ANTICORPOS ANTI-SS-A (RO)"],["202030369","PESQUISA DE ANTICORPOS ANTI-SS-B (LA)"],["202030628","PESQUISA DE ANTICORPOS ANTITIREOGLOBULINA"],["202030636","PESQUISA DE ANTICORPOS CONTRA ANTIGENO DE SUPERFICIE DO VIRUS DA HEPATITE B (ANTI-HBS)"],["202030644","PESQUISA DE ANTICORPOS CONTRA ANTIGENO E DO VIRUS DA HEPATITE B (ANTI-HBE)"],["202030652","PESQUISA DE ANTICORPOS CONTRA HISTOPLASMA"],["202030660","PESQUISA DE ANTICORPOS CONTRA O SPOROTRIX SCHENKII"],["202030679","PESQUISA DE ANTICORPOS CONTRA O VIRUS DA HEPATITE C (ANTI-HCV)"],["202030687","PESQUISA DE ANTICORPOS CONTRA O VIRUS DA HEPATITE D (ANTI-HDV)"],["202030695","PESQUISA DE ANTICORPOS CONTRA O VIRUS DO SARAMPO"],["202030709","PESQUISA DE ANTICORPOS CONTRA PARACOCCIDIOIDES BRASILIENSIS"],["202030717","PESQUISA DE ANTICORPOS E/OU ANTIGENO DO VIRUS SINCICIAL RESPIRATORIO"],["202030725","PESQUISA DE ANTICORPOS EIE ANTICLAMIDIA"],["202030733","PESQUISA DE ANTICORPOS HETEROFILOS CONTA O VIRUS EPSTEIN-BARR"],["202030741","PESQUISA DE ANTICORPOS IGG ANTICITOMEGALOVIRUS"],["202030750","PESQUISA DE ANTICORPOS IGG ANTILEISHMANIAS"],["202030768","PESQUISA DE ANTICORPOS IGG ANTITOXOPLASMA"],["202030776","PESQUISA DE ANTICORPOS IGG ANTITRYPANOSOMA CRUZI"],["202030784","PESQUISA DE ANTICORPOS IGG CONTRA ANTIGENO CENTRAL DO VIRUS DA HEPATITE B (ANTI-HBC-IGG)"],["202030792","PESQUISA DE ANTICORPOS IGG CONTRA ARBOVIRUS (DENGUE E FEBRE AMARELA)"],["202030806","PESQUISA DE ANTICORPOS IGG CONTRA O VIRUS DA HEPATITE A (HAV-IGG)"],["202030814","PESQUISA DE ANTICORPOS IGG CONTRA O VIRUS DA RUBEOLA"],["202030822","PESQUISA DE ANTICORPOS IGG CONTRA O VIRUS DA VARICELA- HERPES ZOSTER"],["202030830","PESQUISA DE ANTICORPOS IGG CONTRA O VIRUS EPSTEIN- BARR"],["202030849","PESQUISA DE ANTICORPOS IGG CONTRA O VIRUS HERPES SIMPLES"],["202030857","PESQUISA DE ANTICORPOS IGM ANTICITOMEGALOVIRUS"],["202030865","PESQUISA DE ANTICORPOS IGM ANTILEISHMANIAS"],["202030873","PESQUISA DE ANTICORPOS IGM ANTITOXOPLASMA"],["202030881","PESQUISA DE ANTICORPOS IGM ANTITRYPANOSOMA CRUZI"],["202030890","PESQUISA DE ANTICORPOS IGM CONTRA ANTIGENO CENTRAL DO VIRUS DA HEPATITE B (ANTI-HBC-IGM)"],["202030903","PESQUISA DE ANTICORPOS IGM CONTRA ARBOVIRUS (DENGUE E FEBRE AMARELA)"],["202030911","PESQUISA DE ANTICORPOS IGM CONTRA O VIRUS DA HEPATITE A (HAV-IGG)"],["202030920","PESQUISA DE ANTICORPOS IGM CONTRA O VIRUS DA RUBEOLA"],["202030938","PESQUISA DE ANTICORPOS IGM CONTRA O VIRUS DA VARICELA- HERPES ZOSTER"],["202030946","PESQUISA DE ANTICORPOS IGM CONTRA O VIRUS EPSTEIN- BARR"],["202030954","PESQUISA DE ANTICORPOS IGM CONTRA O VIRUS HERPES SIMPLES"],["202120058","PESQUISA DE ANTICORPOS IRREGULARES PELO METODO DA ELUICAO"],["202120066","PESQUISA DE ANTICORPOS SERICOS IRREGULARES 37OC"],["202120074","PESQUISA DE ANTICORPOS SERICOS IRREGULARES A FRIO"],["202030962","PESQUISA DE ANTIGENO CARCINOEMBRIONARIO (CEA)"],["202030970","PESQUISA DE ANTIGENO DE SUPERFICIE DO VIRUS DA HEPATITE B (HBSAG)"],["202030989","PESQUISA DE ANTIGENO E DO VIRUS DA HEPATITE B (HBEAG)"],["202020401","PESQUISA DE ATIVIDADE DO COFATOR DE RISTOCETINA"],["202080188","PESQUISA DE BACILO DIFTERICO"],["202050173","PESQUISA DE BETA-MERCAPTO-LACTATO-DISSULFIDURIA"],["202050181","PESQUISA DE CADEIAS LEVES KAPPA E LAMBDA"],["202090230","PESQUISA DE CARACTERES FISICOS NO LIQUOR"],["202020410","PESQUISA DE CELULAS LE"],["202090248","PESQUISA DE CELULAS ORANGIOFILAS"],["202050190","PESQUISA DE CISTINA NA URINA"],["202030997","PESQUISA DE CLAMIDIA (POR CAPTURA HIBRIDA)"],["202050203","PESQUISA DE COPROPORFIRINA NA URINA"],["202020428","PESQUISA DE CORPUSCULOS DE HEINZ"],["202031004","PESQUISA DE CRIOGLOBULINAS"],["202090256","PESQUISA DE CRISTAIS C/ LUZ POLARIZADA"],["202040054","PESQUISA DE ENTEROBIUS VERMICULARES (OXIURUS OXIURA)"],["202040062","PESQUISA DE EOSINOFILOS"],["202050211","PESQUISA DE ERROS INATOS DO METABOLISMO NA URINA"],["202090264","PESQUISA DE ESPERMATOZOIDES (APOS VASECTOMIA)"],["202080196","PESQUISA DE ESTREPTOCOCOS BETA-HEMOLITICOS DO GRUPO A"],["202031012","PESQUISA DE FATOR REUMATOIDE (WAALER-ROSE)"],["202120082","PESQUISA DE FATOR RH (INCLUI D FRACO)"],["202050220","PESQUISA DE FENIL-CETONA NA URINA"],["202020436","PESQUISA DE FILARIA"],["202050238","PESQUISA DE FRUTOSE NA URINA"],["202050246","PESQUISA DE GALACTOSE NA URINA"],["202050254","PESQUISA DE GONADOTROFINA CORIONICA"],["202040070","PESQUISA DE GORDURA FECAL"],["202080200","PESQUISA DE HAEMOPHILUS DUCREY"],["202080218","PESQUISA DE HELICOBACTER PYLORI"],["202020444","PESQUISA DE HEMOGLOBINA S"],["202031020","PESQUISA DE HIV-1 POR IMUNOFLUORESCENCIA"],["202050262","PESQUISA DE HOMOCISTINA NA URINA"],["202031039","PESQUISA DE IMUNOGLOBULINA E (IGE) ALERGENO-ESPECIFICA"],["202050270","PESQUISA DE LACTOSE NA URINA"],["202040089","PESQUISA DE LARVAS NAS FEZES"],["202080226","PESQUISA DE LEPTOSPIRAS"],["202040097","PESQUISA DE LEUCOCITOS NAS FEZES"],["202040100","PESQUISA DE LEVEDURAS NAS FEZES"],["202060470","PESQUISA DE MACROPROLACTINA"],["202050289","PESQUISA DE MUCOPOLISSACARIDEOS NA URINA"],["202040119","PESQUISA DE OVOS DE SCHISTOSOMAS (EM FRAGMENTO DE MUCOSA)"],["202040127","PESQUISA DE OVOS E CISTOS DE PARASITAS"],["202020452","PESQUISA DE PLASMODIO"],["202050297","PESQUISA DE PORFOBILINOGENIO NA URINA"],["202050300","PESQUISA DE PROTEINAS URINARIAS (POR ELETROFORESE)"],["202090272","PESQUISA DE RAGOCITOS NO LIQUIDO SINOVIAL E DERRAMES"],["202040135","PESQUISA DE ROTAVIRUS NAS FEZES"],["202040143","PESQUISA DE SANGUE OCULTO NAS FEZES"],["202040151","PESQUISA DE SUBSTANCIAS REDUTORAS NAS FEZES"],["202050319","PESQUISA DE TIROSINA NA URINA"],["202080234","PESQUISA DE TREPONEMA PALLIDUM"],["202020460","PESQUISA DE TRIPANOSSOMA"],["202040160","PESQUISA DE TRIPSINA NAS FEZES"],["202040178","PESQUISA DE TROFOZOITAS NAS FEZES"],["202031047","PESQUISA DE TRYPANOSOMA CRUZI (POR IMUNOFLUORESCENCIA)"],["202010740","PROVA DA D-XILOSE"],["202020479","PROVA DE COMPATIBILIDADE PRE-TRANSFUSIONAL (MEIOS SALINOS, ALBUMINOSO E COOMBS)"],["202020487","PROVA DE CONSUMO DE PROTROMBINA"],["202050327","PROVA DE DILUICAO (URINA)"],["202090280","PROVA DE PROGRESSAO ESPERMATICA (CADA)"],["202020495","PROVA DE RETRACAO DO COAGULO"],["202020509","PROVA DO LACO"],["202090299","PROVA DO LATEX P/ HAEMO. INFL., STREPTOCOCCUS PNEUMONIAE, NEISSERIA MENINGITIDIS (SOROTIPOS A, B,"],["202090302","PROVA DO LATEX P/ PESQUISA DO FATOR REUMATOIDE"],["202031055","PROVAS DE PRAUSNITZ-KUSTNER (PK)"],["202031063","PROVAS IMUNO-ALERGICAS BACTERIANAS"],["202031071","QUANTIFICACAO DE RNA DO HIV-1"],["202031080","QUANTIFICACAO DE RNA DO VIRUS DA HEPATITE C"],["202100049","QUANTIFICAÇÃO/AMPLIFICAÇÃO DO HER-2"],["202020517","RASTREIO P/ DEFICIENCIA DE ENZIMAS ERITROCITARIAS"],["202031098","REACAO DE HEMAGLUTINACAO (TPHA) P/ DIAGNOSTICO DA SIFILIS"],["202031101","REACAO DE MONTENEGRO ID"],["202090310","REACAO DE PANDY"],["202090329","REACAO DE RIVALTA NO LIQUIDO SINOVIAL E DERRAMES"],["202020525","TESTE DE AGREGACAO DE PLAQUETAS"],["202090337","TESTE DE CLEMENTS"],["202060403","TESTE DE ESTIMULO DA PROLACTINA / TSH APOS TRH"],["202060411","TESTE DE ESTIMULO DA PROLACTINA APOS CLORPROMAZINA"],["202060420","TESTE DE ESTIMULO DE LH E FSH APOS GONADORRELINA"],["202060438","TESTE DE ESTIMULO DO HGH APOS GLUCAGON"],["202090345","TESTE DE GASTROACIDOGRAMA - SECRECAO BASAL POR 60 EM 4 AMOSTRAS"],["202020533","TESTE DE HAM (HEMOLISE ACIDA)"],["202090353","TESTE DE HOLLANDER NO SUCO GASTRICO"],["202060446","TESTE DE SUPRESSAO DO CORTISOL APOS DEXAMETASONA"],["202060454","TESTE DE SUPRESSAO DO HGH APOS GLICOSE"],["202010759","TESTE DE TOLERANCIA A INSULINA / HIPOGLICEMIANTES ORAIS"],["202031110","TESTE DE VDRL P/ DETECÇÃO DE SIFILIS"],["202020541","TESTE DIRETO DE ANTIGLOBULINA HUMANA (TAD)"],["202031128","TESTE FTA-ABS IGG P/ DIAGNOSTICO DA SIFILIS"],["202031136","TESTE FTA-ABS IGM P/ DIAGNOSTICO DA SIFILIS"],["202120090","TESTE INDIRETO DE ANTIGLOBULINA HUMANA (TIA)"],["202060462","TESTE P/ INVESTIGACAO DO DIABETES INSIPIDUS"],["202031144","TESTES ALERGICOS DE CONTATO"],["202031152","TESTES CUTANEOS DE LEITURA IMEDIATA"],["202120104","TITULACAO DE ANTICORPOS ANTI A E/OU ANTI B"],["202031179","VDRL P/ DETECCAO DE SIFILIS EM GESTANTE"]];
const LAB_CAT_INDEX = (function () {
  const byCode = {}, keys = [];
  LAB_CATALOG.forEach(([code, desc]) => {
    byCode[code.slice(0, 8)] = { code, name: desc };
    const n = labNorm(desc).replace(/\([^)]*\)/g, ' ').replace(/^(dosagem|determinacao|pesquisa|contagem|detec[a-z]+) (de |do |da |dos |das )?/, '').replace(/[^a-z0-9\/ -]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (n.length >= 5) keys.push({ key: n, code, name: desc });
    const ac = /\(([A-Za-z0-9\/ ]{3,10})\)\s*$/.exec(desc);
    if (ac && /^[A-Z0-9]{2,5}$/.test(ac[1]) && ac[1] !== 'URINA') keys.push({ key: labNorm(ac[1]), code, name: desc });
  });
  keys.sort((a, b) => b.key.length - a.key.length);
  return { byCode, keys };
})();
function labResultText(rem) {
  let t = rem.replace(/^[\s:.\-]+/, '');
  const m = /^(\d+(?:[.,]\d+)*)\s*([a-zµ%\/][a-zµ%\/0-9²\.]*)?/i.exec(t);
  if (m) return (m[1] + (m[2] ? ' ' + m[2] : '')).trim();
  const w = /^(nao reagente|reagente|negativo|positivo|ausente|presente|normal|indetectavel|detectavel|nao detectado|detectado)/i.exec(labNorm(t));
  if (w) return t.slice(0, w[0].length);
  const f = /(?:^|\s)(\d+(?:[.,]\d+)*)(?![\d\/])\s*([a-zµ%\/][a-zµ%\/0-9²\.]*)?/i.exec(t.slice(0, 90));
  return f ? (f[1] + (f[2] ? ' ' + f[2] : '')).trim() : '';
}
function parseCatalog(lines) {
  const out = {};
  const nls = lines.map((line) => labNorm(line).replace(/\s+/g, ' '));
  nls.forEach((nl, idx) => {
    let hit = null, rest = '';
    const cm = /(?:^|[^0-9])(0?2[.\s-]?0[1-9][.\s-]?\d{2}[.\s-]?\d{3}[.\s-]?\d?)(?![0-9])/.exec(nl);
    if (cm) {
      let dg = cm[1].replace(/\D/g, '');
      if (dg.length >= 9 && dg[0] === '0') dg = dg.slice(1);
      const e = LAB_CAT_INDEX.byCode[dg.slice(0, 8)];
      if (e) { hit = e; rest = nl.slice(cm.index + cm[0].length); }
    }
    if (!hit) {
      for (const k of LAB_CAT_INDEX.keys) {
        const i = (' ' + nl + ' ').indexOf(' ' + k.key);
        if (i >= 0) {
          const end = i + k.key.length;
          const nx = nl.charAt(end);
          if (nx && /[a-z0-9]/.test(nx)) continue;
          hit = k; rest = nl.slice(end); break;
        }
      }
    }
    if (!hit || out[hit.code]) return;
    let res = '';
    const p0 = rest.indexOf('resultado');
    if (p0 >= 0) res = labResultText(rest.slice(p0 + 9)) || labResultText(nls[idx + 1] || '');
    if (!res) res = labResultText(rest);
    for (let j = idx + 1; j <= idx + 3 && j < nls.length && !res; j++) {
      if (!/^\s*(resultado|valor|material|metodo|unidade|amostra)/.test(nls[j])) break;
      const p = nls[j].indexOf('resultado');
      if (p >= 0) res = labResultText(nls[j].slice(p + 9)) || labResultText(nls[j + 1] || '');
    }
    out[hit.code] = { code: hit.code, name: hit.name, res };
  });
  return Object.values(out);
}
function labCovered(name) {
  const n = labNorm(name);
  if (/hemograma|sedimento da urina|elementos anormais/.test(n)) return true;
  return LAB_RULES.some((r) => r.re.test(n) && !r.not.test(n));
}

/* ====================================================================
   TEXTO CORRIDO: monta Subjetivo e Objetivo a partir das respostas
   ==================================================================== */
function narrative(d, c) {
  const fem = d.genero === 'Feminino';
  const ag = (w) => (fem ? w.replace(/o$/, 'a') : w);
  const has = (v) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);
  const low = (s) => String(s).split(' ').map((w) => (/^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]{2,}/.test(w) ? w : w.toLowerCase())).join(' ');
  const lcFirst = (s) => (/^[A-ZÁÉÍÓÚÂÊÔ]{2,}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const list = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1]);
  const arr = (id) => (Array.isArray(d[id]) ? d[id] : (typeof d[id] === 'string' && d[id] ? [d[id]] : []));
  const yn = (id, y, n) => (d[id] === 'Sim' ? y : d[id] === 'Não' ? n : '');
  const sentence = (prefix, clauses) => {
    const cl = clauses.filter(Boolean);
    return cl.length ? cap(prefix + list(cl)) + '.' : '';
  };
  const endDot = (s) => { s = String(s).trim(); return /[.!?]$/.test(s) ? s : s + '.'; };
  const para = (...sents) => sents.filter(Boolean).join(' ');

  /* ---------------- SUBJETIVO ---------------- */
  const S_ = [];

  // consulta de seguimento: intervalo desde a última consulta
  if (tipoKey(d.tipo_consulta) === 'seg') {
    const sg = [
      has(d.seg_data) ? 'consulta anterior em ' + d.seg_data : '',
      d.seg_retorno === 'No prazo' ? 'retornou no prazo agendado' : d.seg_retorno === 'Atrasado' ? 'retornou com atraso em relação ao agendado' : d.seg_retorno ? 'retornou antes do prazo por intercorrência' : '',
      d.seg_interc === 'Nenhuma' ? 'sem intercorrências desde a última consulta' : d.seg_interc === 'Sim' ? 'refere intercorrência desde a última consulta' + (has(d.seg_interc_desc) ? ': ' + low(d.seg_interc_desc.trim()).replace(/[.]+$/, '') : '') : '',
      d.seg_urg === 'Sim' ? 'houve atendimento de urgência ou internação' + (has(d.seg_urg_desc) ? ' (' + low(d.seg_urg_desc.trim()).replace(/[.]+$/, '') + ')' : '') : d.seg_urg === 'Não' ? 'sem atendimento de urgência ou internação no período' : '',
      d.seg_plano ? (d.seg_plano === 'Totalmente' ? 'segue totalmente o plano combinado' : d.seg_plano === 'Parcialmente' ? 'segue parcialmente o plano combinado' : 'não seguiu o plano combinado') : '',
      d.seg_med === 'Sim' ? 'houve mudança de medicamentos' + (has(d.seg_med_desc) ? ' (' + low(d.seg_med_desc.trim()).replace(/[.]+$/, '') + ')' : '') : d.seg_med === 'Não' ? 'sem mudança de medicamentos' : '',
      d.seg_metas && d.seg_metas !== 'Não havia metas' ? 'metas pactuadas ' + low(d.seg_metas) : '',
      d.seg_exames && d.seg_exames !== 'Não havia solicitação' ? 'exames solicitados: ' + low(d.seg_exames) : '',
      d.seg_enc && d.seg_enc !== 'Não havia' ? 'encaminhamentos ' + low(d.seg_enc) : '',
      d.seg_sint === 'Sim' ? 'refere sintomas novos ou piora' + (has(d.seg_sint_desc) ? ' (' + low(d.seg_sint_desc.trim()).replace(/[.]+$/, '') + ')' : '') : d.seg_sint === 'Não' ? 'sem sintomas novos ou piora' : '',
    ];
    const sgS = sentence('Em consulta de seguimento, ', sg);
    if (sgS) S_.push(sgS);
  }

  // identificação e contexto social (uma frase encadeada)
  {
    const emp = { 'Formal': 'emprego formal', 'Informal': 'emprego informal', 'Autônomo': ag('autônomo'), 'Desempregado': ag('desempregado'), 'Aposentado': ag('aposentado'), 'Benefício': ag('beneficiário') + ' de benefício' };
    const esc = d.escolaridade === 'Analfabetismo' ? ag('analfabeto') : d.escolaridade ? 'escolaridade de ' + low(d.escolaridade) : '';
    const vulSel = arr('vulnerab');
    const vul = vulSel.filter((v) => v !== 'Não').map((v) => (v.startsWith('PBF') ? 'do Programa Bolsa Família (PBF)' : 'do Benefício de Prestação Continuada (BPC)'));
    const rest = [
      c.idade ? c.idade + ' anos' : '',
      d.gestante === 'Sim' ? 'gestante' + (c.ig ? ', com idade gestacional de ' + c.ig.sem + ' semana' + (c.ig.sem === 1 ? '' : 's') + ' e ' + c.ig.dias + ' dia' + (c.ig.dias === 1 ? '' : 's') + ' (DUM ' + d.dum + ')' : '') : d.gestante === 'Não' && fem ? 'não gestante' : '',
    ].filter(Boolean);
    let s1 = '';
    if (d.nome || rest.length) s1 = 'Paciente' + (d.nome ? ', ' + d.nome : '') + (rest.length ? ', ' + rest.join(', ') : '') + '.';
    const mot = { 'Agendada': 'agendada', 'Espontânea': 'espontânea', 'Busca Ativa': 'por busca ativa' };
    let s2 = '';
    const tk = tipoKey(d.tipo_consulta);
    if (d.motivo || d.tipo || tk === 'prim' || tk === 'seg') {
      const fx = { eMulti: 'de Atendimento Compartilhado', APS: 'na APS' }[d.formulario];
      const pf = d.formulario === 'APS' && d.comp_area ? ' com ' + d.comp_area.replace(/^Profissional/, 'profissional') : '';
      const p = [fx && (tk === 'prim' || tk === 'seg') ? (tk === 'prim' ? 'Primeira Consulta ' : 'Consulta Subsequente ') + fx + pf : tk === 'prim' ? 'Primeira Consulta Agendada para Plano terapêutico' : tk === 'seg' ? 'Consulta Subsequente de cuidado continuado' : 'Primeira consulta' + (d.motivo ? ' ' + mot[d.motivo] : '')];
      if (d.tipo) p.push('na modalidade ' + low(d.tipo));
      s2 = p.join(', ') + '.';
    }
    S_.push(para(s1, s2));
  }
  if (isNutAPS(d)) nutSubjTexto(d).forEach((t) => S_.push(t));
  let gsIdx = -1, gsQ = '', gsA = '';
  if (d.gestante === 'Sim') {
    const pd = [d.gest_planej ? (d.gest_planej === 'Sim' ? 'Gestação planejada' : 'Gestação não planejada') : '', d.gest_desej ? (d.gest_desej === 'Sim' ? 'Gestação desejada' : 'Gestação não desejada') : ''].filter(Boolean);
    if (pd.length) S_.push(pd.join(' e ') + '.');
    if (d.gest_oport) S_.push('Primeira consulta ' + (d.gest_oport === 'Sim' ? '' : 'não ') + 'iniciada oportunamente, até a 12ª semana.');
  }
  {
    gsIdx = S_.length; S_.push('');
  }

  /* ---------------- ANTECEDENTES: CIDADÃO ---------------- */
  const C_ = [];
  {
    const emp = { 'Formal': 'emprego formal', 'Informal': 'emprego informal', 'Autônomo': ag('autônomo'), 'Desempregado': ag('desempregado'), 'Aposentado': ag('aposentado'), 'Benefício': ag('beneficiário') + ' de benefício' };
    const esc = d.escolaridade === 'Analfabetismo' ? ag('analfabeto') : d.escolaridade ? 'escolaridade de ' + low(d.escolaridade) : '';
    const vulSel = arr('vulnerab');
    const vul = vulSel.filter((v) => v !== 'Não').map((v) => (v.startsWith('PBF') ? 'do Programa Bolsa Família (PBF)' : 'do Benefício de Prestação Continuada (BPC)'));
    const rest = [
      esc,
      d.etnia ? 'etnia ' + d.etnia.toLowerCase() : '',
      d.estcivil ? 'estado civil ' + (d.estcivil === 'União Estável' ? 'união estável' : ag(d.estcivil.replace('(a)', '').toLowerCase())) : '',
      d.religiao ? (d.religiao === 'Nenhuma' ? 'sem religião' : 'religião ' + d.religiao.toLowerCase()) : '',
      d.emprego ? emp[d.emprego] : '',
      d.ocupacao && d.ocupacao.trim() ? 'ocupação ' + d.ocupacao.trim() : '',
      d.horario ? 'trabalho ' + d.horario.toLowerCase() : '',
      d.reside === 'Sozinho' ? 'reside ' + ag('sozinho') : d.reside === 'Cônjuge' ? 'reside com o cônjuge' : d.reside ? 'reside com ' + (d.reside_n ? 'um total de ' + d.reside_n + (d.reside_n === '1' ? ' pessoa' : ' pessoas') : 'outras pessoas') : '',
      vulSel.includes('Não') ? 'não ' + ag('beneficiário') + ' do PBF ou do BPC' : vul.length ? ag('beneficiário') + ' ' + list(vul) : '',
      yn('suporte', 'pode contar com suporte familiar ou rede de apoio', 'não pode contar com suporte familiar ou rede de apoio'),
    ].filter(Boolean);
    const co = arr('comorb').map((v) => {
      const SG = { 'Hipertensão Arterial': 'has_sinal', 'Diabetes Mellitus': 'dm_sinal', 'HIV / ISTs': 'ist_sinal', 'Doença Renal': 'drc_sinal', 'Anemia': 'anemia_sinal' };
      if (SG[v] && d[SG[v]]) return (v === 'Doença Renal' ? 'doença renal crônica' : low(v)) + ' (' + low(d[SG[v]].replace(/ \([^)]*\)/, '')) + ')';
      if (v === 'Etilismo' && d.etil_anos) return 'etilismo há ' + d.etil_anos + ' anos';
      if (v === 'Tabagismo' && d.tab_anos) return 'tabagismo há ' + d.tab_anos + ' anos';
      return low(v);
    });
    C_.push(rest.length ? cap(list(rest)) + '.' : '');
    C_.push('\u0001');
    C_.push(co.length ? 'Apresenta os seguintes antecedentes e condições de saúde: ' + list(co) + '.' : '');
    { const o = arr('comorb_lista').map((x) => (x || '').trim()).filter(Boolean); C_.push(o.length ? 'Outras condições relatadas: ' + list(o) + '.' : ''); }
    const sd = (id, pos, neg) => (d[id] === 'Sim' ? pos + (has(d[id + '_desc']) ? ': ' + endDot(d[id + '_desc']).replace(/\.$/, '') : '') + '.' : d[id] === 'Não' ? neg + '.' : '');
    const sl = (id, pos, neg) => {
      if (d[id] === 'Não') return neg + '.';
      if (d[id] !== 'Sim') return '';
      const an = arr(id + '_lista_ano');
      const it = arr(id + '_lista').map((x, i) => ((x || '').trim() ? (x.trim() + (an[i] && String(an[i]).trim() ? ' (ano ' + String(an[i]).trim() + ')' : '')) : '')).filter(Boolean);
      return pos + (it.length ? ': ' + list(it) : '') + '.';
    };
    C_.push(sl('cirurgia', 'Refere cirurgia prévia', 'Nega cirurgias prévias'));
    C_.push(sl('internacao', 'Refere internação hospitalar prévia', 'Nega internações hospitalares prévias'));
    C_.push(sl('alergia_med', 'Refere alergia a medicamentos, alimentos ou outras substâncias', 'Nega alergia a medicamentos, alimentos ou outras substâncias'));
    C_.push(sd('sequela', 'Apresenta sequela, limitação física ou condição permanente que interfere nas atividades diárias ou no cuidado em saúde', 'Não apresenta sequela, limitação física ou condição permanente'));
    C_.push('\u0001');
    if (d.genero !== 'Masculino') {
      C_.push((d.ciclo_reg === 'Sim' ? 'Ciclos menstruais regulares' : d.ciclo_reg === 'Não' ? 'Ciclos menstruais irregulares' : has(d.ciclo_dias) ? 'Ciclos menstruais' : '') && ((d.ciclo_reg === 'Sim' ? 'Ciclos menstruais regulares' : d.ciclo_reg === 'Não' ? 'Ciclos menstruais irregulares' : 'Ciclos menstruais') + (has(d.ciclo_dias) ? ', com duração média de ' + d.ciclo_dias + ' dias' : '') + '.'));
      C_.push(d.dor_pre === 'Não' ? 'Não apresentava dores pré-menstruais nos ciclos dos últimos 6 meses antes da gravidez.' : d.dor_pre === 'Sim (03 ou mais vezes)' ? 'Apresentava dores pré-menstruais em 3 ou mais ciclos nos últimos 6 meses antes da gravidez.' : d.dor_pre === 'Às vezes (até 02 vezes)' ? 'Apresentava dores pré-menstruais às vezes (até 2 ciclos) nos últimos 6 meses antes da gravidez.' : '');
      C_.push(d.menarca === 'Sim' ? 'Menarca precoce (< 12 anos)' + (has(d.menarca_idade) ? ', aos ' + d.menarca_idade + ' anos' : '') + '.' : d.menarca === 'Não' ? 'Sem menarca precoce.' : '');
      C_.push(d.contracep === 'Nenhum' ? 'Não utilizava método contraceptivo.' : d.contracep ? 'Último método contraceptivo utilizado: ' + low(d.contracep) + (has(d.contracep_meses) ? ', com maior duração sem interromper de ' + d.contracep_meses + ' meses em média' : '') + '.' : '');
      C_.push(d.infert === 'Sim' ? 'Realizou tratamento de infertilidade com uso de medicamentos.' : d.infert === 'Não' ? 'Sem tratamento de infertilidade.' : '');
      C_.push(d.candid === 'Sim' ? 'Relata histórico de candidíase recorrente.' : d.candid === 'Não' ? 'Nega histórico de candidíase recorrente.' : '');
      C_.push(d.dispar === 'Sim' ? 'Relata histórico de dispareunia (dor na relação sexual).' : d.dispar === 'Não' ? 'Nega histórico de dispareunia (dor na relação sexual).' : '');
      C_.push('\u0001');
      const pl = (v, a, b) => (v === '1' ? '1 ' + a : v + ' ' + b);
      const nn = (id) => has(d[id]);
      if (d.gest_prev === '0') C_.push('Nuligesta (sem gestações prévias).');
      else if (nn('gest_prev')) C_.push('Refere ' + pl(d.gest_prev, 'gestação prévia', 'gestações prévias') + ' (excluída a atual).');
      const des = [];
      if (nn('nasc_vivos')) des.push(pl(d.nasc_vivos, 'nascido vivo', 'nascidos vivos'));
      if (nn('filhos_vivos')) des.push(pl(d.filhos_vivos, 'filho vivo', 'filhos vivos'));
      if (nn('abortos')) des.push(pl(d.abortos, 'aborto (até 20 semanas)', 'abortos (até 20 semanas)'));
      if (nn('obitos_fetais')) des.push(pl(d.obitos_fetais, 'óbito fetal', 'óbitos fetais'));
      C_.push(des.length ? 'Desfechos: ' + list(des) + '.' : '');
      const pt = [];
      if (nn('partos_vag')) pt.push(pl(d.partos_vag, 'parto vaginal', 'partos vaginais'));
      if (nn('partos_ces')) pt.push(pl(d.partos_ces, 'parto cesário', 'partos cesários'));
      C_.push(pt.length ? 'Tipo de parto: ' + list(pt) + (arr('ces2').length ? ', com 2 ou mais cesáreas prévias' : '') + '.' : (arr('ces2').length ? 'Possui 2 ou mais cesáreas prévias.' : ''));
      C_.push(d.ectopica === 'Sim' ? 'Histórico de gravidez ectópica.' : d.ectopica === 'Não' ? 'Sem histórico de gravidez ectópica.' : '');
      C_.push(nn('idade_1gest') ? 'Primeira gestação aos ' + d.idade_1gest + ' anos.' : '');
      C_.push(d.intervalo ? 'Intervalo desde a última gestação ' + (d.intervalo === '> 2 anos' ? 'superior a 2 anos' : 'inferior a 2 anos') + '.' : '');
      const rn = (id, txt, neg) => (d[id] === 'Sim' ? 'Teve recém-nascido ' + txt + (nn(id + '_qtd') ? ' (' + d[id + '_qtd'] + ')' : '') + '.' : d[id] === 'Não' ? 'Sem recém-nascido ' + neg + '.' : '');
      C_.push(rn('rn_pre', 'pré-termo (< 37 semanas)', 'pré-termo'));
      C_.push(rn('rn_pos', 'pós-termo (> 42 semanas)', 'pós-termo'));
      C_.push(rn('rn_4000', 'macrossômico (> 4000 g)', 'macrossômico'));
      C_.push(rn('rn_2500', 'com baixo peso (< 2500 g)', 'com baixo peso'));
      const yn = (id, pos, neg) => (d[id] === 'Sim' ? pos + '.' : d[id] === 'Não' ? neg + '.' : '');
      C_.push(yn('preeclampsia', 'Histórico de pré-eclâmpsia', 'Sem histórico de pré-eclâmpsia'));
      C_.push(yn('rcf', 'Histórico de restrição de crescimento fetal', 'Sem histórico de restrição de crescimento fetal'));
      C_.push(yn('ganho12', 'Ganho ponderal superior a 12 kg na gestação anterior', 'Ganho ponderal de até 12 kg na gestação anterior'));
      C_.push(yn('compl_puer', 'Complicação no puerpério', 'Sem complicações no puerpério'));
      C_.push(yn('psicose_puer', 'Histórico de psicose puerperal/depressão pós-parto', 'Sem histórico de psicose puerperal/depressão pós-parto'));
      C_.push(yn('amament6', 'Amamentou por menos de 6 meses', 'Amamentou por 6 meses ou mais'));
      C_.push(yn('mastite', 'Histórico de mastite', 'Sem histórico de mastite'));
    }
  }
  {
    {
      const f = (id, y, n) => { const t = yn(id, y, n); C_.push(t ? t + '.' : ''); };
      f('gemelar_hist', 'Histórico de gemelaridade', 'Sem histórico de gemelaridade');
      f('acretismo', 'Histórico de acretismo placentário', 'Sem histórico de acretismo placentário');
      f('iic', 'Histórico de incompetência istmocervical', 'Sem histórico de incompetência istmocervical');
      if (has(d.morte_neo_prec)) C_.push('Mortes neonatais precoces (< 7 dias): ' + d.morte_neo_prec + '.');
      if (has(d.morte_neo_tard)) C_.push('Mortes neonatais tardias (7 a 28 dias): ' + d.morte_neo_tard + '.');
      if (arr('rn_hist').length) C_.push(arr('rn_hist').includes('Nenhuma dessas') ? 'Sem histórico de recém-nascido com icterícia, transfusão, hipoglicemia ou infecção.' : 'Histórico de recém-nascido com ' + list(arr('rn_hist').map(low)) + '.');
    }
  }

  /* ---------------- ANTECEDENTES: FAMILIAR ---------------- */
  const F_ = [];
  {
    const fc = arr('fam_comorb').map(low);
    F_.push(fc.length ? 'Antecedentes familiares de ' + list(fc) + '.' : '');
    F_.push(has(d.fam_outras) ? 'Outros antecedentes familiares: ' + endDot(d.fam_outras) : '');
  }

  // diagnósticos e tratamento
  {
    const has_ = { 'Não': 'sem diagnóstico de hipertensão arterial sistêmica (HAS)', 'Sim, < 5 anos': 'com hipertensão arterial sistêmica (HAS) diagnosticada há menos de 5 anos', 'Sim, > 5 anos': 'com hipertensão arterial sistêmica (HAS) diagnosticada há mais de 5 anos' };
    const dia_ = { 'Não': 'sem diagnóstico de diabetes mellitus (DIA)', 'Sim, < 10 anos': 'com diabetes mellitus (DIA) diagnosticado há menos de 10 anos', 'Sim, > 10 anos': 'com diabetes mellitus (DIA) diagnosticado há mais de 10 anos' };
    const cl = [
      ((arr('dcnt_opts').length || arr('dcnt_lista').some((x) => x && x.trim())) ? 'apresenta diagnóstico de outra doença crônica não transmissível (DCNT), a saber: ' + list(arr('dcnt_opts').map((x) => x.replace(/ \((Problema nos Rins|Tireoide preguiçosa)\)/, '').replace(/ \/ /g, '/')).concat(arr('dcnt_lista').filter((x) => x && x.trim()).map((x) => x.trim())).map((x) => x.toLowerCase())) : ''),
      d.has ? has_[d.has] : '',
      ({ 'Sim, sempre controlada': 'com PA controlada (abaixo de 140/90) nos últimos 6 meses', 'Às vezes fica alta': 'refere PA por vezes elevada nos últimos 6 meses', 'Quase sempre alta': 'refere PA quase sempre elevada nos últimos 6 meses', 'Não sei / Não acompanhei': 'não sabe informar o controle da PA nos últimos 6 meses' })[d.pa_meta] || '',
      ({ 'Sim, meço regularmente (quase todos os dias)': 'mede a PA em casa com aparelho próprio regularmente (quase todos os dias)', 'Sim, mas só quando me sinto mal': 'mede a PA em casa apenas quando se sente mal', 'Não tenho aparelho': 'não possui aparelho para aferir a PA em casa', 'Não sei usar / Não confio no aparelho': 'refere não saber usar ou não confiar no aparelho de PA domiciliar' })[d.pa_domic] || '',
      yn('dac', 'com história familiar de doença arterial coronariana (DAC) precoce', 'sem história familiar de doença arterial coronariana (DAC) precoce'),
      /^Não sei/.test(d.dac || '') ? 'não sabe informar história familiar de DAC precoce' : '',
      d.dia ? dia_[d.dia] : '',
      ({ 'Sim, sempre controlada': 'com glicemia controlada nos últimos 3 meses', 'Às vezes fica alta': 'refere glicemia por vezes elevada nos últimos 3 meses', 'Quase sempre alta': 'refere glicemia quase sempre elevada nos últimos 3 meses', 'Não sei / Não acompanhei': 'não sabe informar o controle da glicemia nos últimos 3 meses' })[d.dm_ctl] || '',
      ({ 'Não tenho aparelho / Não recebo tiras de teste': 'não possui aparelho ou tiras para a glicemia capilar (HGT) em domicílio', 'Sim, meço regularmente (conforme prescrição médica)': 'realiza a glicemia capilar (HGT) em domicílio regularmente, conforme prescrição', 'Sim, mas só quando me sinto mal (ex: tontura, fraqueza)': 'realiza a glicemia capilar (HGT) em domicílio apenas quando se sente mal', 'Não sei usar / Não confio no aparelho': 'refere não saber usar ou não confiar no aparelho de glicemia capilar' })[d.dm_hgt] || '',
      ({ 'Nunca esqueço (tomo certinho)': 'refere não esquecer os medicamentos', 'Esqueço raramente (1 a 2 vezes por semana)': 'refere esquecer raramente os medicamentos (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)': 'refere esquecer frequentemente os medicamentos (3 ou mais vezes por semana)', 'Parei de tomar por conta própria': 'parou de tomar os medicamentos por conta própria' })[d.dm_esq] || '',
      ({ 'Não uso insulina': 'não faz uso de insulina', 'Nunca esqueço (aplico certinho)': 'refere não esquecer a aplicação da insulina', 'Esqueço raramente (1 a 2 vezes por semana)': 'refere esquecer raramente a aplicação da insulina (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)': 'refere esquecer frequentemente a aplicação da insulina (3 ou mais vezes por semana)', 'Parei de aplicar por conta própria': 'parou de aplicar a insulina por conta própria' })[d.dm_esqi] || '',
      ({ 'Não, consigo acesso fácil': 'refere acesso fácil aos medicamentos, tiras e insulina', 'Sim, já deixou de tomar/usar por falta de dinheiro': '', 'Sim, já deixei de tomar/usar por falta de dinheiro': 'já deixou de usar medicamentos, tiras ou insulina por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS': 'já teve dificuldade de acesso, mas consegue obter na farmácia popular/SUS', 'Não uso remédios contínuos': 'não usa remédios contínuos' })[d.dm_fin] || '',
      ({ 'Não, só tomo o que o médico receita': 'refere tomar apenas o que o médico receita para o diabetes', 'Sim, tomo chás ou ervas caseiras (ex: chá de pata-de-vaca, carqueja)': 'usa chás ou ervas caseiras para o diabetes', 'Sim, tomo remédios por conta própria (automedicação)': 'faz automedicação para o diabetes', 'Sim, suspendo o remédio do médico para usar apenas alternativas naturais': 'suspende o remédio prescrito para usar apenas alternativas naturais' })[d.dm_autoc] || '',
      ({ 'Sim, todos os dias (procuro feridas, rachaduras ou mudanças de cor)': 'examina os pés diariamente', 'Às vezes, só quando sinto dor ou desconforto': 'examina os pés apenas às vezes, quando sente dor ou desconforto', 'Raramente ou nunca examino': 'raramente ou nunca examina os pés', 'Não consigo enxergar ou alcançar meus pés': 'não consegue enxergar ou alcançar os próprios pés' })[d.dm_pe] || '',
    ];
    const s1 = sentence('', cl);
    let s2 = '';
    if (/^Não uso insulina/.test(d.insulina || '')) s2 = 'Não faz uso de insulina (insulino-independente).';
    else if (/^Não/.test(d.insulina || '')) s2 = 'Refere não usar mais insulina.';
    else if (isSim(d.insulina)) {
      const ex = [
        ({ 'Sim, sem dúvidas': 'refere saber aplicar a insulina corretamente, sem dúvidas', 'Tenho dúvidas': 'refere dúvidas sobre a técnica correta de aplicação', 'Não sei / Gostaria de aprender': 'refere não saber aplicar corretamente e deseja aprender' })[d.orient_ins] || '',
        ({ 'Eu mesmo(a)': 'a aplicação é feita pelo próprio paciente', 'Um familiar/cuidador': 'a aplicação é feita por familiar/cuidador', 'Profissional de saúde': 'a aplicação é feita por profissional de saúde' })[d.quem_apl] || '',
        ({ 'Sim, sempre': 'faz rodízio dos locais de aplicação a cada aplicação', 'Às vezes': 'faz rodízio dos locais de aplicação apenas às vezes', 'Não, sempre no mesmo lugar': 'não faz rodízio, aplicando sempre no mesmo local' })[d.rodizio] || '',
      ].filter(Boolean);
      s2 = (/^Sim, mas/.test(d.insulina) ? 'Faz uso de insulina, porém falta dias' : 'Faz uso de insulina todos os dias conforme prescrito') + (ex.length ? ', ' + list(ex) : '') + '.';
    }
    const pos = [], neg = [], unk = [];
    [['hba1c', 'HbA1c superior a 7%'], ['trig', 'triglicerídeos acima de 150 mg/dL'], ['hdl', 'HDL abaixo de 40 mg/dL'], ['colest_h', 'colesterol total acima de 200 mg/dL']]
      .forEach(([id, t]) => { const st = labSt(d[id]); if (st === 'pos') pos.push(t); else if (st === 'neg') neg.push(t); else if (st === 'unk') unk.push(t); });
    const hp = [];
    if (pos.length) hp.push('há registro de ' + list(pos));
    if (neg.length) hp.push('não há registro de ' + list(neg));
    if (unk.length) hp.push('sem exame no último ano ou sem informação sobre ' + list(unk.map((x) => x.replace(/ (superior|acima|abaixo) .*$/, ''))));
    const s3 = hp.length ? 'No histórico, ' + hp.join('; ') + '.' : '';
    const esq = { 'Nunca esqueço (tomo certinho)': 'não esquece de tomar os medicamentos de uso contínuo', 'Esqueço raramente (1 a 2 vezes por semana)': 'esquece raramente os medicamentos (1 a 2 vezes por semana)', 'Esqueço frequentemente (3 ou mais vezes por semana)': 'esquece frequentemente os medicamentos (3 ou mais vezes por semana)', 'Parei de tomar por conta própria': 'parou de tomar os medicamentos por conta própria' };
    const s4 = sentence('', [
      ({ 'Sim, entendo bem e sei o que fazer': 'verbaliza entender bem a doença crônica e saber o que fazer', 'Entendo mais ou menos, tenho algumas dúvidas': 'refere entender parcialmente a doença crônica, com dúvidas', 'Não entendo muito bem / Gostaria de saber mais': 'refere não entender bem a doença crônica e deseja saber mais', 'Prefiro não falar sobre isso': 'prefere não falar sobre a doença crônica' })[d.compreensao] || '',
      ({ 'Não, consigo acesso fácil': 'refere acesso fácil aos medicamentos', 'Sim, já deixei de tomar por falta de dinheiro': 'já deixou de tomar medicamento por falta de dinheiro', 'Sim, mas consigo pegar na farmácia popular/SUS': 'refere dificuldade de acesso, mas obtém os medicamentos na Farmácia Popular/SUS', 'Não uso remédios contínuos': 'não usa medicamentos contínuos' })[d.dif_fin] || '',
      d.esquece ? esq[d.esquece] : '',
      ({ 'Sim, tomo todos os dias': 'faz uso diário de estatina', 'Tomei, mas parei': 'usou estatina, mas interrompeu', 'Não tomo': 'não faz uso de estatina' })[d.estatina] || '',
      ({ 'Sim, faço regularmente': 'possui glicosímetro e realiza glicemia capilar em domicílio regularmente', 'Tenho aparelho, mas não uso': 'possui glicosímetro, mas não realiza glicemia capilar em domicílio', 'Não tenho aparelho': 'não possui glicosímetro' })[d.glic_dom] || '',
    ]);
    S_.push(para(s1, s2, s3, s4));
  }

  // acompanhamento do tratamento
  {
    const ml = arr('meds_lista').map((x) => (x || '').trim()).filter(Boolean);
    const a1 = ml.length ? 'Medicamentos em uso: ' + ml.join('; ') + '.' : '';
    const a2 = isSim(d.automed) ? (/chás ou ervas/.test(d.automed) ? 'Refere uso de chás ou ervas caseiras' : 'Refere uso de remédios por conta própria (automedicação)') + (arr('automed_lista').some((x) => (x || '').trim()) ? ': ' + list(arr('automed_lista').map((x) => (x || '').trim()).filter(Boolean)) : '') + '.' : d.automed ? 'Refere tomar apenas o que o médico receita, sem automedicação, chás ou ervas.' : '';
    const a3 = yn('receita', 'Trouxe a receita ou as caixas dos medicamentos.', 'Não trouxe a receita nem as caixas dos medicamentos.');
    const hp = d.hipo === 'Não' ? 'Nega hipoglicemia nos últimos 3 meses.' : d.hipo ? 'Refere hipoglicemia ' + (/grave/.test(d.hipo) ? 'grave (precisou de ajuda)' : 'leve (tratou sozinho)') + ' nos últimos 3 meses' + (has(d.hipo_freq) ? ', com ' + d.hipo_freq + ' episódio(s) por mês' : '') + (d.hipo_perc ? ', ' + low(d.hipo_perc) : '') + '.' : '';
    const ds = d.descomp === 'Não, nenhuma vez' ? 'Sem ida ao pronto-socorro ou internação por complicações do diabetes no último ano.' : isSim(d.descomp) ? 'Foi ao pronto-socorro ou internado por complicações do diabetes no último ano (' + (/mais de uma/.test(d.descomp) ? 'mais de uma vez' : 'uma vez') + ').' : '';
    const fu = d.fundo === 'Nunca fez' ? 'Nunca realizou fundo de olho.' : d.fundo ? 'Realizou fundo de olho ' + low(d.fundo) + (has(d.fundo_ano) ? ' (ano ' + d.fundo_ano + ')' : '') + (d.fundo_res ? ', ' + low(d.fundo_res) : '') + '.' : '';
    const ph = c.phq !== null && c.phq !== undefined ? 'Triagem PHQ-2 com ' + c.phq + ' ponto' + (c.phq === 1 ? '' : 's') + (c.phq >= 3 ? ' (positiva)' : ' (negativa)') + '.' : '';
    const hx = [
      ({ 'Não': 'Nega episódio de crise hipertensiva nos últimos 3 meses.', 'Sim, leve': 'Refere episódios leves de crise hipertensiva nos últimos 3 meses, resolvidos em casa.', 'Sim, grave': 'Refere episódio grave de crise hipertensiva nos últimos 3 meses, com ida ao pronto-socorro ou internação.' })[d.hc_crise] || '',
      ({ 'Não, nenhuma vez': 'Sem ida ao pronto-socorro ou internação por complicações da hipertensão no último ano.', 'Sim, uma vez': 'Foi ao pronto-socorro ou internado uma vez no último ano por complicações da hipertensão.', 'Sim, mais de uma vez': 'Foi ao pronto-socorro ou internado mais de uma vez no último ano por complicações da hipertensão.' })[d.hc_ps] || '',
      ({ 'Nunca fez': 'Nunca realizou exames de avaliação renal.', 'Há menos de 12 meses': 'Realizou exames de avaliação renal há menos de 12 meses.', 'Há mais de 12 meses': 'Realizou exames de avaliação renal há mais de 12 meses (encaminhar para avaliação de função renal).' })[d.hc_rim] || '',
      ({ 'Nunca fez': 'Nunca realizou exames de avaliação cardíaca.', 'Há menos de 12 meses': 'Realizou exames de avaliação cardíaca há menos de 12 meses.', 'Há mais de 12 meses': 'Realizou exames de avaliação cardíaca há mais de 12 meses (encaminhar para avaliação cardiológica).' })[d.hc_cor] || '',
    ];
    S_.push(para(a2), para(...hx), para(hp, ds), para(fu, ph));
  }

  // comorbidades e queixas
  {
    const qPart = SECTIONS.map((s) => s.items).flat().map((it) => it.parts).flat().find((p) => p.id === 'queixas');
    const marcadas = [];
    qPart.opts.forEach((o) => {
      if (!arr('queixas').includes(o.v) || /Nenhuma queixa/.test(o.v)) return;
      let t;
      if (o.label === 'Dispneia a Esforço') t = 'dispneia a esforço' + (d.dispneia ? ' de grau ' + d.dispneia.toLowerCase() : '');
      else if (o.label === 'Formigamento e/ou Dormência') {
        const f = arr('formig');
        t = 'formigamento e/ou dormência' + (f.length === 2 ? ' nas mãos e nos pés' : f[0] === 'Mãos' ? ' nas mãos' : f[0] === 'Pés' ? ' nos pés' : '');
      } else t = low(o.label);
      marcadas.push(t);
    });
    const todas = marcadas.concat(arr('queixas_lista').map((x) => (x || '').trim().replace(/[.;,]+$/, '')).filter(Boolean).map(low));
    const s2 = todas.length ? 'Queixas referidas: ' + list(todas) + '.' : arr('queixas').some((v) => /Nenhuma queixa/.test(v)) ? 'Nega queixas no momento.' : '';
    const s2c = has(d.queixas_relatos) ? 'Ocorrências e relatos: ' + endDot(d.queixas_relatos.trim()) : '';
    if (tri1(d)) gsQ = para(s2, s2c); else S_.push(para(s2, s2c));
  }

  // aspecto emocional, cognitivo e sentidos
  {
    const emo = arr('emocional').map(low);
    const ori = arr('orientacao');
    const adj = ori.filter((v) => v !== 'Prejudicada').map((v) => ag(low(v)));
    const dep = { 'Independente': 'é independente', 'Parcialmente Dependente': 'é parcialmente dependente', 'Dependente': 'é dependente' };
    const cl = [
      emo.length ? 'apresenta estado emocional ' + list(emo) : '',
      adj.length ? 'está ' + list(adj) : '',
      ori.includes('Prejudicada') ? 'com orientação prejudicada' : '',
      d.deficit === 'Negado' ? 'nega dificuldade de memória ou para entender as orientações' : d.deficit === 'Relatado' ? 'relata esquecimentos recentes' : d.deficit === 'Relatado por familiares' ? 'tem esquecimentos relatados por familiares' : '',
      d.memoria ? 'com memória ' + d.memoria.toLowerCase() : '',
      d.dependencia ? dep[d.dependencia] : '',
      d.higiene ? 'com higiene ' + d.higiene.toLowerCase() : '',
      d.comunicacao === 'Sim' ? 'com comunicação verbal satisfatória' : d.comunicacao === 'Alguma dificuldade' ? 'com alguma dificuldade de comunicação verbal' : d.comunicacao === 'Prejudicada' ? 'com comunicação verbal muito prejudicada' : '',
    ];
    const s1 = sentence('', cl);
    const sen = [
      arr('visual').length ? 'acuidade visual ' + list(arr('visual').map((v) => (v === 'Outros problemas' ? 'com outros problemas' : low(v)))) : '',
      arr('audicao').length ? 'audição ' + list(arr('audicao').map(low)) : '',
      d.paladar ? 'paladar ' + ({ 'Preservado': 'preservado', 'Diminuído (hipogeusia)': 'diminuído (hipogeusia)', 'Ausente (ageusia)': 'ausente (ageusia)', 'Alterado (disgeusia)': 'alterado (disgeusia: percebe sabores diferentes do habitual)' }[d.paladar] || d.paladar.toLowerCase()) : '',
      d.halitose === 'Presente' ? 'com alteração no odor do hálito (halitose)' : d.halitose === 'Ocasional' ? 'com alteração ocasional no odor do hálito' : d.halitose === 'Ausente' ? 'sem alteração no odor do hálito' : '',
    ];
    const s2 = sentence('Quanto aos sentidos, apresenta ', sen);
    const s3 = d.dor === 'Sem Dor' ? 'Nega dor no momento.' : d.dor ? 'Refere dor no momento' + (_has(d.dor_escala) ? ', de intensidade ' + d.dor_escala + ' em uma escala de 0 a 10' : '') + '.' : '';
    S_.push(para(s1, s2, s3));
  }

  // sono
  {
    const sonoMap = { 'Dificuldades': 'dificuldade para dormir', 'Sonolento': 'sonolência', 'Acorda várias vezes à noite': 'despertares noturnos frequentes', 'Dorme durante o dia': 'sono durante o dia' };
    const sonoCl = () => {
      const a = arr('sono');
      if (!a.length) return '';
      const rest = a.filter((v) => v !== 'Adequado').map((v) => sonoMap[v] || low(v));
      if (!rest.length) return 'apresenta sono adequado';
      return (a.includes('Adequado') ? 'apresenta sono adequado, porém ' : '') + 'refere ' + list(rest);
    };
    const alt = { 'Ambientais': 'de causa ambiental', 'Individuais': 'de causa individual', 'Misto (individuais e ambientais)': 'de causa mista (ambiental e individual)', 'Não': '' };
    const cl = [
      sonoCl(),
      d.sono_alt === 'Não' ? 'sem alterações no padrão do sono' : d.sono_alt ? 'com alterações no padrão do sono ' + alt[d.sono_alt] : '',
      d.sono_horas ? 'dorme, em média, ' + d.sono_horas + ' horas' : '',
      d.sedativos === 'Não' ? 'não faz uso de medicamentos sedativos' : /conta própria/.test(d.sedativos || '') ? 'faz uso de medicamentos sedativos por conta própria ou por indicação de conhecidos' : isSim(d.sedativos) ? 'faz uso de medicamentos sedativos com receita médica' : '',
    ];
    S_.push(sentence('Quanto ao sono, ', cl));
  }

  // atividade física e alimentação
  {
    const ex = [
      isSim(d.exercicio) ? (/vez em quando/.test(d.exercicio) ? 'pratica exercício físico de vez em quando' : 'pratica exercício físico regularmente') + (d.exerc_freq ? ' ' + d.exerc_freq + (d.exerc_freq === '1' ? ' vez' : ' vezes') + ' por semana' : '') : d.exercicio === 'Não' ? 'não pratica exercício físico' : '',
      d.hidrica ? 'ingere cerca de ' + d.hidrica + ' L de água por dia' : '',
      d.limitacao === 'Não' ? 'não apresenta limitação física' : /grave/.test(d.limitacao || '') ? 'apresenta limitações físicas graves e precisa de ajuda' : isSim(d.limitacao) ? 'apresenta limitações físicas, mas consegue fazer o básico' : '',
      d.forca ? 'com força muscular em ' + d.forca.toLowerCase() : '',
      yn('dor_mov', 'com dor ao movimento', 'sem dor ao movimento'),
    ];
    const s1 = sentence('Quanto à atividade física, ', ex);
    const loc = { 'Em casa': 'em casa', 'No trabalho': 'no trabalho', 'Restaurante/lanchonetes': 'em restaurantes/lanchonetes' };
    const mac = [['mac_prot', 'proteínas'], ['mac_carb', 'carboidratos'], ['mac_veg', 'legumes/verduras']].filter(([id]) => d[id]).map(([id, t]) => t + ' ' + d[id] + '%');
    const sup = isSim(d.suplementos)
      ? (/indicação/.test(d.suplementos) ? 'faz uso de suplementos com indicação médica/nutricional' : 'faz uso de suplementos por conta própria') + (arr('suplem_lista').filter((x) => x && x.trim()).length ? ' (' + list(arr('suplem_lista').filter((x) => x && x.trim()).map((x) => x.trim())) + ')' : '')
      : d.suplementos === 'Não' ? 'não faz uso de suplementos' : '';
    const al = [
      arr('refeicoes').length ? 'realiza as seguintes refeições diárias: ' + list(arr('refeicoes').map(low)) : '',
      arr('refeic_local').length ? 'faz as principais refeições ' + list(arr('refeic_local').map((v) => loc[v])) : '',
      d.consumo ? 'tem maior consumo de ' + d.consumo.toLowerCase() : '',
      d.carbo ? (d.carbo === 'Não sei diferenciar' ? 'não sabe diferenciar carboidratos integrais de simples' : 'ingere com mais frequência carboidratos ' + (d.carbo === 'Simples' ? 'simples' : 'integrais')) : '',
      mac.length ? 'com proporção de macronutrientes de ' + list(mac) : '',
      sup,
    ];
    const s2 = sentence('Quanto à alimentação, ', al);
    if (tri1(d)) gsA = para(s1, s2); else S_.push(para(s1, s2));
  }
  if (gsIdx >= 0) { const gt = gsTexto(d, { ali: gsA, queixas: gsQ }); const sg = (a, r) => (d[a] || d[r] ? (d[a] === 'Não sabe' || !d[a] ? '' : d[a]) + (d[r] && d[r] !== 'Não sabe' ? ' Rh ' + (d[r] === '+' ? 'positivo' : 'negativo') : '') || 'não sabe informar' : ''), tm = sg('abo_mae', 'rh_mae'), tp = sg('abo_pai', 'rh_pai');
    const tg = [tm ? 'Tipo sanguíneo da gestante: ' + tm.trim() + '.' : '', d.isoimun === 'Não sabe' ? 'Não sabe informar sobre isoimunização Rh.' : d.isoimun === 'Sim' ? 'Refere isoimunização Rh.' : d.isoimun === 'Não' ? 'Nega isoimunização Rh.' : '', tp ? 'Tipo sanguíneo do pai: ' + tp.trim() + '.' : ''].filter(Boolean).join(' ');
    const gt2 = [gt, tg].filter(Boolean).join(' '); S_[gsIdx] = gt2 ? '**Gestação atual:** ' + gt2 : ''; }

  /* ---------------- OBJETIVO ---------------- */
  const O_ = [];
  const T1 = tri1(d), EX_ = [];
  const OEX = T1 ? EX_ : O_;
  {
    const n = c.notes.imcTxt ? lcFirst(c.notes.imcTxt.replace(' (OMS)', '')) : '';
    const pa = d.pa_s && d.pa_d ? 'pressão arterial de ' + d.pa_s + ' x ' + d.pa_d + ' mmHg' : '';
    const m1 = [
      d.peso ? 'peso de ' + d.peso + ' kg' : '',
      d.altura ? 'altura de ' + d.altura + ' cm' : '',
      d.imc ? 'IMC de ' + d.imc + ' kg/m²' + (n && d.gestante !== 'Sim' ? ' (' + n + ')' : '') : '',
      d.glicemia ? 'glicemia de ' + d.glicemia + ' mg/dL' + (d.glic_tipo ? ' ' + (d.glic_tipo === 'Jejum' ? 'em jejum' : 'pós-prandial') : '') : '',
      d.fc ? 'frequência cardíaca de ' + d.fc + ' bpm' : '',
      has(d.spo2) ? 'saturação de oxigênio (SpO₂) de ' + d.spo2 + '%' : '',
      pa,
    ];
    const s1 = sentence('Ao exame, apresenta ', m1);
    const m2 = [
      d.ca ? 'circunferência abdominal de ' + d.ca + ' cm' + (d.ca_risco ? ' (' + d.ca_risco.replace(/^[^:]+: /, '').replace(/ \(.*\)/, '').toLowerCase() + ')' : '') : '',
      d.cb ? 'circunferência do braço de ' + d.cb + ' cm' + (/Alerta/.test(d.cb_risco || '') ? ' (em alerta)' : '') : '',
      d.cp ? 'circunferência da panturrilha de ' + d.cp + ' cm' + (/Alerta importante/.test(d.cp_idoso || '') ? ' (alerta importante para idoso)' : /Alerta/.test(d.cp_risco || '') ? ' (em alerta)' : '') : '',
      d.rca ? 'relação cintura/altura de ' + d.rca + (d.rca_cls === '< 0,5' ? ' (< 0,5)' : ' (≥ 0,5, com risco metabólico)') : '',
    ];
    const s2 = sentence('Apresenta ', m2);
    const s3 = '';
    let s4 = '';
    if (c.alertKnown > 0 && d.gestante !== 'Sim') {
      const al = c.alerts.filter((a) => a.state === 'alert').map((a) => lcFirst(a.label));
      s4 = al.length
        ? 'Foram identificados ' + al.length + (al.length === 1 ? ' alerta' : ' alertas') + ' de risco metabólico: ' + list(al) + '.'
        : 'Não foram identificados alertas de risco metabólico entre os parâmetros avaliados.';
    }
    O_.push(para(s1, s2, s3, s4));
    const B = (s) => '**' + s + '**';
    const tc = (s) => s.toLowerCase().replace(/(^|[\s(\/-])([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|Em|E|Com|Para|No|Na|A|O|Ao|Por)(?= )/g, (m) => m.toLowerCase());
    const labT = LABS.filter((l) => has(d[l.id]) || (l.abs && has(d[l.id + '_abs']))).map((l) => {
      const p = has(d[l.id]) ? d[l.id] + (l.unit === '%' ? '%' : ' ' + l.unit) : '';
      const a = l.abs && has(d[l.id + '_abs']) ? d[l.id + '_abs'] + ' /mm³' : '';
      return B(l.name + ':') + ' ' + (p && a ? p + ' (' + a + ')' : p || a);
    });
    if (labT.length) OEX.push('Exames laboratoriais' + (d.lab_data ? ' (coleta em ' + d.lab_data + ')' : '') + ': ' + labT.join('; ') + '.');
    const uriT = URINA.filter((u) => has(d[u.id])).map((u) => (u.id === 'u_bact' ? d[u.id] : B(u.label + ':') + ' ' + d[u.id]));
    if (uriT.length) OEX.push(B('Urina Tipo I:') + ' ' + uriT.join('; ') + '.');
    const ext = Array.isArray(d.lab_extra) ? d.lab_extra : [];
    if (ext.length) OEX.push('Outros exames identificados: ' + ext.map((x) => B(tc(x.name) + ':') + (x.res ? ' ' + x.res : '')).join('; ') + '.');

    const pele = arr('pele');
    const peleCl = pele.length ? 'pele ' + list([].concat(pele.includes('Íntegra') ? ['íntegra'] : [], pele.filter((v) => v !== 'Íntegra').length ? ['com ' + list(pele.filter((v) => v !== 'Íntegra').map(low))] : [])) : '';
    const conj = { 'Normocorada': 'normocoradas', 'Hipocorada': 'hipocoradas', 'Ictérica': 'ictéricas' };
    const fis = [
      d.olhos ? 'olhos ' + d.olhos.toLowerCase() : '',
      d.conjuntivas ? 'conjuntivas ' + conj[d.conjuntivas] : '',
      peleCl,
      yn('perfusao', 'perfusão tissular satisfatória', 'perfusão tissular insatisfatória'),
      arr('coloracao').length ? 'coloração da pele ' + list(arr('coloracao').map(low)) : '',
      yn('turgor', 'turgor e elasticidade preservados', 'turgor e elasticidade diminuídos'),
    ];
    const mmii = d.edema === 'Não' ? 'sem edema em MMII' : d.edema === 'Sim' ? 'edema em MMII' + (d.edema_cruz ? ' (+' + d.edema_cruz + '/+4)' : '') : '';
    if (T1) {
      // da cabeça aos pés: pele, cabeça
      const pl = [fis[4], fis[2], fis[5], fis[3], fis[0], fis[1]].filter(Boolean);
      const medidasOb = [
        c.ig ? 'IG: ' + igCurta(c.ig) : '',
        has(d.peso_pre) ? 'peso pré-gestacional de ' + String(d.peso_pre).replace('.', ',') + ' kg' + (d.imc_pre ? ' (IMC pré-gestacional ' + String(d.imc_pre).replace('.', ',') + ' kg/m²)' : '') : '',
        has(d.ganho_pond) ? 'ganho ponderal de ' + String(d.ganho_pond).replace('.', ',') + ' kg' + (d.ganho_cls ? ' (' + low(d.ganho_cls) + ' para até 13 semanas)' : '') : '',
        has(d.bcf) ? 'batimentos cardiofetais de ' + d.bcf + ' bpm' : '',
        has(d.au) ? 'altura uterina de ' + String(d.au).replace('.', ',') + ' cm' : '',
        arr('intrapelvico').length ? 'BCF e altura uterina intrapélvicos' : '',
        has(d.fr) ? 'frequência respiratória de ' + d.fr + ' rpm' : '',
      ].filter(Boolean);
      O_.push('Avaliação obstétrica do 1º trimestre: ' + medidasOb.join('; ') + '.');
      O_.push(sentence('Ao exame físico, apresenta ', pl));
      const cab = [arr('pele_gest').length ? 'achados cutâneos: ' + list(arr('pele_gest').map(low)) : '', arr('mucosa_oc').length ? 'mucosa ocular ' + list(arr('mucosa_oc').map(low)) : '',
        yn('palp_cerv', 'alteração à palpação de pescoço, região cervical e axilar', 'pescoço, região cervical e axilar sem alterações à palpação'),
        yn('mamilo_inv', 'apresenta mamilo invertido', 'sem mamilo invertido'), yn('cir_mama', 'alteração de mamas por cirurgia', 'sem cirurgia mamária'),
        d.edema_sup === 'Não' ? 'sem edema em MMSS ou face' : d.edema_sup === 'Sim' ? 'edema em MMSS ou face' + (d.edema_sup_cruz ? ' (+' + d.edema_sup_cruz + '/+4)' : '') : ''].filter(Boolean);
      if (cab.length) O_.push(cap(cab.join('; ')) + '.');
    } else O_.push(sentence('Ao exame físico, apresenta ', fis.concat(mmii)));

    {
      const br = (x) => String(x).replace('.', ',');
      const ex = (v, nome) => (v === 'Solicitado' || v === 'Solicitada' ? nome + ' ' + low(v) : v === 'Avaliado' || v === 'Avaliada' ? nome + ' ' + low(v) : v === 'Não' ? nome + ' sem solicitação ou avaliação' : '');
      const exs = [
        ex(d.bateria1, '1ª bateria de exames'),
        d.tr1 ? 'teste rápido do 1º trimestre ' + low(d.tr1) : '',
        ex(d.usg1, 'USG do 1º trimestre'),
        ex(d.usg_morf, 'USG morfológica do 1º trimestre'),
      ].filter(Boolean);
      if (exs.length) EX_.push('Exames do 1º trimestre: ' + exs.join('; ') + '.');
    }

    {
      const cvC = [];
      const ip = arr('cv_ip');
      if (ip.includes('Sem alterações')) cvC.push('inspeção e palpação sem alterações');
      else {
        if (ip.includes('Abaulamento')) cvC.push('abaulamento' + (d.cv_abaul ? ' ' + low(d.cv_abaul) : ' precordial'));
        if (ip.includes('Ictus cordis alterado')) cvC.push('ictus cordis' + (d.cv_ictus ? ' ' + low(d.cv_ictus) : ' alterado'));
        if (ip.includes('Frêmito cardiovascular')) cvC.push('frêmito cardiovascular' + (d.cv_fremito ? ' ' + low(d.cv_fremito) : ''));
      }
      const recOn = !!(d.cv_tempos || d.cv_ra);
      if (recOn) cvC.push('ACV: ' + cvRec(d));
      if (d.cv_ritmo && !d.cv_tempos) cvC.push(d.cv_ritmo.startsWith('Regular') ? 'ritmo cardíaco regular' : 'ritmo cardíaco irregular' + (d.cv_rci ? ' (' + low(d.cv_rci) + ')' : ''));
      const bu = arr('cv_bulhas');
      if (bu.includes('Normofonéticas (BNF)') && !recOn) cvC.push('bulhas normofonéticas');
      if (bu.includes('Hipofonéticas') && !recOn) cvC.push('bulhas hipofonéticas' + (d.cv_hipo ? ' (' + low(d.cv_hipo) + ')' : ''));
      if (bu.includes('Hiperfonéticas') && !recOn) cvC.push('bulhas hiperfonéticas' + (d.cv_hiper ? ' (' + low(d.cv_hiper) + ')' : ''));
      if (d.cv_sopro === 'Ausentes') cvC.push('ausência de sopros');
      else if (d.cv_sopro === 'Presentes') {
        const fo = arr('cv_sopro_foco').map(low);
        cvC.push('sopro' + (d.cv_sopro_fase ? ' ' + low(d.cv_sopro_fase) : '') + (fo.length ? ' em foco ' + list(fo) : '') + (d.cv_sopro_int ? ' de intensidade ' + d.cv_sopro_int + '/6' : ''));
      }
      if ((d.cv_outros || '').trim()) cvC.push(low(d.cv_outros.trim()).replace(/[.]+$/, ''));
      const cvS = sentence('No aparelho cardiovascular, ', cvC);
      if (cvS) O_.push(cvS);
      const arC = [];
      if (d.ar_mv || d.ar_loc || d.ar_ra) arC.push('AR: ' + arRec(d));
      if ((d.ar_outros || '').trim()) arC.push(low(d.ar_outros.trim()).replace(/[.]+$/, ''));
      const arS = sentence('No aparelho respiratório, ', arC);
      if (arS) O_.push(arS);

      const ab = [];
      if (d.abd_forma) ab.push('abdome ' + low(d.abd_forma));
      if (d.abd_abaul === 'Ausentes') ab.push('sem abaulamentos'); else if (d.abd_abaul === 'Presentes') ab.push('abaulamento' + (d.abd_abaul_loc ? ' (' + low(d.abd_abaul_loc) + ')' : ''));
      if (d.abd_cicatriz === 'Ausentes') ab.push('sem cicatrizes'); else if (d.abd_cicatriz === 'Presentes') ab.push('cicatriz' + (d.abd_cicatriz_desc ? ' (' + low(d.abd_cicatriz_desc) + ')' : ''));
      if (d.abd_rha) ab.push('ruídos hidroaéreos ' + low(d.abd_rha));
      if ((d.abd_aus_outros || '').trim()) ab.push('à ausculta, ' + low(d.abd_aus_outros.trim()).replace(/[.]+$/, ''));
      if (d.abd_perc) ab.push('percussão ' + (d.abd_perc === 'Outro' ? (d.abd_perc_outro ? low(d.abd_perc_outro) : 'alterada') : low(d.abd_perc)));
      if (d.abd_traube) ab.push('espaço de Traube ' + low(d.abd_traube));
      if (d.abd_palp === 'Indolor') ab.push('palpação indolor'); else if (d.abd_palp === 'Dolorosa') ab.push('palpação dolorosa' + (d.abd_dor_loc ? ' (' + low(d.abd_dor_loc) + ')' : ''));
      if (d.abd_massas === 'Ausentes') ab.push('sem massas palpáveis'); else if (d.abd_massas === 'Presentes') ab.push('massa palpável' + (d.abd_massas_desc ? ' (' + low(d.abd_massas_desc) + ')' : ''));
      if (d.abd_visc === 'Ausentes') ab.push('sem visceromegalias'); else if (d.abd_visc === 'Presentes') ab.push('visceromegalia' + (d.abd_visc_desc ? ' (' + low(d.abd_visc_desc) + ')' : ''));
      if (d.abd_hepat) ab.push('hepatimetria de ' + d.abd_hepat + ' cm');
      const abS = sentence('Ao exame do abdome, ', ab);
      if (abS) O_.push(abS);
    }

    if (T1) {
      const bx = [arr('abd_gest').length ? 'abdome gestacional: ' + list(arr('abd_gest').map(low)) : '',
        d.intestino === 'Regular' ? 'eliminação intestinal regular' : d.intestino === 'Irregular' ? 'eliminação intestinal irregular' + (has(d.intestino_dias) ? ' (' + d.intestino_dias + ' dia(s) sem evacuar)' : '') : '',
        d.urina_elim ? 'eliminação urinária ' + low(d.urina_elim) : '',
        d.linf_ing ? 'linfonodos inguinais ' + low(d.linf_ing) : '',
        arr('queixa_vag').length ? (arr('queixa_vag').includes('Sem queixas') ? 'sem queixas vaginais' : 'queixas vaginais: ' + list(arr('queixa_vag').map(lcFirst))) : '',
        yn('varizes', 'presença de varizes', 'ausência de varizes'), mmii].filter(Boolean);
      if (bx.length) O_.push(cap(bx.join('; ')) + '.');
    }

    // pé diabético
    const vasc = arr('vasc');
    const foot = (side, label) => {
      const p = vasc.includes('Pé ' + side + ': pulso pedioso palpável');
      const t = vasc.includes('Pé ' + side + ': pulso tibial posterior palpável');
      if (p && t) return 'pé ' + label + ' com pulsos pedioso e tibial posterior palpáveis';
      if (!p && !t) return 'pé ' + label + ' sem pulsos pedioso e tibial posterior palpáveis';
      return 'pé ' + label + ' com pulso ' + (p ? 'pedioso palpável e tibial posterior não palpável' : 'tibial posterior palpável e pedioso não palpável');
    };
    const mono = d.monofil === 'Sensível em todas as áreas' ? 'no rastreamento de neuropatia com monofilamento de 10 g, mostra-se sensível em todas as áreas'
      : d.monofil ? 'no rastreamento de neuropatia com monofilamento de 10 g, apresenta uma ou mais áreas insensíveis' : '';
    const pd = [
      arr('pes').length ? 'apresenta ' + list(arr('pes').map(low)) + ' na pele e nos pés' : '',
      yn('meias', 'usa meias compressivas', 'não usa meias compressivas'),
      arr('deform').length ? 'apresenta deformidades (' + list(arr('deform').map(low)) + ')' : '',
      mono,
    ];
    const pdS = sentence('Na avaliação do pé diabético, ', pd);
    const vS = vasc.length ? 'Na avaliação vascular, ' + foot('direito', 'direito') + '; ' + foot('esquerdo', 'esquerdo') + '.' : '';
    O_.push(para(pdS, vS));
    const pe2 = [d.pe_ult === 'Nunca' ? 'nunca teve os pés examinados por profissional' : d.pe_ult ? 'último exame dos pés ' + low(d.pe_ult) : '', d.pe_calc ? 'usa calçado ' + low(d.pe_calc) : '', d.pe_ulc === 'Sim' ? 'com história de úlcera ou amputação' : d.pe_ulc === 'Não' ? 'sem história de úlcera ou amputação' : ''];
    O_.push(para(sentence('Quanto ao cuidado com os pés, ', pe2), c.pe_risco ? 'Risco do pé diabético: categoria ' + c.pe_risco[0] + ' (' + low(c.pe_risco.slice(4)) + ').' : ''));
    const cv = c.cv;
    if (cv && cv.status === 'auto') O_.push('Risco cardiovascular (OPAS/HEARTS): classificado como ' + cv.cls.label.toLowerCase() + ', por ' + list(cv.why) + '.');
    else if (cv && cv.status === 'done') O_.push('Risco cardiovascular em 10 anos pela tabela OMS/OPAS (América Latina Tropical): categoria ' + cv.cls.label.toLowerCase() + ' (' + cv.cls.range + ').');
  }

  O_.push(...EX_);
  if (isNutAPS(d)) O_.push(...nutObjTexto(d, c));
  {
    const rt = (c.rot || []).filter((x) => x.st).map((x) => x.name.split(' (')[0].toLowerCase() + (x.st === 'nunca' ? ' nunca realizado' : x.st === 'ok' ? ' em dia (há ' + x.months + ' mes' + (x.months === 1 ? '' : 'es') + ')' : ' vencido (há ' + x.months + ' meses)'));
    if (rt.length) O_.push('Exames de rotina: ' + list(rt) + '.');
  }
  const join = (a) => a.filter(Boolean).join('\n\n');
  return { cidadao: (() => { const g = [[]]; C_.forEach((x) => { if (x === '\u0001') g.push([]); else if (x) g[g.length - 1].push(x); }); const T3 = ['Geral', 'Histórico de Condições de Saúde', 'Ginecológicos', 'Obstétricos']; return g.map((a, i) => (a.length ? '**' + T3[i] + '**\n' + a.join(' ') : '')).filter(Boolean).join('\n\n'); })(), familiar: '', subjetivo: join(S_), objetivo: O_.filter(Boolean).join(' ') };
}

/* ====================================================================
   GERADOR DE PDF (A4, fontes padrão Helvetica, codificação WinAnsi)
   ==================================================================== */
const PDFGEN = (function () {
  const W_REG = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const W_BOLD = [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
  const SPECIAL = { 'ª': 370, 'º': 365, '²': 333, '°': 400, '–': 556, '—': 1000, '•': 350, '…': 1000, 'µ': 556 };
  const WIN = { '–': 0x96, '—': 0x97, '•': 0x95, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94 };
  /* SOAPP v1: tabela ampliada; antes "SpO₂" e "MV ↓" saíam como "SpO?" e "MV ?" no PDF. */
  const REPL = { '≥': '>=', '≤': '<=', '→': '>', '↔': '<->', '×': 'x', '↓': 'diminuído', '↑': 'aumentado', '✓': 'v', '●': '•', '⟦': '', '⟧': '' };

  function clean(s) {
    s = String(s == null ? '' : s);
    let o = '';
    for (const ch of s) {
      if (REPL[ch] !== undefined) { o += REPL[ch]; continue; }
      const c = ch.charCodeAt(0);
      if (c >= 32 && c < 127) o += ch;
      else if (c >= 160 && c <= 255) o += ch;
      else if (WIN[ch]) o += ch;
      else if (c === 9 || c === 10) o += ' ';
      else if (c > 255) {
        // decomposição de compatibilidade: ₂ -> 2, ﬁ -> fi etc.; o resto é descartado
        const k = ch.normalize('NFKD').replace(/[̀-ͯ]/g, '');
        o += [...k].every((x) => { const y = x.charCodeAt(0); return (y >= 32 && y < 127) || (y >= 160 && y <= 255); }) ? k : '';
      }
    }
    return o;
  }
  function cw(ch, bold) {
    const tbl = bold ? W_BOLD : W_REG;
    const c = ch.charCodeAt(0);
    if (c >= 32 && c <= 126) return tbl[c - 32];
    if (SPECIAL[ch]) return SPECIAL[ch];
    const b = ch.normalize('NFD').charCodeAt(0);
    if (b >= 32 && b <= 126) return tbl[b - 32];
    return 556;
  }
  function tw(s, size, bold) {
    let w = 0;
    for (const ch of s) w += cw(ch, bold);
    return (w * size) / 1000;
  }
  function pdfStr(s) {
    let o = '(';
    for (const ch of s) {
      let c = WIN[ch] || ch.charCodeAt(0);
      if (ch === '(' || ch === ')' || ch === '\\') o += '\\' + ch;
      else if (c < 32 || c > 126) o += '\\' + c.toString(8).padStart(3, '0');
      else o += ch;
    }
    return o + ')';
  }
  const f3 = (n) => (Math.round(n * 100) / 100).toString();
  const col = (c) => c.map((v) => f3(v / 255)).join(' ');

  const PW = 595.28, PH = 841.89;

  class Doc {
    constructor() { this.pages = []; this.cur = null; this.addPage(); }
    addPage() { this.cur = []; this.pages.push(this.cur); return this.cur; }
    y(top) { return f3(PH - top); }
    text(x, base, s, size, bold, color) {
      s = clean(s);
      this.cur.push('BT ' + col(color || [20, 40, 42]) + ' rg /' + (bold ? 'F2' : 'F1') + ' ' + f3(size) + ' Tf ' + f3(x) + ' ' + this.y(base) + ' Td ' + pdfStr(s) + ' Tj ET');
    }
    rect(x, top, w, h, fill, stroke, lw) {
      let op = f3(x) + ' ' + this.y(top + h) + ' ' + f3(w) + ' ' + f3(h) + ' re ';
      let pre = '';
      if (fill) pre += col(fill) + ' rg ';
      if (stroke) pre += col(stroke) + ' RG ' + f3(lw || 0.5) + ' w ';
      op += fill && stroke ? 'B' : fill ? 'f' : 'S';
      this.cur.push(pre + op);
    }
    line(x1, y1, x2, y2, color, lw) {
      this.cur.push(col(color) + ' RG ' + f3(lw || 0.5) + ' w ' + f3(x1) + ' ' + this.y(y1) + ' m ' + f3(x2) + ' ' + this.y(y2) + ' l S');
    }
    check(x, top, size, checked, accent) {
      if (checked) {
        this.rect(x, top, size, size, accent, accent, 0.6);
        this.cur.push('1 1 1 RG 1.1 w 1 J 1 j ' + f3(x + size * 0.2) + ' ' + this.y(top + size * 0.52) + ' m ' + f3(x + size * 0.43) + ' ' + this.y(top + size * 0.76) + ' l ' + f3(x + size * 0.82) + ' ' + this.y(top + size * 0.24) + ' l S');
      } else {
        this.rect(x, top, size, size, [255, 255, 255], [120, 138, 140], 0.7);
      }
    }
    build(title) {
      const objs = [];
      const add = (s) => { objs.push(s); return objs.length; };
      add('<< /Type /Catalog /Pages 2 0 R >>'); // 1
      add(''); // 2 placeholder
      add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); // 3
      add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'); // 4
      const kids = [];
      for (const ops of this.pages) {
        const body = ops.join('\n');
        const cid = add('<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream');
        const pid = add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f3(PW) + ' ' + f3(PH) + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>');
        kids.push(pid + ' 0 R');
      }
      objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
      const info = add('<< /Title ' + pdfStr(clean(title)) + ' /Producer (AVALIAÇÃO SOAP + PRATICIDADE) >>');
      let out = '%PDF-1.4\n';
      const offs = [];
      objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
      const xref = out.length;
      out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n';
      offs.forEach((o) => { out += String(o).padStart(10, '0') + ' 00000 n \n'; });
      out += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xref + '\n%%EOF';
      const bytes = new Uint8Array(out.length);
      for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
      return bytes;
    }
  }

  /* ---------- tema ---------- */
  const BRAND = [10, 106, 112], BRAND_DARK = [8, 74, 79], SOFT = [223, 240, 240], INK = [16, 40, 42], MUTED = [96, 118, 120],
    LINE = [214, 224, 224], WARN = [180, 65, 12], WARN_SOFT = [253, 234, 221], OK = [23, 117, 74], OK_SOFT = [220, 242, 229], NA = [120, 138, 140];
  const ML = 34, MR = 34, CW = PW - ML - MR, TOP = 34, BOTTOM = PH - 44;

  /* ---------- tokens de uma linha ---------- */
  function partTokens(part, data, calcR) {
    const out = [];
    const walk = (p) => {
      if (p.metaTbl) {
        const val = Array.isArray(data[p.id]) ? data[p.id] : [];
        const rowsM = META.map((m) => ({ m, mk: metaMark(m, data, calcR) })).filter((x) => val.includes(x.m.label) || x.mk.length);
        if (!rowsM.length) out.push({ k: 'note', text: 'Nenhuma meta de autocuidado assinalada' });
        rowsM.forEach((x) => out.push({ k: 'opt', text: x.m.label + (x.mk.length ? ' [marcação: ' + x.mk.join(' / ') + ']' : ''), checked: val.includes(x.m.label) }));
        return;
      }
      if (p.compactPdf && p.groups) {
        const val = Array.isArray(data[p.id]) ? data[p.id] : [];
        const sel = p.groups.filter((g) => g.norm.some((o) => val.includes(o.v)));
        if (!sel.length) out.push({ k: 'note', text: 'Nenhuma queixa assinalada' });
        sel.forEach((g) => {
          out.push({ k: 'grp', text: g.title.toUpperCase() + ':' });
          g.norm.filter((o) => val.includes(o.v)).forEach((o) => {
            out.push({ k: 'opt', text: o.label, checked: true });
            if (o.sub) walkSub(o.sub, true);
          });
        });
        return;
      }
      if (p.t === 'single' || p.t === 'multi') {
        const val = data[p.id];
        p.opts.filter((o) => typeof o === 'string' || ((!o.forms || o.forms.includes(data.formulario || 'eSF')) && (!o.gen || !data.genero || o.gen === data.genero))).forEach((o) => {
          const v = typeof o === 'string' ? o : o.v;
          const checked = p.t === 'multi' ? Array.isArray(val) && val.includes(v) : val === v;
          out.push({ k: 'opt', text: typeof o === 'string' ? o : (o.label || o.v), checked });
          if (typeof o !== 'string' && o.sub) {
            const subVisible = checked;
            walkSub(o.sub, subVisible);
          }
        });
      } else if (p.t === 'num' || p.t === 'date' || p.t === 'text') {
        if (p.long) out.push({ k: 'para', label: p.label, value: data[p.id] || '' });
        else out.push({ k: 'field', label: p.label, unit: p.unit, value: data[p.id] || '', minw: p.t === 'date' ? 52 : p.w === 'xl' ? 230 : p.w === 'md' ? 90 : p.w === 'sm' ? 56 : p.w === 'xs' ? 30 : 46 });
      } else if (p.t === 'list') {
        if (!listOn(p.id, data)) return;
        const yrs = Array.isArray(data[p.id + '_ano']) ? data[p.id + '_ano'] : [];
        const arr = (Array.isArray(data[p.id]) ? data[p.id] : []).map((x, i) => ((x || '').trim() ? x.trim() + (p.year && yrs[i] && String(yrs[i]).trim() ? ' - Ano ' + String(yrs[i]).trim() : '') : '')).filter(Boolean);
        const n = Math.max(arr.length, 2);
        out.push({ k: 'sep', text: p.label.split(' (')[0] + ':' });
        for (let i = 0; i < n; i++) out.push({ k: 'para', label: null, value: (i + 1) + '. ' + (arr[i] || '') });
      } else if (p.t === 'note') {
        const txt = (calcR.notes && calcR.notes[p.key]) || '';
        if (txt) out.push({ k: 'note', text: txt });
      } else if (p.t === 'sep') out.push({ k: 'sep', text: p.text });
    };
    const walkSub = (p, visible) => {
      // sub-campos entram na mesma linha; se o pai não está marcado, aparecem vazios
      const saved = data;
      walk(p);
    };
    walk(part);
    return out;
  }

  /* ---------- fluxo de tokens em linhas ---------- */
  function flow(doc, tokens, width, size) {
    const BOX = 6.6, G = 9, lines = [];
    let line = { items: [], x: 0, h: 11 };
    const push = () => { lines.push(line); line = { items: [], x: 0, h: 11 }; };
    for (const t of tokens) {
      if (t.k === 'para') {
        if (line.items.length) push();
        const label = t.label ? t.label + ': ' : '';
        const text = label + t.value;
        const words = text.split(/\s+/).filter(Boolean);
        let cur = '';
        const plines = [];
        for (const w of words) {
          const trial = cur ? cur + ' ' + w : w;
          if (tw(clean(trial), size, false) > width && cur) { plines.push(cur); cur = w; } else cur = trial;
        }
        if (cur || !plines.length) plines.push(cur);
        plines.forEach((pl, i) => {
          lines.push({ items: [{ t, x: 0, w: width, text: pl, first: i === 0, labelLen: label.length }], x: width, h: 11, para: true });
        });
        continue;
      }
      if (t.k === 'grp') {
        if (line.items.length) push();
        const gw = tw(clean(t.text), size - 0.6, true) + 5;
        line.items.push({ t, x: 0, w: gw });
        line.x = gw;
        continue;
      }
      let w;
      if (t.k === 'opt') w = BOX + 3 + tw(clean(t.text), size, t.checked) + G;
      else if (t.k === 'field') {
        const lw = t.label ? tw(clean(t.label), size, false) + 3 : 0;
        const vw = Math.max(t.minw, tw(clean(t.value), size, true) + 8);
        t.vw = vw; t.lw = lw;
        w = lw + vw + (t.unit ? 3 + tw(clean(t.unit), size, false) : 0) + G;
      } else if (t.k === 'note') w = tw(clean(t.text), size - 0.8, false) + G;
      else w = tw(clean(t.text), size, true) + 6;
      if (line.x + w > width + 4 && line.items.length) push();
      line.items.push({ t, x: line.x, w });
      line.x += w;
    }
    if (line.items.length || !lines.length) push();
    return lines;
  }

  function drawFlow(doc, lines, x0, top, size) {
    const BOX = 6.6;
    let y = top;
    for (const ln of lines) {
      const base = y + 8;
      for (const it of ln.items) {
        const t = it.t, x = x0 + it.x;
        if (t.k === 'opt') {
          doc.check(x, base - 6.6, BOX, t.checked, BRAND);
          doc.text(x + BOX + 3, base - 0.6, t.text, size, t.checked, t.checked ? INK : MUTED);
        } else if (t.k === 'field') {
          let cx = x;
          if (t.label) { doc.text(cx, base - 0.6, t.label, size, false, MUTED); cx += t.lw; }
          doc.line(cx, base + 1.4, cx + t.vw, base + 1.4, [120, 138, 140], 0.6);
          if (t.value) doc.text(cx + 3, base - 0.8, t.value, size, true, INK);
          cx += t.vw;
          if (t.unit) doc.text(cx + 3, base - 0.6, t.unit, size, false, MUTED);
        } else if (t.k === 'grp') {
          doc.text(x, base - 0.6, t.text, size - 0.6, true, BRAND_DARK);
        } else if (t.k === 'note') {
          doc.text(x, base - 0.6, t.text, size - 0.8, false, BRAND_DARK);
        } else if (t.k === 'sep') {
          doc.text(x, base - 0.6, t.text, size, true, MUTED);
        } else if (t.k === 'para') {
          const full = it.text;
          if (it.first && t.label) {
            const lab = clean(t.label + ': ');
            doc.text(x, base - 0.6, lab, size, false, MUTED);
            doc.text(x + tw(lab, size, false), base - 0.6, full.slice(lab.length), size, true, INK);
          } else doc.text(x, base - 0.6, full, size, true, INK);
          doc.line(x, base + 1.8, x + it.w, base + 1.8, LINE, 0.5);
        }
      }
      y += ln.h;
    }
    return y - top;
  }

  function wrapText(s, width, size, bold) {
    const words = clean(s).split(/\s+/).filter(Boolean);
    const out = []; let cur = '';
    for (const w of words) {
      const trial = cur ? cur + ' ' + w : w;
      if (tw(trial, size, bold) > width && cur) { out.push(cur); cur = w; } else cur = trial;
    }
    if (cur) out.push(cur);
    return out.length ? out : [''];
  }

  /* ---------- logotipo SOAPP SUS (vetorial) ---------- */
  function drawLogo(doc, x, top, s) {
    const T = 22 * s, G = 4 * s;
    [['S', 0, 0], ['O', 1, 0], ['A', 0, 1], ['P', 1, 1]].forEach(([ch, i, j]) => {
      const tx = x + i * (T + G), ty = top + j * (T + G);
      doc.rect(tx, ty, T, T, [255, 255, 255]);
      const lw = tw(ch, 13 * s, true);
      doc.text(tx + (T - lw) / 2, ty + T * 0.72, ch, 13 * s, true, BRAND);
    });
    // linha de pulso sobre a base do emblema
    doc.cur.push('0.97 0.62 0.20 RG ' + f3(1.6 * s) + ' w 1 j 1 J ' + [[0, 0.5], [0.22, 0.5], [0.32, 0.32], [0.44, 0.74], [0.56, 0.12], [0.68, 0.88], [0.78, 0.5], [1, 0.5]].map((p, k) => f3(x + p[0] * (2 * T + G)) + ' ' + doc.y(top + p[1] * (2 * T + G)) + (k ? ' l' : ' m')).join(' ') + ' S');
  }

  /* ---------- documento ---------- */
  function build(data, calcR, SECTIONS) {
    const doc = new Doc();
    const LW = 168, GAP = 8, RW = CW - LW - GAP;
    let y = 0;
    const evalDate = data.data_aval || '';

    function pageHeader() {
      // cabeçalho corrido nas páginas 2+
      doc.rect(0, 0, PW, 22, BRAND);
      doc.text(ML, 14.5, 'AVALIAÇÃO SOAP + PRATICIDADE', 8.5, true, [255, 255, 255]);
      const right = (data.nome_completo || data.nome || 'Paciente sem nome') + '';
      const rw = tw(clean(right), 8, false);
      doc.text(PW - MR - rw, 14.5, right, 8, false, [255, 255, 255]);
      return 36;
    }
    function newPage() { doc.addPage(); y = pageHeader(); }
    function need(h) { if (y + h > BOTTOM) newPage(); }

    /* --- capa (página 1) --- */
    doc.rect(0, 0, PW, 84, BRAND);
    // linha de pulso decorativa
    const px = 330;
    const pulse = [[0, 0], [14, 0], [20, -5], [26, 7], [32, -22], [38, 16], [44, 0], [60, 0], [66, -4], [72, 0], [110, 0], [124, 0], [130, -5], [136, 7], [142, -22], [148, 16], [154, 0], [190, 0]];
    doc.cur.push('0.31 0.55 0.57 RG 1 w 1 j 1 J ' + pulse.map((p, i) => f3(px + p[0]) + ' ' + doc.y(68 + p[1]) + (i ? ' l' : ' m')).join(' ') + ' S');
    drawLogo(doc, ML, 16, 1);
    doc.text(ML + 62, 44, 'SO', 27, true, [255, 255, 255]);
    doc.text(ML + 62 + tw('SO', 27, true), 44, 'APP', 27, true, [143, 224, 184]);
    const wmW = tw('SOAPP', 27, true);
    const susW = tw('SUS', 15, true) + 14;
    doc.rect(ML + 62 + wmW + 8, 22, susW, 26, [255, 255, 255]);
    doc.text(ML + 62 + wmW + 15, 41, 'SUS', 15, true, BRAND_DARK);
    doc.text(ML + 62 + wmW + 8 + susW + 12, 41, '2027', 15, true, [255, 255, 255]);
    doc.text(ML + 62, 64, 'AVALIAÇÃO SOAP + PRATICIDADE', 9.5, true, [255, 255, 255]);
    doc.text(ML + 62, 76, 'O APP de SOAPP: aplicativo, formado com o P de Praticidade.', 7, false, [211, 236, 236]);
    // data da avaliação
    const bx = PW - MR - 120;
    doc.rect(bx, 16, 120, 38, [255, 255, 255]);
    doc.text(bx + 8, 29, 'DATA DA AVALIAÇÃO', 6.8, true, MUTED);
    doc.text(bx + 8, 46, evalDate || '____/____/______', 14, true, BRAND_DARK);
    y = 96;

    // faixa-resumo
    doc.rect(ML, y, CW, 34, SOFT);
    const cells = [
      ['PACIENTE', data.nome_completo || data.nome || '—', 232],
      ['NASCIMENTO', data.dnasc || '—', 66],
      ['IDADE', calcR.idade ? calcR.idade + ' anos' : '—', 56],
      ['IMC', calcR.imc ? calcR.imc + ' kg/m²' : '—', 72],
    ];
    let cx = ML + 10;
    cells.forEach((c) => {
      doc.text(cx, y + 12, c[0], 6.6, true, MUTED);
      let v = clean(c[1]);
      while (tw(v, 10, true) > c[2] - 10 && v.length > 3) v = v.slice(0, -2);
      doc.text(cx, y + 26, v + (v !== clean(c[1]) ? '...' : ''), 10, true, INK);
      cx += c[2];
    });
    // selo de alertas
    const known = calcR.alertKnown, cnt = calcR.alertCount;
    const sel = known === 0 ? { t: 'ALERTAS: N/D', f: NA } : cnt === 0 ? { t: 'SEM ALERTAS', f: OK } : { t: cnt + ' DE 3 ALERTAS', f: WARN };
    const sw = tw(sel.t, 8, true) + 16;
    doc.rect(PW - MR - sw - 8, y + 9, sw, 16, sel.f);
    doc.text(PW - MR - sw, y + 20, sel.t, 8, true, [255, 255, 255]);
    y += 46;

    function layoutItem(it) {
      const toks = [];
      if (it.off && it.off(data)) toks.push({ k: 'note', text: 'Não se aplica' });
      it.parts.forEach((p) => toks.push(...partTokens(p, data, calcR)));
      const lines = flow(doc, toks, RW, 8);
      const lab = wrapText(it.n + '. ' + it.label, LW - 4, 7.8, true);
      const optH = lines.reduce((a, l) => a + l.h, 0);
      const h = Math.max(optH, lab.length * 9.6) + 5;
      return { lines, lab, h };
    }
    let lastGroup = '';
    const antOff = !data.ant_open;
    let sqMap = null;
    let objSeq = 0;
    for (const sec of secoesDoc(data)) {
      if (antOff && sec.group === 'Antecedentes') continue;
      if ((sec.id === 'obst1t' || sec.id === 'gestsub') && !tri1(data)) continue;
      if (sec.group === 'Seguimento' && tipoKey(data.tipo_consulta) !== 'seg') continue;
      if (NUT_SECS.includes(sec.id) && !isNutAPS(data)) continue;
      if (data.formulario === 'APS' && !['Tipo', 'Cadastro', 'Antecedentes', 'Seguimento'].includes(sec.group) && !NUT_SECS.includes(sec.id)) continue;
      if (!condOn(data) && !secLivre(sec.id, data) && (!data.formulario || data.formulario === 'eSF') && (sec.group === 'Subjetivo' || sec.group === 'Objetivo' || sec.group === 'Plano')) continue;
      if (sec.groupTitle) {
        need(60);
        y += 4;
        doc.rect(ML, y, CW, 17, BRAND_DARK);
        doc.text(ML + 8, y + 12, '>  ' + sec.groupTitle, 9.2, true, [255, 255, 255]);
        y += 17;
        if (sec.groupNote) {
          doc.text(ML + 2, y + 11, sec.groupNote, 7.8, false, MUTED);
          y += 15;
        }
        y += 4;
      }
      const items = (sec.onlyFilled ? sec.items.filter((it) => it.parts.some((p) => (p.t === 'num' || p.t === 'text') && data[p.id])) : sec.items).filter((it) => !it.noPdf && !((it.t1 || sec.id === 'medidas' || NUT_SECS.includes(sec.id) || ['saude', 'acomp', 'neuro', 'estilo', 'comorb'].includes(sec.id) || it.parts.some((p) => p.id === 'comp_area')) && it.hideIf && it.hideIf(data)));
      let seq = 0;
      if (['saude', 'acomp', 'neuro', 'estilo', 'comorb'].includes(sec.id) && !tri1(data)) { if (!sqMap) { let q = 0; sqMap = new Map(); for (const s2 of SECTIONS) if (['saude', 'acomp', 'neuro', 'estilo', 'comorb'].includes(s2.id)) for (const it2 of s2.items) if (!it2.noPdf && !(it2.hideIf && it2.hideIf(data)) && /^\d+$/.test(it2.n)) sqMap.set(it2, String(++q)); } }
      const lista = sec.id === 'medidas' && tri1(data) ? ordMedidas(data, items).map((it) => { const id = (it.parts.find((p) => p.id) || {}).id; return Object.assign({}, it, { n: 'M' + (++seq), label: ROT_T1[id] || it.label }); }) : sec.group === 'Objetivo' && sec.id !== 'obst1t' && !tri1(data) ? items.map((it) => /^\d+$/.test(it.n) ? Object.assign({}, it, { n: String(++objSeq) }) : it) : sqMap && ['saude', 'acomp', 'neuro', 'estilo', 'comorb'].includes(sec.id) && !tri1(data) ? items.map((it) => sqMap.has(it) ? Object.assign({}, it, { n: sqMap.get(it) }) : it) : items;
      if (!items.length && !(sec.id === 'exames' && (data.lab_extra || []).length)) continue;
      need(15 + (items.length ? layoutItem(items[0]).h : 20) + 20);
      doc.rect(ML, y, CW, 13, SOFT);
      doc.rect(ML, y, 3, 13, BRAND);
      doc.text(ML + 9, y + 9.4, sec.title.toUpperCase() + (sec.labs && data.lab_data ? '   \u00B7   COLETA EM ' + data.lab_data : ''), 7.8, true, BRAND_DARK);
      y += 15;

      for (const it of lista) {
        const size = 8;
        const { lines, lab, h } = layoutItem(it);
        need(h);
        lab.forEach((l, i) => doc.text(ML + 2, y + 9 + i * 9.6, l, 7.8, true, INK));
        drawFlow(doc, lines, ML + LW + GAP, y + 2.5, size);
        y += h;
        doc.line(ML, y, ML + CW, y, LINE, 0.4);
        y += 1.5;
      }

      if (sec.id === 'exames' && Array.isArray(data.lab_extra) && data.lab_extra.length) {
        doc.text(ML + 2, y + 9, 'Outros exames identificados', 7.8, true, INK); y += 12;
        data.lab_extra.forEach((x) => {
          const ls = wrapText(x.code + '  ' + x.name + (x.res ? ': ' + x.res : ''), CW - 6, 7.8, false);
          need(ls.length * 9.6 + 2);
          ls.forEach((l, i) => doc.text(ML + 4, y + 8 + i * 9.6, l, 7.8, false, INK));
          y += ls.length * 9.6 + 1.5;
        });
      }

      // quadro de classificação de risco cardiovascular
      if (sec.id === 'risco' && calcR.cv) {
        const cv = calcR.cv;
        const COL = { c1: [23, 117, 74], c2: [214, 160, 0], c3: [224, 112, 24], c4: [196, 38, 38], c5: [110, 18, 48] };
        y += 6;
        const lines = [];
        if (cv.detail) lines.push(...wrapText(cv.detail, CW - 24, 8.2, false));
        if (cv.coords.length) lines.push(...wrapText('Tabela a consultar (OMS 2019, América Latina Tropical): ' + cv.coords.join('; ') + '.', CW - 24, 8.2, false));
        const bh = 22 + 20 + lines.length * 11 + 6;
        need(bh + 4);
        doc.rect(ML, y, CW, bh, [255, 255, 255], BRAND, 0.9);
        doc.rect(ML, y, CW, 15, BRAND);
        doc.text(ML + 8, y + 10.6, 'CLASSIFICAÇÃO DE RISCO CARDIOVASCULAR (OPAS/HEARTS)', 7.6, true, [255, 255, 255]);
        const st = cv.cls
          ? { t: cv.cls.label.toUpperCase() + (cv.cls.range ? '  ' + cv.cls.range : ''), f: COL[cv.cls.key], ink: cv.cls.key === 'c2' ? INK : [255, 255, 255] }
          : cv.status === 'ineligible' ? { t: 'FORA DA FAIXA DE 40 A 74 ANOS', f: NA, ink: [255, 255, 255] }
          : cv.status === 'ready' ? { t: 'AGUARDA A FAIXA DA TABELA', f: NA, ink: [255, 255, 255] }
          : { t: 'NÃO CALCULADO', f: NA, ink: [255, 255, 255] };
        const pw = tw(clean(st.t), 8, true) + 16;
        doc.rect(ML + 8, y + 21, pw, 14, st.f);
        doc.text(ML + 16, y + 31, st.t, 8, true, st.ink);
        lines.forEach((ln, i) => doc.text(ML + 12, y + 48 + i * 11, ln, 8.2, false, INK));
        y += bh + 4;
      }

      // quadro de alertas ao final das medidas
      if (sec.id === 'medidas' && data.gestante !== 'Sim') {
        y += 6;
        const rows = calcR.alerts;
        const bh = 22 + rows.length * 17;
        need(bh + 4);
        doc.rect(ML, y, CW, bh, [255, 255, 255], BRAND, 0.9);
        doc.rect(ML, y, CW, 15, BRAND);
        doc.text(ML + 8, y + 10.6, 'ALERTAS DE RISCO METABÓLICO (calculados automaticamente)', 7.6, true, [255, 255, 255]);
        rows.forEach((a, i) => {
          const ry = y + 22 + i * 17;
          const st = a.state === 'alert' ? { t: 'ALERTA', f: WARN } : a.state === 'ok' ? { t: 'SEM ALERTA', f: OK } : { t: 'NÃO CALCULADO', f: NA };
          const bw = 64;
          doc.rect(ML + 8, ry, bw, 12, st.f);
          const tx = tw(st.t, 6.8, true);
          doc.text(ML + 8 + (bw - tx) / 2, ry + 8.6, st.t, 6.8, true, [255, 255, 255]);
          doc.text(ML + 80, ry + 9, a.label, 8.2, true, INK);
          doc.text(ML + 250, ry + 9, a.detail, 8, false, MUTED);
        });
        y += bh + 4;
      }
    }

    // texto corrido
    const nar = narrative(data, calcR);
    const antOff2 = !data.ant_open;
    const tCid = antOff2 ? '' : (data.ed_cid ? data.txt_cid : nar.cidadao || '').replace(/\*\*/g, '');
    const tFam = '';
    const tSub = (data.ed_subj ? data.txt_subj : nar.subjetivo || '').replace(/\*\*/g, '');
    const tObj = (data.ed_obj ? data.txt_obj : nar.objetivo || '').replace(/\*\*/g, '');
    const asr = assess(data, calcR);
    const tAva = (data.ed_aval ? data.txt_aval : asr.avaliacao || '').replace(/\*\*/g, '').replace(/⟦\/?h⟧/g, '');
    const tPla = (data.ed_plan ? data.txt_plan : asr.plano || '').replace(/\*\*/g, '').replace(/⟦\/?h⟧/g, '');
    if ((tCid && tCid.trim()) || (tFam && tFam.trim()) || (tSub && tSub.trim()) || (tObj && tObj.trim()) || tAva.trim() || tPla.trim()) {
      need(80); y += 4;
      doc.rect(ML, y, CW, 17, BRAND_DARK);
      doc.text(ML + 8, y + 12, '>  Texto corrido SOAP (gerado a partir das respostas)', 9.2, true, [255, 255, 255]);
      y += 21;
      [['ANTECEDENTES', tCid], ['SUBJETIVO', tSub], ['OBJETIVO', tObj], ['AVALIAÇÃO', tAva], ['PLANO', tPla]].forEach(([title, text]) => {
        if (!text || !text.trim()) return;
        need(15 + 3 * 11.8);
        doc.rect(ML, y, CW, 13, SOFT); doc.rect(ML, y, 3, 13, BRAND);
        doc.text(ML + 9, y + 9.4, title, 7.8, true, BRAND_DARK);
        y += 18;
        text.split(/\n+/).filter((p) => p.trim()).forEach((p) => {
          wrapText(p, CW - 14, 8.6, false).forEach((ln) => {
            need(12);
            doc.text(ML + 7, y + 8, ln, 8.6, false, INK);
            y += 11.8;
          });
          y += 5;
        });
        y += 3;
      });
    }

    // observação final + assinatura
    need(70);
    y += 14;
    doc.line(ML, y + 28, ML + 230, y + 28, MUTED, 0.6);
    doc.text(ML, y + 38, 'Assinatura e carimbo do profissional', 7.4, false, MUTED);
    doc.line(ML + 270, y + 28, ML + CW, y + 28, MUTED, 0.6);
    doc.text(ML + 270, y + 38, 'Data', 7.4, false, MUTED);

    // rodapés
    const total = doc.pages.length;
    const now = new Date();
    const p2 = (n) => String(n).padStart(2, '0');
    const stamp = fmtDate(now) + ' ' + p2(now.getHours()) + ':' + p2(now.getMinutes());
    doc.pages.forEach((ops, i) => {
      doc.cur = ops;
      doc.line(ML, PH - 34, PW - MR, PH - 34, LINE, 0.5);
      doc.text(ML, PH - 22, 'Documento gerado em ' + stamp, 7, false, MUTED);
      const pg = 'Página ' + (i + 1) + ' de ' + total;
      doc.text(PW - MR - tw(clean(pg), 7, false), PH - 22, pg, 7, false, MUTED);
    });
    return doc.build('AVALIAÇÃO SOAP + PRATICIDADE' + (data.nome ? ' - ' + data.nome : ''));
  }

  return { build, clean, tw };
})();

export {
  OL,
  S,
  M,
  T,
  N,
  D,
  NOTE,
  SEP,
  I,
  G,
  TC_LISTS_GS,
  NUT_SECS,
  _nlc,
  _nl,
  _nv,
  _nsn,
  NUT_SUB,
  NUT_CH,
  NUT_REFEI,
  NUT_PREP,
  NUT_LOCAL,
  NUT_COMPL,
  nutSubjTexto,
  NUT_OBJ_FIS,
  NUT_EXAMES,
  nutCalc,
  nutObjTexto,
  nutModelo,
  GS_FRASE,
  GS_RN,
  GS_FRASE_EXTRA,
  gsNauseaVomito,
  GS_DIAG,
  gsDiag,
  gsTexto,
  gsLer,
  GS_SN,
  GS,
  GS_ALIM,
  GS_QUEIX,
  GS_REUSO,
  gsReuso,
  LISTCTRL,
  listOn,
  LIST,
  OFF,
  cvOver,
  dmNo,
  hasNo,
  isSim,
  paBad,
  domBad,
  orientBad,
  rodBad,
  glicBad,
  labSt,
  statBad,
  compBad,
  esqBad,
  esqShort,
  finBad,
  insOff,
  dmOff,
  dcntOff,
  itemIds,
  LABS,
  labDateId,
  URINA,
  MY,
  ROT,
  CB_OPTS,
  CP_OPTS,
  CP_IDOSO,
  CA_OPTS,
  PE_RISCO,
  PHQ,
  SN,
  NS,
  _A,
  _has,
  _lc,
  _clean,
  _sh,
  SIG,
  PEND,
  sigOn,
  META,
  metaMark,
  BEXCL,
  BOK,
  okTxt,
  refStatus,
  sigActive,
  sigAnswered,
  sigLine,
  SECTIONS,
  DESC_PRIM,
  DESC_SEG,
  TIPO,
  TIPO_OPTS,
  condOn,
  isNutAPS,
  tipoKey,
  SN_MAP,
  SEG_SECTION,
  OBJ_N,
  objN,
  igSemanas,
  tri1,
  T1_SECS,
  ordMedidas,
  igCurta,
  EXAME_CP,
  planoExame,
  secoesDoc,
  ROT_T1,
  secLivre,
  ganhoFaixa,
  ANT_TITLES,
  PERFIS,
  perfisAtivos,
  AUTO_IDS,
  TC_CONN,
  tcText,
  TC_FIRST,
  TC_LISTS,
  toNum,
  fmtNum,
  parseDate,
  fmtDate,
  dateState,
  ageOn,
  parseAnterior,
  parseAnterior0,
  REC_SKIP,
  REC_GROUPS,
  recBuild,
  recParse,
  _recTab,
  recTable,
  reconstructRec,
  recObst,
  _paMemo,
  recPart,
  itemLabelOf,
  PB,
  PBN,
  cmpPrev,
  segCompare,
  cvRec,
  arRec,
  calc,
  CV_CATS,
  cvCalc,
  assess,
  LAB_RULES,
  LAB_CONV,
  labNorm,
  labNumber,
  labPick,
  URINA_RULES,
  URINA_START,
  URINA_STOP,
  urinaVal,
  parseLabs,
  LAB_CATALOG,
  LAB_CAT_INDEX,
  labResultText,
  parseCatalog,
  labCovered,
  narrative,
  PDFGEN,
};
