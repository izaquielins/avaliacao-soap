// @ts-nocheck
/* Cálculos automáticos (IMC, riscos, alertas) e risco cardiovascular.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { nutCalc } from './nutricao';
import { tipoKey, tri1 } from './esquema-regras';
import { CA_OPTS, CB_OPTS, CP_IDOSO, CP_OPTS, PE_RISCO, ROT } from './esquema-opcoes';
import { sigLine } from './sinalizacoes';
import { objN } from './esquema-secoes';
import { ganhoFaixa, igCurta } from './gestante-1tri';
import { ageOn, fmtDate, fmtNum, parseDate, toNum } from './util';
import { arRec, cvRec, segCompare } from './seguimento';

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

export { calc, CV_CATS, cvCalc };
