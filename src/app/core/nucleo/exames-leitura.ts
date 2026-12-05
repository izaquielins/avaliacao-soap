/* Leitura de laudos: reconhece resultados em linhas de texto.
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */

/* ====================================================================
   LEITURA DE EXAMES: reconhece resultados em linhas de texto de laudos
   ==================================================================== */
/** Regra de reconhecimento de um exame: nome (re), exclusões (not) e faixa plausível. */
export interface RegraExame {
  id: string; re: RegExp; not: RegExp; min: number; max: number;
  /** valor pode vir em milhares (ex.: 7,5 -> 7500) */
  k?: boolean;
  /** leucograma diferencial: % e valor absoluto */
  diff?: boolean;
}
/** Resultado lido: texto para o campo, número e unidade lida. */
export interface Achado { value: string; num: number; unit: string }
/** TFG por etnia, quando o laudo traz as duas. */
export interface TfgAlternativa { afro?: string; nafro?: string }
/** Tudo o que foi reconhecido num laudo. */
export interface LeituraLaudo { date: string; found: Record<string, Achado>; urine: Record<string, string>; alt: TfgAlternativa }
interface Numero { v: number; raw: string; after: string }

const LAB_RULES: RegraExame[] = [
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
const LAB_CONV: Record<string, Record<string, number>> = { // unidade lida -> fator para a unidade do formulário
  colest: { 'mmol/l': 38.67 }, lab_hdl: { 'mmol/l': 38.67 }, lab_ldl: { 'mmol/l': 38.67 },
  lab_trig: { 'mmol/l': 88.57 }, lab_glic: { 'mmol/l': 18.016 }, creat: { 'umol/l': 1 / 88.4, 'µmol/l': 1 / 88.4 },
};
/** Minúsculas e sem acentos (para comparar nomes). */
function labNorm(s: unknown): string {
  return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
/** Número em formato brasileiro ou internacional (1.234,5 / 1234.5 / 1.234). */
function labNumber(str: string): number {
  let t = str;
  if (t.includes('.') && t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (t.includes(',')) t = t.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const x = parseFloat(t);
  return isFinite(x) ? x : NaN;
}
/** Primeiro número plausível para o exame no resto da linha (ignora faixas de referência, datas e horas). */
function labPick(rem: string, rule: Pick<RegraExame, 'id' | 'min' | 'max'>): { v: number; raw: string; unit: string } | null {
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

const URINA_RULES: [string, RegExp][] = [
  ['u_ph', /\bph\b/], ['u_dens', /densidade/], ['u_hb', /hemoglobina|sangue oculto/], ['u_prot', /proteina/],
  ['u_glic', /glicose/], ['u_cet', /corpos? cetonicos?|cetonas?/], ['u_uro', /urobilinogenio/], ['u_bili', /bilirrubina/],
  ['u_nit', /nitrito/], ['u_est', /esterase( leucocitaria)?/],
];
const URINA_START = /urina (tipo|rotina)|\beas\b|elementos anormais|exame (qualitativo )?de urina|sumario de urina|urina i\b/;
const URINA_STOP = /hemograma|colesterol|triglicer|creatinina|hemoglobina glic|\btsh\b|ferritina|\bureia\b|potassio|\bsodio\b|\btgo\b|\btgp\b|vitamina|acido urico|plaquetas|parasit|fezes|leucograma/;
function urinaVal(origRest: string, normRest: string): string {
  const t = normRest.replace(/^[\s:.\-–…]+/, '');
  const off = normRest.length - t.length;
  const m = /^(negativ[oa]s?|positiv[oa]s?|normal|ausentes?|presentes?|nao reagente|reagente|tracos?|indicios|\+{1,4}|raras?|\d+(?:[.,]\d+)?(?:\s*(?:mg\/dl|mg|g\/l|u\/ml|e\.?u\.?\/dl|eu\/dl|ug\/dl))?|[<>]\s*\d+)/.exec(t);
  if (!m) return '';
  const raw = origRest.length === normRest.length ? origRest.slice(off, off + m[0].length) : m[0];
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}
/** Lê as linhas de um laudo: data da coleta, exames com campo próprio, urina tipo I e TFG por etnia.
    afro: etnia informada (true = preta) para escolher a TFG; null quando não informada. */
function parseLabs(lines: string[], afro: boolean | null): LeituraLaudo {
  const orig = lines.map((s) => String(s).replace(/\s+/g, ' ').trim());
  const norm = orig.map((s) => labNorm(s).replace(/\b(c\.h\.c\.m|h\.c\.m|r\.d\.w|v\.c\.m)\.?/g, (m) => m.replace(/\./g, '')));
  const full = norm.join('\n');
  let date = '';
  const dm = /(coleta|colhid[oa]|data do exame|data de realizacao|realizado em|recebimento)[^0-9]{0,30}(\d{2}\/\d{2}\/\d{4})/.exec(full);
  if (dm) date = dm[2];
  const found: Record<string, Achado> = {};
  const urine: Record<string, string> = {};
  const alt: TfgAlternativa = {};
  // bloco da urina tipo I
  const skip = new Set<number>();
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
      if (bm && !urine['u_bact']) {
        const rest = l.slice(bm.index + bm[0].length);
        if (!/ausen|nao (obs|visual|detect)|negativ|inexist|nao ha|^\s*$/.test(rest)) {
          const q = /raras?|poucas?|escassas?|moderadas?|numerosas?|muitas?|abundantes?|algumas?|\++/.exec(rest);
          urine['u_bact'] = 'Presença de bactérias' + (q ? ' (' + q[0] + ')' : '');
        }
      }
    }
  }
  const otherRe = LAB_RULES.map((r) => r.re);
  const resText = (i: number, from: number): string => {
    for (let j = i; j <= i + 4 && j < norm.length; j++) {
      if (j > i && (otherRe.some((r) => r.test(norm[j])) || skip.has(j))) break;
      const p = norm[j].indexOf('resultado', j === i ? from : 0);
      if (p >= 0) { const t = norm[j].slice(p + 9).replace(/^[\s:.\-]+/, ''); return t || (norm[j + 1] || ''); }
    }
    return '';
  };
  const nums = (t: string): Numero[] => {
    const cut = t.search(/valor|referenc|desejav|otimo|\bnormal\b|\bate\b|inferior|superior|menor|maior|ideal/);
    const s = cut >= 0 ? t.slice(0, cut) : t;
    const out: Numero[] = []; const re = /(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?/g; let m: RegExpExecArray | null;
    while ((m = re.exec(s))) {
      if (/[a-z]/.test(s.charAt(m.index - 1) || ' ')) continue;
      const after = s.slice(m.index + m[0].length, m.index + m[0].length + 10);
      if (/^[\/.]\d/.test(after) && /^\/\d{1,2}\/\d/.test(after)) continue;
      const v = parseFloat(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : ''));
      out.push({ v, raw: m[0], after });
    }
    return out;
  };
  const dec = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',');
  const diffPick = (t: string) => {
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
      const cands: string[] = [];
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
  const tfgRe = (LAB_RULES.find((r) => r.id === 'tfg') as RegraExame).re;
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
    const v = (afro ? (alt.afro || alt.nafro) : (alt.nafro || alt.afro)) as string;
    found['tfg'] = { value: v, num: labNumber(v), unit: 'ml/min' };
  }
  return { date, found, urine, alt };
}

export { LAB_RULES, LAB_CONV, labNorm, labNumber, labPick, URINA_RULES, URINA_START, URINA_STOP, urinaVal, parseLabs };
