// @ts-nocheck
/* Avaliação e Plano: rascunho montado por regras clínicas.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { compBad, esqBad, esqShort, finBad, glicBad, isSim, labSt, orientBad, paBad, rodBad, statBad, tipoKey, tri1 } from './esquema-regras';
import { BEXCL, META, _A, _clean, okTxt, refStatus, sigActive, sigLine } from './sinalizacoes';
import { toNum } from './util';
import { cmpPrev, parseAnterior, recBuild, segCompare } from './seguimento';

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
    A.push(B('Risco cardiovascular:') + ' classificado como ' + cv.cls.label.toLowerCase() + ' (OMS/OPAS), conforme sinalização do PEC' + (d.dac === 'Sim' ? '; história familiar de doença arterial coronariana' : '') + '.');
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
    if (/^(Entendo mais ou menos|Não entendo)$/.test(d.pa_entende || '')) { t.push('não compreende bem por que a pressão alta é perigosa mesmo sem sintomas'); p.push('explicar os riscos da hipertensão silenciosa (AVC, infarto, doença renal) e a importância do tratamento contínuo'); }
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
    const hv = (v) => v !== undefined && v !== null && v !== '';
    const mt = [];
    const naMeta = (id) => _A(d[id + '_ok']).length > 0; // SOAPP v1.2: "Já na meta desejável"
    if (hv(d.meta_pas) && hv(d.meta_pad)) mt.push('PA < ' + d.meta_pas + ' x ' + d.meta_pad + ' mmHg' + (naMeta('meta_pa') ? ' (já na meta desejável)' : ''));
    else if (naMeta('meta_pa')) mt.push('PA já na meta desejável');
    if (hv(d.meta_hba1c)) mt.push('HbA1c até ' + d.meta_hba1c + '%' + (naMeta('meta_hba1c') ? ' (já na meta desejável)' : ''));
    else if (naMeta('meta_hba1c')) mt.push('HbA1c já na meta desejável');
    if (hv(d.meta_peso)) mt.push('peso de ' + d.meta_peso + ' kg' + (naMeta('meta_peso') ? ' (já na meta desejável)' : ''));
    else if (naMeta('meta_peso')) mt.push('peso já na meta desejável');
    if (hv(d.meta_ativ)) mt.push('atividade física de ' + d.meta_ativ + ' min/semana' + (naMeta('meta_ativ') ? ' (já na meta desejável)' : ''));
    else if (naMeta('meta_ativ')) mt.push('atividade física já na meta desejável');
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

export { assess };
