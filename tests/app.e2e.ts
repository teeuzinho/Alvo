import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/telas/${test.info().project.name}/${name}.png` });
const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00-03:00')); await page.addInitScript(() => { if (!location.hash) sessionStorage.setItem('daybreak-intro', '1'); }); await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

async function enter(page: Page, name: string) {
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  const ok = page.getByRole('button', { name: 'Entendi' });
  if (/Caio|Lívia|Otávio/.test(name)) await ok.click();
  await expect(page.locator('.date')).toBeVisible(); await page.waitForTimeout(1100);
}
async function healthy(page: Page) {
  await page.waitForTimeout(700);
  expect((await new AxeBuilder({ page }).disableRules(['color-contrast']).analyze()).violations.map(v => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => [...document.querySelectorAll('button:not(:disabled),select,input:not([type=file])')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 43 || r.width < 40); }).map(e => e.outerHTML.slice(0, 90)))).toEqual([]);
}

test('entrada e telas principais', async ({ page }) => {
  await page.waitForTimeout(1300); await shot(page, '01-entrada'); await healthy(page);
  await page.getByRole('button', { name: 'Começar' }).click(); await page.waitForTimeout(500); await shot(page, '02-quem'); await page.reload();
  await enter(page, 'Caio'); await shot(page, '03-cartaz'); await healthy(page);
  await page.evaluate(() => scrollTo(0, 800)); await page.waitForTimeout(500); await shot(page, '04-fila'); await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.poster').first().click(); await expect(page.getByRole('heading', { level: 1, name: 'Culto da Virada' })).toBeVisible(); await expect(page.locator('.say')).toBeInViewport(); await healthy(page); await shot(page, '05-evento');
  await page.getByRole('button', { name: 'Arquivos' }).click(); await healthy(page); await expect(page.locator('.colors button')).toHaveCount(5); await page.evaluate(() => scrollTo(0, 330)); await page.waitForTimeout(300); await shot(page, '06-arquivos');
  await page.getByRole('button', { name: 'Demandas' }).click(); await healthy(page); await shot(page, '06b-demandas'); await page.getByRole('button', { name: 'Resumo' }).click(); await page.waitForTimeout(1500); await page.evaluate(() => scrollTo(0, 420)); await page.waitForTimeout(300); await shot(page, '05b-resumo'); await page.getByRole('button', { name: 'Equipe' }).click(); await healthy(page); await shot(page, '07-equipe'); await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Voltar' }).click(); await page.getByRole('button', { name: 'Agenda' }).click(); await healthy(page); await shot(page, '08-agenda');
  await page.getByRole('button', { name: 'Você' }).click(); await healthy(page); await shot(page, '09-voce');
});

test('Caio cria um evento com capa e a contagem nasce pronta', async ({ page }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Novo evento' }).click();
  await page.getByLabel('Capa do evento').setInputFiles('src/assets/acampamento.jpg');
  await page.getByLabel('Nome do evento').fill('Encontro <b>Jovem</b>'); await page.getByLabel('Dia', { exact: true }).fill('2027-01-08');
  await expect(page.getByText('8 posts: 10, 5, 4, 3, 2, É amanhã, É hoje').or(page.getByText('7 posts: 10, 5, 4, 3, 2, É amanhã, É hoje'))).toBeVisible();
  await page.getByRole('button', { name: 'Personalizar a contagem' }).click(); await page.getByRole('button', { name: 'Faltam 10 dias', exact: true }).click(); await expect(page.getByText('6 posts: 5, 4, 3, 2, É amanhã, É hoje')).toBeVisible(); await page.getByRole('button', { name: 'Faltam 10 dias', exact: true }).click();
  await page.getByRole('switch', { name: 'Marta aprova' }).click(); await page.waitForTimeout(500); await healthy(page); await shot(page, '10-novo-evento');
  await page.getByRole('button', { name: 'Colocar em cartaz' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Encontro <b>Jovem</b>' })).toBeVisible();
  await expect(page.locator('.lead')).toContainText('7'); await page.getByRole('button', { name: 'Demandas', exact: true }).click(); await expect(page.locator('.row')).toHaveCount(7); await page.reload(); await expect(page.locator('.poster')).toHaveCount(5);
  await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: /Marta/ }).click(); await expect(page.getByText('Você aprova')).toHaveCount(2);
});

test('aprovação: Helena pede ajuste, Caio refaz, Helena aprova', async ({ page }) => {
  const as = async (n: string) => { await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: new RegExp(n) }).last().click(); await page.waitForTimeout(700); };
  await enter(page, 'Helena'); await expect(page.getByRole('heading', { name: 'Esperando você' })).toBeVisible(); await healthy(page); await shot(page, '11-lideranca');
  await page.evaluate(() => scrollTo(0, 800)); await page.waitForTimeout(400); await shot(page, '12-aprovar');
  await expect(page.getByRole('button', { name: 'Novo evento' })).toHaveCount(0); await expect(page.getByRole('button', { name: /demanda/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Pedir ajuste' }).first().click(); await page.getByLabel('O que precisa mudar?').fill('Trocar a data'); await page.getByRole('button', { name: 'Enviar' }).click();
  await as('Caio'); await page.getByRole('button', { name: 'Ver tudo' }).click(); await expect(page.getByText('Pediram ajuste')).toBeVisible();
  const row = page.locator('.row', { hasText: 'Pediram ajuste' }); await row.locator('.main').click(); await expect(page.getByText('Trocar a data')).toBeVisible(); await healthy(page); await shot(page, '13-ajuste');
  await expect(page.locator('dialog').getByRole('button', { name: 'Pronto' })).toBeDisabled(); await page.locator('dialog').getByRole('button', { name: 'Para aprovar' }).click(); await page.getByRole('button', { name: 'Fechar' }).click();
  await as('Helena'); await expect(page.locator('.ask')).toHaveCount(2); await page.getByRole('button', { name: 'Aprovar', exact: true }).first().click(); await expect(page.locator('.ask')).toHaveCount(1);
});

test('Lívia pede uma demanda e o Caio recebe', async ({ page }) => {
  await enter(page, 'Lívia'); await healthy(page); await page.getByRole('button', { name: 'Pedir uma demanda' }).click(); await page.getByLabel('O que precisa?').fill('Convite dos visitantes'); await page.getByLabel('Dia do post').fill('2026-12-27');
  await page.getByLabel(/Link/).fill('instagram.com/reel/x'); await page.waitForTimeout(500); await healthy(page); await shot(page, '14-pedir'); await page.getByRole('button', { name: 'Criar demanda' }).click();
  await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: /Caio/ }).click(); await expect(page.locator('.row', { hasText: 'Convite dos visitantes' }).getByText('Entregar hoje')).toBeVisible();
});

test('mudar o dia do evento move os posts', async ({ page }) => {
  await enter(page, 'Caio'); await page.locator('.poster').first().click(); await page.getByRole('button', { name: 'Editar evento' }).click(); await page.getByLabel('Dia', { exact: true }).fill('2027-01-03'); await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: 'Demandas', exact: true }).click(); await expect(page.locator('.row', { hasText: 'É hoje' })).toContainText('3 de janeiro');
});

test('painel do evento muda quando uma demanda avança', async ({ page }) => {
  await enter(page, 'Caio'); await page.locator('.poster').first().click(); await expect(page.locator('.lead .sr')).toHaveText('5');
  await page.locator('.nextup .step').click(); await expect(page.locator('.legend')).toContainText('2 fazendo'); await page.locator('.nextup .step').click(); await expect(page.locator('.lead .sr')).toHaveText('4'); await expect(page.locator('.legend')).toContainText('3 prontas');
});

test('abertura: inteira na primeira vez, curta depois, e um toque pula', async ({ page }) => {
  test.setTimeout(60000); const film = page.locator('.intro'), still = test.info().project.name.includes('reduzido');
  await page.goto('/#intro'); await page.evaluate(() => { sessionStorage.clear(); localStorage.clear(); }); await page.reload();
  if (still) { await expect(film).toHaveCount(0); return; }
  await expect(film).toHaveAttribute('data-from', '0'); await page.waitForTimeout(2700); expect(await page.evaluate(() => { const r = document.querySelector('.intro .hi')!.getBoundingClientRect(); return r.width > r.height; })).toBe(true); await shot(page, '00-abertura'); await film.click(); await expect(film).toHaveCount(0); await page.reload(); await expect(film).toHaveCount(0);
  await page.evaluate(() => sessionStorage.clear()); await page.reload(); await expect(film).toHaveAttribute('data-from', '1.35'); await expect(film).toHaveCount(0, { timeout: 15000 });
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: 'Rever a abertura' }).click(); await expect(film).toHaveCount(1); await film.click(); await expect(film).toHaveCount(0);
});

test('pastas dos eventos abrem o evento certo, com a cor da capa', async ({ page }) => {
  await enter(page, 'Caio'); await expect(page.getByRole('heading', { level: 1, name: 'Bom dia, Caio' })).toBeVisible(); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(600); await shot(page, '04b-pastas');
  await page.getByRole('button', { name: /Congresso Teen/ }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Congresso Teen' })).toBeVisible(); await page.waitForTimeout(1500); await healthy(page); await shot(page, '05c-congresso');
  await page.getByRole('button', { name: 'Voltar' }).click(); await page.getByRole('button', { name: 'Convidar' }).click(); await expect(page.getByLabel('Nome da pessoa')).toBeVisible();
});

test('capa branca continua legível', async ({ page }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Novo evento' }).click();
  const white = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 600, 800); g.fillStyle = '#f7d9e0'; g.beginPath(); g.arc(300, 330, 190, 0, 7); g.fill(); return c.toDataURL('image/png').split(',')[1]!; });
  await page.getByLabel('Capa do evento').setInputFiles({ name: 'branca.png', mimeType: 'image/png', buffer: Buffer.from(white, 'base64') });
  await page.getByLabel('Nome do evento').fill('Chá de Mulheres'); await page.getByLabel('Dia', { exact: true }).fill('2027-01-05'); await page.getByRole('button', { name: 'Colocar em cartaz' }).click(); await page.waitForTimeout(3200);
  await shot(page, '17-clara'); await page.getByRole('button', { name: 'Voltar' }).click(); await page.waitForTimeout(900); await shot(page, '18-clara');
  await page.evaluate(() => scrollTo(0, 600)); await page.waitForTimeout(400); await shot(page, '19-clara');
});

for (const [w, h] of [[320, 568], [844, 390]] as const) test(`cabe em ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await enter(page, 'Caio'); await healthy(page); await shot(page, `15-${w}`); await page.locator('.poster').first().click(); await healthy(page); await shot(page, `16-${w}`);
});

test('convite: cria o link, a pessoa abre em outro aparelho e entra com a função certa', async ({ page, browser }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: 'Convidar pessoa' }).click();
  await page.getByLabel('Nome da pessoa').fill('Zoé <i>'); await page.getByLabel('O que ela faz').selectOption('acompanha'); await healthy(page); await shot(page, '20-convidar'); await page.getByRole('button', { name: 'Criar convite' }).click();
  const link = (await page.locator('.code').textContent())!; expect(link).toContain('/#convite='); await healthy(page); await shot(page, '21-link'); await page.getByRole('button', { name: 'Fechar' }).click(); await expect(page.locator('.who', { hasText: 'Aguardando' })).toHaveCount(1);
  const ctx = await browser.newContext({ ...test.info().project.use }), other = await ctx.newPage();
  await other.addInitScript(() => sessionStorage.setItem('daybreak-intro', '1')); await other.goto(link); await expect(other.getByText('Oi, Zoé <i>!')).toBeVisible(); await healthy(other); await other.waitForTimeout(800); await shot(other, '22-convidada');
  await other.getByRole('button', { name: 'Aceitar convite' }).click(); await expect(other.getByLabel('Seu nome')).toHaveValue('Zoé <i>'); await other.getByRole('button', { name: 'Continuar' }).click();
  await expect(other.getByRole('heading', { level: 1, name: /Zoé <i>/  })).toBeVisible(); expect(other.url()).not.toContain('convite'); await expect(other.getByRole('button', { name: 'Novo evento' })).toHaveCount(0);
  await other.reload(); await expect(other.getByRole('heading', { level: 1, name: /Zoé <i>/  })).toBeVisible();
  await other.goto('/#convite=quebrado'); await expect(other.getByRole('alert')).toBeVisible(); await ctx.close();
  await page.locator('.who', { hasText: 'Aguardando' }).click(); await page.getByRole('button', { name: 'Cancelar convite' }).click(); await page.getByRole('button', { name: 'Toque de novo para apagar' }).click(); await expect(page.locator('.who', { hasText: 'Aguardando' })).toHaveCount(0);
});

test('nome nunca é cortado, mesmo com letra larga e em negrito', async ({ page }) => {
  await enter(page, 'Caio'); await page.addStyleTag({ content: '.rise b{font-weight:900!important;font-stretch:125%;letter-spacing:.01em}' });
  for (const [w, name] of [[393, 'Samukaa'], [390, 'Maximiliano'], [320, 'Wwwwwwwwwwwwwwwwwwwwwwwwwwwwww'], [430, 'Ana Carolina Fernandes']] as const) {
    await page.setViewportSize({ width: w, height: 760 }); await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByLabel('Seu nome').fill(name); await page.getByRole('button', { name: 'Salvar nome' }).click(); await page.getByRole('button', { name: 'Início', exact: true }).click(); await page.waitForTimeout(1300);
    expect(await page.evaluate(() => Math.max(...[...document.querySelectorAll('.rise .w')].map(e => e.getBoundingClientRect().right)) - innerWidth)).toBeLessThanOrEqual(-14); await shot(page, `23-nome-${w}`);
  }
});

test('agenda em calendário, contagem personalizada e referências', async ({ page }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Agenda', exact: true }).click(); await expect(page.locator('.month')).toContainText('dezembro'); await healthy(page); await shot(page, '24-calendario');
  await page.getByRole('button', { name: 'Próximo mês' }).click(); await expect(page.locator('.month')).toContainText('janeiro'); await page.waitForTimeout(700); await expect(page.locator('button.show', { hasText: 'Culto da Virada' })).toBeVisible(); await shot(page, '25-janeiro');
  await page.getByRole('button', { name: /Segunda-feira, 11 de janeiro/ }).click(); await page.getByRole('button', { name: 'Marcar demanda neste dia' }).click(); await expect(page.getByLabel('Dia do post')).toHaveValue('2027-01-11');
  await page.getByLabel('O que precisa?').fill('Vídeo convite'); await page.getByLabel('Colar link de referência').fill('Veja https://www.instagram.com/reel/AbC/?igsh=1'); await page.getByRole('button', { name: 'Adicionar referência' }).click(); await expect(page.locator('.ref')).toHaveCount(1); await healthy(page); await shot(page, '26-pedido'); await page.getByRole('button', { name: 'Criar demanda' }).click();
  await page.locator('.row', { hasText: 'Vídeo convite' }).locator('.main').click(); await expect(page.locator('.ref a')).toHaveAttribute('href', 'https://www.instagram.com/reel/AbC/'); await page.getByLabel('Colar link de referência').fill('youtu.be/xyz'); await page.keyboard.press('Enter'); await expect(page.locator('.ref')).toHaveCount(2); await healthy(page); await shot(page, '27-referencias'); await page.getByRole('button', { name: 'Fechar' }).click(); await expect(page.locator('.row', { hasText: 'Vídeo convite' })).toContainText('2 referências');
  await page.getByRole('button', { name: 'Início', exact: true }).click(); await page.locator('.poster').nth(1).click(); await page.getByRole('button', { name: 'Demandas', exact: true }).click(); await page.getByRole('button', { name: 'Personalizar a contagem' }).click();
  await page.getByLabel('Outro dia').fill('12'); await page.getByRole('button', { name: 'Adicionar dia' }).click(); await page.getByRole('button', { name: 'Faltam 4 dias', exact: true }).click(); await page.getByRole('button', { name: 'Mudar os textos' }).click(); await page.locator('.line', { hasText: 'Faltam 12 dias' }).locator('input').fill('Falta pouco!'); await healthy(page); await page.locator('dialog').evaluate(e => e.scrollTo(0, 0)); await shot(page, '28-contagem');
  await page.getByRole('button', { name: 'Salvar contagem' }).click(); await expect(page.locator('.row', { hasText: 'Falta pouco!' })).toHaveCount(1); await expect(page.locator('.row', { hasText: 'Faltam 4 dias' })).toHaveCount(0);
});
