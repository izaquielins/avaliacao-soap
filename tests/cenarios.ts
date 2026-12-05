/* Gera consultas de teste a partir do próprio esquema do formulário (determinístico, com semente). */

/** Gerador pseudoaleatório simples e reprodutível (mulberry32). */
export function sorteador(semente: number) {
  let a = semente >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {
    r,
    int: (min: number, max: number) => min + Math.floor(r() * (max - min + 1)),
    um: <T>(xs: T[]): T => xs[Math.floor(r() * xs.length)],
    chance: (p: number) => r() < p,
  };
}
type Sorteio = ReturnType<typeof sorteador>;

const p2 = (n: number) => String(n).padStart(2, '0');
const data = (s: Sorteio, a0: number, a1: number) => p2(s.int(1, 28)) + '/' + p2(s.int(1, 12)) + '/' + s.int(a0, a1);

/** Faixas plausíveis para os campos numéricos mais importantes (o resto sorteia em 0–300). */
const FAIXA: Record<string, [number, number, number?]> = {
  peso: [40, 140], altura: [145, 195], pa_s: [95, 190], pa_d: [55, 120], glicemia: [60, 400], fc: [45, 130], spo2: [85, 100],
  ca: [60, 140], cb: [18, 40], cp: [25, 45], tfg: [15, 120], exerc_freq: [0, 7], peso_pre: [40, 130], au: [10, 40], bcf: [110, 170],
  lab_hba1c: [5, 12, 1], lab_glic: [70, 300], lab_colt: [120, 300], lab_hdl: [25, 90], lab_ldl: [50, 220], lab_trig: [50, 500], lab_creat: [0.5, 3, 1], lab_hb: [8, 16, 1],
};
function numero(s: Sorteio, id: string, mask?: string): string {
  if (mask === 'dec1') return s.int(0, 9) + '.' + s.int(0, 9);
  const f = FAIXA[id] || [0, 300];
  const v = f[0] + s.r() * (f[1] - f[0]);
  return f[2] ? v.toFixed(f[2]) : String(Math.round(v));
}

function preencherParte(s: Sorteio, p: any, d: any, densidade: number): void {
  if (!p.id || p.auto || !s.chance(densidade)) return;
  const opts = (p.opts || []).map((o: any) => (typeof o === 'string' ? { v: o } : o));
  if (p.t === 'single' && opts.length) {
    const o = s.um(opts) as any; d[p.id] = o.v;
    if (o.sub) preencherParte(s, o.sub, d, densidade);
  } else if (p.t === 'multi' && opts.length) {
    const esc = opts.filter(() => s.chance(0.3));
    if (!esc.length) esc.push(s.um(opts));
    d[p.id] = esc.map((o: any) => o.v);
    esc.forEach((o: any) => { if (o.sub) preencherParte(s, o.sub, d, densidade); });
  } else if (p.t === 'num') d[p.id] = numero(s, p.id, p.mask);
  else if (p.t === 'date') d[p.id] = p.birth ? data(s, 1935, 2020) : data(s, 2024, 2026);
  else if (p.t === 'text') d[p.id] = p.my ? p2(s.int(1, 12)) + '/' + s.int(2020, 2026) : s.um(['Losartana 50 mg', 'Metformina', 'Dor lombar há 2 semanas', 'Auxiliar administrativo', 'Sem observações']);
  else if (p.t === 'list') { d[p.id] = ['Vitamina D', 'Ômega 3'].slice(0, s.int(1, 2)); if (p.year) d[p.id + '_ano'] = ['2019', '2021']; }
}

/** Uma consulta sorteada: tipo, formulário, perfil e respostas espalhadas pelo esquema. */
export function cenario(C: any, semente: number): any {
  const s = sorteador(semente);
  const densidade = s.um([0.15, 0.4, 0.8]);
  const d: any = { data_aval: '05/12/2026' };
  d.formulario = s.um(['eSF', 'eSF', 'eSF', 'eSF', 'APS', 'eSB', 'eMulti']);
  d.genero = s.um(['Feminino', 'Masculino']);
  d.dnasc = data(s, 1935, 2006);
  d.nome = 'A.B.C';
  if (s.chance(0.7)) d.has = s.um(['Não', 'Sim, < 5 anos', 'Sim, > 5 anos']);
  if (s.chance(0.7)) d.dia = s.um(['Não', 'Sim, < 10 anos', 'Sim, > 10 anos']);
  if (d.genero === 'Feminino' && s.chance(0.25)) { d.gestante = 'Sim'; d.dnasc = data(s, 1985, 2004); d.dum = p2(s.int(1, 28)) + '/' + p2(s.int(8, 11)) + '/2026'; }
  if (d.formulario === 'APS' && s.chance(0.6)) d.comp_area = 'Profissional da Nutrição';
  const tipos = C.TIPO_OPTS.filter((o: any) => o.forms.includes(d.formulario)).map((o: any) => o.v);
  if (tipos.length) d.tipo_consulta = s.um(tipos);
  if (s.chance(0.5)) d.ant_open = true;
  C.SECTIONS.forEach((sec: any) => sec.items.forEach((it: any) => it.parts.forEach((p: any) => {
    if (d[p.id] === undefined) preencherParte(s, p, d, densidade * 0.6);
  })));
  return d;
}
