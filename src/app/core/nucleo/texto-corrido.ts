// @ts-nocheck
/* Texto corrido: Subjetivo, Objetivo e Antecedentes.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { nutObjTexto, nutSubjTexto } from './nutricao';
import { gsTexto } from './gestante-subjetivo';
import { isNutAPS, isSim, labSt, tipoKey, tri1 } from './esquema-regras';
import { LABS, URINA } from './esquema-opcoes';
import { _has } from './sinalizacoes';
import { SECTIONS } from './esquema-secoes';
import { igCurta } from './gestante-1tri';
import { arRec, cvRec } from './seguimento';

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

export { narrative };
