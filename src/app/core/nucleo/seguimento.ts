// @ts-nocheck
/* Registro de respostas e leitura da consulta anterior (seguimento).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { AUTO_IDS, compBad, domBad, esqBad, finBad, glicBad, isSim, labSt, orientBad, paBad, rodBad, statBad, tri1 } from './esquema-regras';
import { T } from './esquema-construtores';
import { GS, gsLer } from './gestante-subjetivo';
import { BEXCL, SIG, _A, _clean, _has, refStatus, sigActive } from './sinalizacoes';
import { SECTIONS } from './esquema-secoes';
import { secLivre } from './gestante-1tri';
import { toNum } from './util';
import { calc } from './calculos';
import { assess } from './avaliacao-plano';
import { narrative } from './texto-corrido';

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

export { parseAnterior, parseAnterior0, REC_SKIP, REC_GROUPS, recBuild, recParse, _recTab, recTable, reconstructRec, recObst, _paMemo, recPart, itemLabelOf, PB, PBN, cmpPrev, segCompare, cvRec, arRec };
