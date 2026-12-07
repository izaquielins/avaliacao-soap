/* Testes de tela do SOAPP: rodam no navegador contra o build de produção.
   npm run e2e   (precisa de npm run build antes) */
import { test, expect, Page } from '@playwright/test';
import { laudoPdf } from './laudo';

/** Erros de JavaScript da página (ignora o que antivírus e extensões injetam). */
function vigiarErros(page: Page): string[] {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/kaspersky|504|extension/i.test(m.text())) erros.push(m.text()); });
  return erros;
}
async function entrar(page: Page, email = 'teste@exemplo.com', senha = 'vegetal') {
  await page.goto('/');
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=senha]').fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
}
/** Marca a opção (chip) com o texto exato, do campo indicado. */
async function marcar(page: Page, campo: string, texto: string | RegExp) {
  const re = typeof texto === 'string' ? new RegExp('^\\s*' + texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') : texto;
  await page.locator(`label.chip:has(input[data-id="${campo}"])`).filter({ hasText: re }).first().click();
}
const campo = (page: Page, id: string) => page.locator(`input[data-id="${id}"]`).first();
async function digitar(page: Page, id: string, valor: string) {
  await campo(page, id).click();
  await campo(page, id).pressSequentially(valor);
}

test.describe('acesso', () => {
  test('splash no carregamento e login de teste', async ({ page }) => {
    const erros = vigiarErros(page);
    const html = await (await page.request.get('/')).text();
    expect(html).toContain('class="splash"'); // aparece enquanto o JavaScript carrega
    await page.goto('/');
    await expect(page.locator('.splash')).toHaveCount(0); // some quando o app inicia
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();

    await entrar(page, 'fulano', 'vegetal');
    await expect(page.locator('.loginerro')).toHaveText('Informe um e-mail válido.');
    await page.locator('input[name=email]').fill('fulano@teste.com');
    await page.locator('input[name=senha]').fill('errada');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('.loginerro')).toHaveText('E-mail ou senha incorretos.');
    await page.locator('input[name=senha]').fill('vegetal');
    await page.getByRole('button', { name: 'Entrar' }).click();
    await expect(page.locator('.sessao')).toContainText('fulano@teste.com');

    await page.reload();
    await expect(page.locator('.sessao')).toBeVisible(); // a sessão dura até fechar a aba
    expect(erros).toEqual([]);
  });

  test('sair pede confirmação e apaga o formulário', async ({ page }) => {
    await entrar(page);
    await digitar(page, 'nome_completo', 'maria');
    await page.locator('.sair').click();
    await expect(page.locator('.sair')).toContainText('apaga o formulário');
    await page.locator('.sair').click();
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible();
    await entrar(page);
    await expect(campo(page, 'nome_completo')).toHaveValue('');
  });
});

test.describe('consulta', () => {
  test.beforeEach(async ({ page }) => { await entrar(page); });

  test('preenche, calcula, monta o texto SOAP e gera o PDF', async ({ page }) => {
    const erros = vigiarErros(page);
    await marcar(page, 'tipo_consulta', /^\s*Primeira Consulta eSF/);
    await digitar(page, 'nome_completo', 'maria da silva souza');
    await expect(campo(page, 'nome_completo')).toHaveValue('MARIA DA SILVA SOUZA');
    await expect(campo(page, 'nome')).toHaveValue('M.S.S');
    await digitar(page, 'dnasc', '15031960');
    await marcar(page, 'genero', 'Feminino');
    await marcar(page, 'has', 'Sim, < 5 anos');
    await digitar(page, 'peso', '82');
    await digitar(page, 'altura', '160');
    await digitar(page, 'pa_s', '140');
    await digitar(page, 'pa_d', '95');
    await digitar(page, 'ca', '98');

    const barra = page.locator('.bar .sum');
    await expect(barra).toContainText('66 anos');
    await expect(barra).toContainText('32,0');
    await expect(barra).toContainText('3 de 3');
    await expect(page.locator('.alerts')).toContainText('IMC ≥ 30 kg/m²');

    const textos = page.locator('app-editor-texto .narr');
    await expect(textos.nth(0)).toContainText('M.S.S, 66 anos');
    await expect(textos.nth(1)).toContainText('pressão arterial de 140 x 95 mmHg');
    await expect(textos.nth(2)).toContainText('acima da meta');
    await expect(textos.nth(3)).toContainText('Sinalizações de continuidade'); // linha lida na consulta de seguimento

    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Gerar documento/ }).click()]);
    expect(download.suggestedFilename()).toMatch(/^Roteiro_de_Consulta_M_S_S_\d{2}-\d{2}-\d{4}\.pdf$/);
    const bytes = await (await download.createReadStream()).toArray();
    const pdf = Buffer.concat(bytes);
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pdf.length).toBeGreaterThan(20_000);
    expect(erros).toEqual([]);
  });

  test('avisa datas inválidas, incompletas e futuras', async ({ page }) => {
    const casos: [string, string][] = [['31022020', 'Data inexistente'], ['1503', 'Data incompleta'], ['15032090', 'A data não pode ser futura']];
    for (const [digitos, msg] of casos) {
      await campo(page, 'dnasc').fill('');
      await digitar(page, 'dnasc', digitos);
      await page.locator('h1').click(); // sai do campo
      await expect(page.locator('.hint.err').first()).toContainText(msg);
    }
  });

  test('esconder um item não apaga a resposta', async ({ page }) => {
    await marcar(page, 'genero', 'Feminino');
    await marcar(page, 'has', 'Sim, < 5 anos');
    await marcar(page, 'gestante', 'Sim');
    await marcar(page, 'genero', 'Masculino'); // gestação fica desativada para o gênero masculino
    await marcar(page, 'genero', 'Feminino');
    await expect(page.locator('label.chip:has(input[data-id="gestante"])').filter({ hasText: /^\s*Sim\s*$/ }).locator('input')).toBeChecked();
  });

  test('lê o PDF dos exames no próprio aparelho', async ({ page }) => {
    await marcar(page, 'has', 'Sim, < 5 anos');
    const pdf = laudoPdf(['LABORATORIO TESTE', 'Data da coleta: 01/12/2026', 'GLICOSE EM JEJUM 112 mg/dL', 'HEMOGLOBINA GLICADA 7,4 %', 'COLESTEROL TOTAL 215 mg/dL', 'TRIGLICERIDEOS 180 mg/dL']);
    await page.locator('input[type=file]').setInputFiles({ name: 'laudo.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(page.locator('.labstatus')).toContainText('resultado(s) preenchido(s)', { timeout: 15_000 });
    await expect(campo(page, 'lab_glic')).toHaveValue('112');
    await expect(campo(page, 'lab_hba1c')).toHaveValue('7,4');
    await expect(campo(page, 'lab_data')).toHaveValue('01/12/2026');
  });

  test('risco cardiovascular pelo PEC antes da diabetes, que só aparece com diabetes sinalizada', async ({ page }) => {
    const capitulos = page.locator('h2');
    await marcar(page, 'has', 'Sim, < 5 anos');
    await marcar(page, 'dia', 'Não');
    await expect(capitulos.filter({ hasText: 'Risco Cardiovascular' })).toHaveCount(1);
    await expect(capitulos.filter({ hasText: 'Avaliação da Condição Diabetes' })).toHaveCount(0);
    await marcar(page, 'dia', /^\s*Sim, < 10 anos/);
    await expect(capitulos.filter({ hasText: 'Avaliação da Condição Diabetes' })).toHaveCount(1);
    const titulos = await capitulos.allInnerTexts();
    const iRisco = titulos.findIndex((t) => t.includes('Risco Cardiovascular')), iDia = titulos.findIndex((t) => t.includes('Condição Diabetes'));
    expect(iRisco).toBeLessThan(iDia);
    await marcar(page, 'risco_pec', 'Alto');
    await expect(page.locator('.cvpanel .cvpill')).toHaveText('Alto');
    await expect(page.locator('app-editor-texto .narr').nth(1)).toContainText('sinalizada pelo PEC: alto');
  });

  test('troca para o formulário da eSB', async ({ page }) => {
    await page.locator('.formsw .switch').first().click();
    await expect(page.locator('.esbpanel h3')).toContainText('eSB');
  });

  test('avisa antes de sair com dados preenchidos', async ({ page }) => {
    await digitar(page, 'nome_completo', 'teste');
    let perguntou = false;
    page.on('dialog', async (d) => { perguntou = d.type() === 'beforeunload'; await d.accept(); });
    await page.close({ runBeforeUnload: true });
    await expect.poll(() => perguntou).toBe(true);
  });
});
