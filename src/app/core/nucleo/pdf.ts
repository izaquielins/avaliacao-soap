// @ts-nocheck
/* Gerador de PDF (A4, Helvetica, WinAnsi).
   Parte do núcleo clínico do SOAPP (porta do HTML original; correções marcadas com "SOAPP v1:"). */
import { G, T } from './esquema-construtores';
import { NUT_SECS } from './nutricao';
import { condOn, isNutAPS, listOn, tipoKey, tri1 } from './esquema-regras';
import { META, metaMark } from './sinalizacoes';
import { SECTIONS } from './esquema-secoes';
import { ROT_T1, ordMedidas, secLivre, secoesDoc } from './gestante-1tri';
import { fmtDate } from './util';
import { assess } from './avaliacao-plano';
import { narrative } from './texto-corrido';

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

export { PDFGEN };
