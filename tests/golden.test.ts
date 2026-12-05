/* Teste de "saída de referência": centenas de consultas sorteadas passam pelo núcleo e o resultado
   (cálculos, texto corrido, Avaliação/Plano, leitura do seguimento, itens exibidos e PDF) tem que bater com o gravado.
   Serve para reorganizar o código sem mudar o comportamento.
   - Rodar:     npm test
   - Regravar:  GRAVAR_REFERENCIA=1 npm test   (só quando a mudança de resultado for intencional) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { cenario } from './cenarios';

// relógio fixo: o PDF imprime "Documento gerado em …"
const AGORA = new Date(2026, 11, 5, 10, 30).getTime();
const DateReal = Date;
class DateFixa extends DateReal {
  constructor(...a: any[]) { if (a.length) super(...(a as [])); else super(AGORA); }
  static override now() { return AGORA; }
}
(globalThis as any).Date = DateFixa;

const ARQ = new URL('./referencia-golden.json', import.meta.url);
const N = 400;
const hash = (x: unknown) => createHash('sha256').update(typeof x === 'string' ? x : JSON.stringify(x, (_k, v) => (v instanceof Set ? [...v] : v))).digest('hex').slice(0, 16);

test(`núcleo: ${N} consultas sorteadas reproduzem a saída de referência`, async () => {
  const C: any = await import('../src/app/core/soapp-core');
  const { efetivo, semMarcas } = await import('../src/app/core/estado');
  const { montarVisao, seguimento } = await import('../src/app/core/visao');
  const atual: Record<string, Record<string, string>> = {};
  for (let i = 1; i <= N; i++) {
    const raw = cenario(C, i);
    const { d, c } = efetivo(raw);
    const n = C.narrative(d, c), a = C.assess(d, c);
    const plano = semMarcas(a.plano);
    const r: Record<string, string> = {
      calc: hash(c), narr: hash(n), aval: hash(a),
      perfis: hash(C.perfisAtivos(d, c)),
      seg: hash(C.parseAnterior(n.subjetivo + '\n' + n.objetivo + '\n' + plano)),
      visao: hash(montarVisao(raw, d, c, seguimento(d)).map((v: any) => [v.key, v.title, v.header?.title, v.dim, v.items.map((i: any) => [i.key, i.n, i.label, i.off, i.wide, i.prev, i.head, i.head2])])),
      pdf: hash(Buffer.from(C.PDFGEN.build(d, c, C.SECTIONS)).toString('latin1')),
    };
    atual['c' + i] = r;
  }
  // tabelas, listas e esquema exportados (pega diferenças de ordem de carregamento entre módulos)
  const ser = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === 'function' ? 'fn:' + v.length : v instanceof RegExp ? String(v) : v instanceof Set ? [...v] : v));
  const valores: Record<string, string> = {};
  Object.keys(C).sort().forEach((k) => { if (typeof C[k] !== 'function') valores[k] = hash(ser(C[k])); });
  atual['exportados'] = valores;
  if (process.env['GRAVAR_REFERENCIA'] || !existsSync(ARQ)) {
    writeFileSync(ARQ, JSON.stringify(atual, null, 1) + '\n');
    return;
  }
  const ref = JSON.parse(readFileSync(ARQ, 'utf8'));
  const dif: string[] = [];
  Object.keys(ref).forEach((k) => Object.keys(ref[k]).forEach((p) => { if (ref[k][p] !== atual[k]?.[p]) dif.push(k + '.' + p); }));
  assert.deepEqual(dif.slice(0, 30), [], dif.length + ' saída(s) diferente(s) da referência');
});
