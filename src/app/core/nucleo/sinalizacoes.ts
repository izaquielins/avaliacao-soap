// @ts-nocheck
/* Catálogo de sinalizações de continuidade e metas pactuadas.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { AUTO_IDS, compBad, domBad, esqBad, esqShort, finBad, glicBad, isSim, labSt, orientBad, paBad, rodBad, statBad } from './esquema-regras';
import { toNum } from './util';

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

export { _A, _has, _lc, _clean, _sh, SIG, PEND, sigOn, META, metaMark, BEXCL, BOK, okTxt, refStatus, sigActive, sigAnswered, sigLine };
