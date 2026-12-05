/* Testes do núcleo clínico (sem navegador). Rodar com: npm test */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as Nucleo from '../src/app/core/soapp-core';
import { efetivo, semMarcas } from '../src/app/core/estado';

const C: any = Nucleo;
const base = { data_aval: '05/12/2026', nome: 'M.S.S', dnasc: '15/03/1960', genero: 'Feminino', has: 'Sim, < 5 anos', dia: 'Sim, < 10 anos' };

test('PA 140 x 95 gera a sinalização "PA elevada na consulta"', () => {
  const sig = C.SIG.find((s: any) => s.label === 'PA elevada na consulta');
  assert.ok(sig.on({ pa_s: '130', pa_d: '95' }));
  assert.ok(sig.on({ pa_s: '140', pa_d: '80' }));
  assert.equal(sig.on({ pa_s: '130', pa_d: '85' }), null);
});

test('IMC 30,0 conta como obesidade (≥ 30)', () => {
  const { c } = efetivo({ ...base, peso: '76.8', altura: '160' });
  assert.equal(c.imc30, 'Sim');
});

test('nenhum pulso palpável eleva o risco do pé diabético', () => {
  const { c } = efetivo({ ...base, vasc: ['Nenhum pulso palpável'] });
  assert.notEqual(c.pe_risco, C.PE_RISCO[0]);
});

test('o PDF não troca SpO₂ por "?"', () => {
  assert.equal(C.PDFGEN.clean('SpO₂ ↓'), 'SpO2 diminuído');
});

test('esconder um item não apaga o que foi digitado', () => {
  const raw = { ...base, gestante: 'Sim', dum: '01/10/2026' };
  const masc = { ...raw, genero: 'Masculino' };
  const { d } = efetivo(masc);
  assert.equal(d.gestante, undefined, 'o estado efetivo ignora a gestação de quem é do gênero masculino');
  assert.equal(masc.gestante, 'Sim', 'os dados brutos continuam guardados');
  assert.equal(efetivo(raw).d.gestante, 'Sim');
});

test('a linha de registro sai visível no texto copiado e é lida de volta', () => {
  const { d, c } = efetivo({ ...base, pa_s: '150', pa_d: '95', peso: '82', altura: '160' });
  const plano = semMarcas(C.assess(d, c).plano);
  assert.doesNotMatch(plano, /⟦/);
  const pv = C.parseAnterior(plano);
  assert.ok(pv.pend.includes('PA elevada na consulta'));
});

test('listas da gestante recebem iniciais maiúsculas (TC_LISTS completa após carregar)', () => {
  for (const id of ['gs_problema_lista', 'gs_medcont_lista', 'gs_alerg_lista', 'gs_restr_lista', 'cirurgia_lista', 'suplem_lista']) assert.ok(C.TC_LISTS.includes(id), id);
});

test('o PDF é gerado', () => {
  const { d, c } = efetivo({ ...base, peso: '82', altura: '160', pa_s: '140', pa_d: '95' });
  const bytes = C.PDFGEN.build(d, c, C.SECTIONS);
  assert.ok(bytes.length > 10000);
  assert.equal(String.fromCharCode(...bytes.slice(0, 5)), '%PDF-');
});
