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

// ---- melhorias v1.1: risco cardiovascular pelo PEC e diabetes só quando sinalizada
const pdfTexto = (raw: any) => { const { d, c } = efetivo(raw); return Buffer.from(C.PDFGEN.build(d, c, C.SECTIONS)).toString('latin1'); };

test('o Risco Cardiovascular vem antes da Avaliação da Condição Diabetes', () => {
  const ids = C.SECTIONS.map((s: any) => s.id);
  assert.equal(ids.indexOf('risco') + 1, ids.indexOf('diabetes'));
});

test('o Risco Cardiovascular tem uma única pergunta, com as classes do PEC', () => {
  const risco = C.SECTIONS.find((s: any) => s.id === 'risco');
  assert.equal(risco.items.length, 1);
  const p = risco.items[0].parts[0];
  assert.equal(p.id, 'risco_pec');
  assert.match(risco.items[0].label, /Classificação de Risco Cardiovascular \(OMS\/OPAS\) sinalizado automaticamente pelo PEC\?/i);
  assert.deepEqual(p.opts, ['Baixo', 'Moderado', 'Alto', 'Muito Alto', 'Crítico', 'Sem Sinalização']);
});

test('só hipertensão: a Avaliação da Condição Diabetes some da tela, do texto e do PDF, sem apagar o digitado', async () => {
  const { montarVisao, seguimento } = await import('../src/app/core/visao');
  const visao = (raw: any) => { const { d, c } = efetivo(raw); return montarVisao(raw, d, c, seguimento(d)).map((v: any) => v.id); };
  const soHas = { ...base, dia: 'Não', pes: ['Ulceração'], monofil: 'Uma ou mais áreas insensíveis' };
  assert.ok(!visao(soHas).includes('diabetes'));
  assert.ok(!visao({ ...soHas, dia: undefined }).includes('diabetes'), 'diabetes não respondida conta como não sinalizada');
  assert.ok(visao(base).includes('diabetes'), 'com diabetes a seção aparece');
  const { d, c } = efetivo(soHas);
  assert.equal(d.pes, undefined); assert.deepEqual(soHas.pes, ['Ulceração']);
  assert.ok(!C.narrative(d, c).objetivo.includes('pé diabético'));
  const capDiabetes = /\(>  Avalia\S+ da Condi\S+ Diabetes\)/; // título do capítulo no PDF (acentos em octal)
  assert.doesNotMatch(pdfTexto(soHas), capDiabetes);
  assert.match(pdfTexto(base), capDiabetes);
});

test('a classificação do PEC entra no texto, na Avaliação/Plano, nas sinalizações e no PDF', () => {
  const raw = { ...base, risco_pec: 'Muito Alto' };
  const { d, c } = efetivo(raw);
  assert.equal(c.cv.cls.label, 'Muito alto');
  assert.match(C.narrative(d, c).objetivo, /sinalizada pelo PEC: muito alto \(risco em 10 anos 20% a < 30%\)/);
  const a = C.assess(d, c);
  assert.match(semMarcas(a.avaliacao), /Risco cardiovascular:\**\s*classificado como muito alto \(OMS\/OPAS\), conforme sinalização do PEC/);
  assert.match(semMarcas(a.plano), /controle rigoroso de PA/);
  const sig = C.SIG.find((s: any) => s.label === 'Risco cardiovascular elevado');
  assert.ok(sig.on(d)); assert.equal(sig.on({ risco_pec: 'Moderado' }), null); assert.equal(sig.on({ risco_pec: 'Sem Sinalização' }), null);
  assert.ok(pdfTexto(raw).includes('MUITO ALTO'));
  const sem = efetivo({ ...base, risco_pec: 'Sem Sinalização' });
  assert.equal(sem.c.cv.cls, null);
  assert.match(C.narrative(sem.d, sem.c).objetivo, /Sem sinalização de risco cardiovascular/);
  assert.ok(!/Risco cardiovascular:/.test(semMarcas(C.assess(sem.d, sem.c).avaliacao)));
});

// ---- melhorias v1.2 do formulário
const ids = (secId: string) => C.SECTIONS.find((s: any) => s.id === secId).items.flatMap((it: any) => C.itemIds(it));
const parte = (id: string) => { for (const s of C.SECTIONS) for (const it of s.items) for (const p of it.parts) { if (p.id === id) return { it, p }; const sub = (p.opts || []).map((o: any) => o.sub).find((q: any) => q && q.id === id); if (sub) return { it, p: sub }; } return null; };

test('itens retirados: lentes/óculos, creatinina das medidas, exames de rotina e três itens do abdome', () => {
  assert.ok(!JSON.stringify(parte('visual')!.p.opts).includes('óculos"'), 'sem a opção "Uso de lentes / óculos"');
  assert.ok(!JSON.stringify(parte('visual')!.p.opts).includes('Uso de lente'));
  assert.ok(!ids('medidas').includes('creat'));
  assert.ok(ids('exames').includes('creat') && ids('exames').includes('tfg'), 'creatinina e TFG continuam nos exames laboratoriais');
  assert.equal(C.SECTIONS.find((s: any) => s.id === 'rotina'), undefined);
  for (const id of ['abd_cicatriz', 'abd_traube', 'abd_hepat']) assert.ok(!ids('abdome').includes(id), id);
});

test('textos novos: DCNT por extenso, entendimento, perfil lipídico e nome em maiúsculas', () => {
  assert.match(parte('dcnt_opts')!.it.label, /DCNT \(Doença Crônica Não Transmissível\)/);
  const comp = parte('compreensao')!;
  assert.match(comp.it.label, /Como você avalia o seu entendimento sobre as suas condições de saúde crônicas e os cuidados necessários\?/i);
  assert.equal(comp.p.opts.length, 3);
  assert.match(parte('trig')!.it.label, /Você lembra se seu exame de triglicerídeos, nos últimos 12 meses, estava acima de 150 mg\/dL\?/i);
  assert.match(parte('hdl')!.it.label, /Você lembra se seu exame de HDL \(colesterol bom\), nos últimos 12 meses, estava abaixo de 40 mg\/dL\?/i);
  assert.match(parte('colest_h')!.it.label, /Você lembra se seu Colesterol Total, nos últimos 12 meses, estava acima de 200 mg\/dL\?/i);
  assert.equal(parte('nome_completo')!.p.upper, true);
  const { d, c } = efetivo({ ...base, compreensao: comp.p.opts[1] });
  assert.match(C.narrative(d, c).subjetivo, /ainda ter dúvidas sobre o tratamento/);
  assert.match(semMarcas(C.assess(d, c).avaliacao), /baixa compreensão das doenças crônicas/);
});

test('pergunta nova no autocuidado da hipertensão entra no texto e no plano', () => {
  const saude = C.SECTIONS.find((s: any) => s.id === 'saude').items.map((it: any) => C.itemIds(it)[0]);
  assert.equal(saude.indexOf('pa_entende'), saude.indexOf('automed') + 1);
  const raw = { ...base, dia: 'Não', pa_entende: 'Não entendo' };
  const { d, c } = efetivo(raw);
  assert.match(C.narrative(d, c).subjetivo, /não entender por que a pressão alta é perigosa/);
  assert.match(semMarcas(C.assess(d, c).plano), /riscos da hipertensão silenciosa/);
  assert.equal(efetivo({ ...raw, has: 'Não', dia: 'Sim, < 10 anos' }).d.pa_entende, undefined, 'sem hipertensão a pergunta não vale');
});

test('exames laboratoriais logo antes do Plano, meta de HbA1c no hipertenso e "já na meta desejável"', () => {
  const sec = C.SECTIONS.map((s: any) => s.id);
  assert.equal(sec.indexOf('exames') + 1, sec.indexOf('metas'));
  assert.equal(C.SECTIONS.find((s: any) => s.id === 'exames').groupTitle, 'Resultados de Exames Laboratoriais');
  const m2 = parte('meta_hba1c')!.it;
  assert.equal(m2.off({ ...base, dia: 'Não' }), false, 'ativa com só hipertensão');
  for (const id of ['meta_pa_ok', 'meta_hba1c_ok', 'meta_peso_ok', 'meta_ativ_ok']) assert.deepEqual(parte(id)!.p.opts, ['Já na meta desejável']);
  const { d, c } = efetivo({ ...base, dia: 'Não', meta_hba1c: '7', meta_peso_ok: ['Já na meta desejável'], meta_pas: '130', meta_pad: '80', meta_pa_ok: ['Já na meta desejável'] });
  assert.match(semMarcas(C.assess(d, c).plano), /Metas pactuadas:\**\s*PA < 130 x 80 mmHg \(já na meta desejável\), HbA1c até 7% e peso já na meta desejável/);
});
