import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';

// O app inteiro contra o simulador do Firebase, com duas pessoas em aparelhos diferentes.
const errors: string[] = [];
async function phone(browser: Browser, who: string, hash = ''): Promise<Page> {
  const page = await (await browser.newContext({ ...test.info().project.use })).newPage();
  page.on('pageerror', e => errors.push(`${who}: ${e.message}`));
  await page.goto(`/?emulador=${who}${hash}`); return page;
}
const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/telas/nuvem/${name}.png` });
const healthy = async (page: Page) => { await page.waitForTimeout(600); expect((await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze()).violations.map(v => v.id)).toEqual([]); };
const day = (n: number) => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }); };
const tab = (p: Page, n: string) => p.getByRole('button', { name: n, exact: true }).click();

test('do primeiro acesso à saída da equipe', async ({ browser }) => {
  test.setTimeout(150000);
  const out = await phone(browser, 'curioso'); await expect(out.getByRole('button', { name: 'Entrar com o Google' })).toBeVisible({ timeout: 20000 }); await healthy(out); await shot(out, '01-entrar');
  await out.getByRole('button', { name: 'Entrar com o Google' }).click(); await expect(out.getByRole('heading', { name: 'Entre para o time' })).toBeVisible(); await healthy(out); await shot(out, '02-sem-convite');

  const ana = await phone(browser, 'ana', '#dono=TROQUE-PELO-CODIGO-DE-DONO'); await ana.getByRole('button', { name: 'Entrar com o Google' }).click();
  await ana.getByLabel('Seu nome').fill('Ana'); await healthy(ana); await shot(ana, '03-nome'); await ana.getByRole('button', { name: 'Entrar na equipe' }).click();
  await expect(ana.getByText('Nenhum evento em cartaz')).toBeVisible(); expect(ana.url()).not.toContain('dono'); await shot(ana, '04-vazio');
  await ana.getByRole('button', { name: 'Novo evento' }).click(); await ana.getByLabel('Capa do evento').setInputFiles('src/assets/congresso.jpg'); await ana.getByLabel('Nome do evento').fill('Congresso'); await ana.getByLabel('Dia', { exact: true }).fill(day(12));
  await ana.getByRole('button', { name: 'Colocar em cartaz' }).click(); await expect(ana.getByRole('heading', { level: 1, name: 'Congresso' })).toBeVisible(); await ana.waitForTimeout(1500); await ana.reload(); await expect(ana.locator('.poster')).toHaveCount(1);

  await tab(ana, 'Você'); await ana.getByRole('button', { name: 'Convidar pessoa' }).click(); await ana.getByLabel('Nome da pessoa').fill('Bia'); await ana.getByLabel('O que ela faz').selectOption('pede'); await ana.getByRole('button', { name: 'Criar convite' }).click();
  const hash = new URL((await ana.locator('.code').textContent())!).hash; expect(hash).toMatch(/^#convite=[\w-]{22}$/); await shot(ana, '05-convite'); await ana.getByRole('button', { name: 'Fechar' }).click(); await expect(ana.getByText('Aguardando')).toBeVisible();

  const bia = await phone(browser, 'bia', hash); await expect(bia.getByText('Oi, Bia!')).toBeVisible({ timeout: 20000 }); await shot(bia, '06-bia'); await bia.getByRole('button', { name: 'Entrar com o Google' }).click(); await expect(bia.getByLabel('Seu nome')).toHaveValue('Bia'); await bia.getByRole('button', { name: 'Entrar na equipe' }).click();
  await expect(bia.locator('.poster')).toHaveCount(1); await expect(bia.getByRole('button', { name: 'Novo evento' })).toHaveCount(0); await expect(ana.getByText('Aguardando')).toHaveCount(0); await expect(ana.locator('.who', { hasText: 'Bia' })).toBeVisible(); await healthy(ana); await shot(ana, '07-equipe');

  const again = await phone(browser, 'penetra', hash); await expect(again.getByText('já foi usado')).toBeVisible({ timeout: 20000 });

  await bia.getByRole('button', { name: 'Pedir uma demanda' }).click(); await bia.getByLabel('O que precisa?').fill('Convite dos visitantes'); await bia.getByLabel('Dia do post').fill(day(3)); await bia.getByRole('button', { name: 'Criar demanda' }).click();
  await tab(ana, 'Início'); const row = ana.locator('.row', { hasText: 'Convite dos visitantes' }); await expect(row).toBeVisible(); await row.locator('.step').click();
  await expect(bia.locator('.row', { hasText: 'Convite dos visitantes' })).toContainText('Fazendo'); await shot(bia, '08-ao-vivo');

  // Prévia, conversa e planilha passam pelo banco de verdade.
  await row.locator('.main').click(); await ana.locator('dialog label', { hasText: 'Colocar a arte' }).locator('input').setInputFiles(['src/assets/congresso.jpg', 'src/assets/acampamento.jpg']); await expect(ana.locator('.strip img')).toHaveCount(2, { timeout: 15000 });
  await bia.locator('.row', { hasText: 'Convite dos visitantes' }).locator('.main').click(); await expect(bia.locator('.strip img')).toHaveCount(2); await bia.getByLabel('Escrever observação').fill('Gostei!'); await bia.getByRole('button', { name: 'Enviar observação' }).click(); await expect(ana.locator('.say1')).toContainText('Gostei!'); await shot(ana, '08b-conversa'); for (const p of [ana, bia]) await p.getByRole('button', { name: 'Fechar' }).click();
  await tab(ana, 'Planilhas'); await ana.getByRole('button', { name: 'Nova planilha' }).click(); await ana.getByRole('button', { name: 'Criar planilha' }).click(); await expect(ana.locator('tbody tr')).toHaveCount(5); await tab(bia, 'Planilhas'); await bia.getByRole('button', { name: /Checklist do evento/ }).click(); await bia.getByRole('checkbox', { name: 'Feito, Tripé e luz' }).click(); await expect(ana.getByRole('checkbox', { name: 'Feito, Tripé e luz' })).toBeChecked(); await ana.getByLabel('Quem, Tripé e luz').selectOption({ label: 'Bia' }); await expect(bia.getByLabel('Quem, Tripé e luz')).not.toHaveValue(''); await tab(ana, 'Início'); await tab(bia, 'Início');

  // Arquivos: a ponte de mentira recebe pelo caminho reserva, porque o envio direto é barrado aqui de propósito.
  const store: { id: string; name: string; mime: string; size: number; at: string; by: string; mine: boolean }[] = []; let got = 0, open = { name: '', mime: '', size: 0 };
  for (const p of [ana, bia]) {
    await p.route('https://drive.google.com/thumbnail**', r => r.abort()); await p.route('https://www.googleapis.com/**', r => r.abort());
    await p.route('https://ponte.exemplo/exec', async r => { const q = JSON.parse(r.request().postData()!); expect(q.token.length).toBeGreaterThan(20); let out: object = {}; if (q.op === 'list') out = { folder: 'https://drive.google.com/drive/folders/x', files: store }; if (q.op === 'start') { open = { name: q.name, mime: q.mime, size: q.size }; got = 0; out = { session: 'https://www.googleapis.com/upload/x' }; } if (q.op === 'where') out = { next: got }; if (q.op === 'part') { got += Buffer.from(q.data, 'base64').length; if (got >= open.size) { const f = { id: `arquivo${store.length}`, ...open, at: '', by: 'Bia', mine: true }; store.unshift(f); out = { file: f }; } else out = { next: got }; } await r.fulfill({ json: out, headers: { 'Access-Control-Allow-Origin': '*' } }); });
  }
  await bia.locator('.row', { hasText: 'Convite dos visitantes' }).locator('.main').click(); await bia.locator('dialog input[type=file]').first().setInputFiles({ name: 'ideia do reel.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(5 * 1024 * 1024 + 7, 1) });
  await expect(bia.locator('.ref', { hasText: 'ideia do reel.mp4' })).toBeVisible({ timeout: 30000 }); expect(got).toBe(5 * 1024 * 1024 + 7); await healthy(bia); await bia.getByRole('button', { name: 'Fechar' }).click();
  await row.locator('.main').click(); await expect(ana.locator('.ref', { hasText: 'ideia do reel.mp4' })).toBeVisible(); await ana.getByRole('button', { name: 'Fechar' }).click();
  await ana.locator('.poster').first().click(); await ana.getByRole('button', { name: 'Arquivos' }).click(); await expect(ana.locator('.file')).toHaveCount(1); await healthy(ana); await ana.locator('input[type=file]').setInputFiles([{ name: 'logo.png', mimeType: 'image/png', buffer: Buffer.from('a') }, { name: 'fonte.otf', mimeType: '', buffer: Buffer.from('b') }]); await expect(ana.locator('.file')).toHaveCount(3); await ana.getByRole('button', { name: 'Voltar' }).click();

  // Time: a pessoa se cadastra sozinha, a dona aprova, a porta abre e ela vê só a escala.
  await tab(ana, 'Escala'); await tab(ana, 'Time'); await tab(ana, 'Chamar para o time'); await ana.getByRole('switch', { name: 'Cadastro aberto' }).click(); await ana.waitForTimeout(900); await shot(ana, '09-chamar');
  const nina = await phone(browser, 'nina'); await nina.getByRole('button', { name: 'Entrar com o Google' }).click({ timeout: 20000 }); await expect(nina.getByRole('heading', { name: 'Cadastro fechado' })).toBeVisible(); await ana.getByRole('switch', { name: 'Cadastro aberto' }).click(); await tab(ana, 'Fechar');
  await expect(nina.getByRole('heading', { name: 'Entre para o time' })).toBeVisible(); await nina.getByLabel('Seu nome').fill('Nina'); await healthy(nina); await shot(nina, '10-cadastro'); await tab(nina, 'Fazer cadastro'); await expect(nina.getByRole('heading', { name: 'Cadastro enviado' })).toBeVisible(); await healthy(nina); await shot(nina, '10b-esperando');
  await ana.getByRole('button', { name: /nina@exemplo.com/ }).click(); await tab(ana, 'Fotografia'); await healthy(ana); await shot(ana, '10c-aprovar'); await tab(ana, 'Aprovar'); await expect(nina.getByText('Você não está escalado')).toBeVisible(); await expect(ana.locator('.who', { hasText: 'Nina' })).toContainText('Fotografia');
  await ana.getByLabel('Partes da escala').getByRole('button', { name: 'Eventos' }).click(); await ana.getByRole('button', { name: /Congresso/ }).click(); await tab(ana, 'Fotografia'); await ana.locator('.slot select').selectOption({ label: 'Nina' }); await tab(ana, 'Captação'); await nina.waitForTimeout(800); await expect(nina.locator('.duty')).toHaveCount(0);
  await tab(ana, 'Definir escala'); await expect(nina.locator('.duty')).toContainText('Captação'); await healthy(nina); await shot(nina, '11-escalada'); await tab(nina, 'Não posso'); await nina.getByLabel('Quer dizer o motivo?').fill('Prova'); await tab(nina, 'Não posso'); await expect(ana.locator('.said1')).toHaveText('Não pode: Prova'); await tab(nina, 'Mudar'); await tab(nina, 'Confirmo'); await tab(nina, 'Fechar'); await expect(ana.locator('.said1')).toHaveText('Confirmou presença'); await tab(nina, 'Agenda'); await expect(nina.locator('.yr')).toHaveCount(1); await tab(ana, 'Início');
  await ana.getByRole('button', { name: 'Nova demanda' }).click(); await tab(ana, 'Avulsa'); await ana.getByLabel('O que precisa?').fill('Aniversariantes'); await ana.getByLabel('Para quando').fill(day(2)); await ana.getByLabel('Link do material no Drive').fill('drive.google.com/drive/x'); await tab(ana, 'Criar demanda'); await ana.waitForTimeout(1200); await ana.reload(); await expect(ana.locator('.row', { hasText: 'Aniversariantes' })).toBeVisible({ timeout: 20000 });

  await tab(ana, 'Você'); await ana.locator('.who', { hasText: 'Bia' }).click(); await ana.getByLabel('Função habitual').selectOption('acompanha'); await expect(bia.getByRole('button', { name: 'Pedir uma demanda' })).toHaveCount(0);
  await ana.getByRole('button', { name: 'Tirar da equipe' }).click(); await ana.getByRole('button', { name: 'Toque de novo para apagar' }).click(); await expect(bia.getByRole('heading', { name: 'Entre para o time' })).toBeVisible();
  await ana.getByRole('button', { name: 'Sair da conta' }).click(); await expect(ana.getByRole('button', { name: 'Entrar com o Google' })).toBeVisible({ timeout: 20000 });
  expect(errors).toEqual([]);
});
