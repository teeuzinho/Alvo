import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const shot = (page: Page, name: string) => page.screenshot({ path: `test-results/telas/${test.info().project.name}/${name}.png` });
const errors: string[] = [];
test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.clock.setFixedTime(new Date('2026-12-25T10:00:00-03:00')); await page.goto('/');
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
  await page.getByLabel(/Link da arte/).fill('instagram.com/reel/x'); await page.waitForTimeout(500); await healthy(page); await shot(page, '14-pedir'); await page.getByRole('button', { name: 'Criar demanda' }).click();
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

test('abre direto, sem abertura', async ({ page }) => { await page.goto('/'); await expect(page.locator('.intro')).toHaveCount(0); await page.getByRole('button', { name: 'Começar' }).click({ timeout: 3000 }); });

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
  await other.goto(link); await expect(other.getByText('Oi, Zoé <i>!')).toBeVisible(); await healthy(other); await other.waitForTimeout(800); await shot(other, '22-convidada');
  await other.getByRole('button', { name: 'Aceitar convite' }).click(); await expect(other.getByLabel('Seu nome')).toHaveValue('Zoé <i>'); await other.getByRole('button', { name: 'Continuar' }).click();
  await expect(other.getByRole('heading', { level: 1, name: /Zoé <i>/  })).toBeVisible(); expect(other.url()).not.toContain('convite'); await expect(other.getByRole('button', { name: 'Novo evento' })).toHaveCount(0);
  await other.reload(); await expect(other.getByRole('heading', { level: 1, name: /Zoé <i>/  })).toBeVisible();
  await other.goto('/#convite=quebrado'); await expect(other.getByRole('alert')).toBeVisible(); await ctx.close();
  await page.locator('.who', { hasText: 'Aguardando' }).click(); await page.getByRole('button', { name: 'Cancelar convite' }).click(); await page.getByRole('button', { name: 'Toque de novo para apagar' }).click(); await expect(page.locator('.who', { hasText: 'Aguardando' })).toHaveCount(0);
});

test('nome nunca é cortado, mesmo com letra larga e em negrito', async ({ page }) => {
  await enter(page, 'Caio'); await page.addStyleTag({ content: '.rise b{font-weight:900!important;font-stretch:125%;letter-spacing:.01em}' });
  for (const [w, name] of [[393, 'Amandaa'], [390, 'Maximiliano'], [320, 'Wwwwwwwwwwwwwwwwwwwwwwwwwwwwww'], [430, 'Ana Carolina Fernandes']] as const) {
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

test('aprovar arrastando, com observação, desfazer e prévia nos Stories', async ({ page }) => {
  await enter(page, 'Helena'); const see = page.locator('.see'); await expect(see).toHaveCount(2); await see.first().scrollIntoViewIfNeeded(); await page.waitForTimeout(600); await shot(page, '30-cartoes'); await see.first().click();
  const full = page.locator('dialog.full'), card = full.locator('.card'); await expect(full.locator('.pv.feed')).toBeVisible(); await healthy(page); await shot(page, '31-aprovar');
  await full.getByRole('button', { name: 'Stories', exact: true }).click(); await expect(full.locator('.pv.story')).toBeVisible(); await page.waitForTimeout(600); await healthy(page); await shot(page, '32-stories');
  const drag = async (by: number, end = true) => { await page.waitForTimeout(600); const b = (await card.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + by / 2, y, { steps: 4 }); await page.mouse.move(x + by, y, { steps: 6 }); if (end) await page.mouse.up(); };
  await drag(40); await expect(full.locator('.undo')).toHaveCount(0);
  await full.getByRole('button', { name: 'Deixar uma observação' }).click(); await full.getByLabel('Sua observação').fill('Ficou ótimo'); await page.waitForTimeout(300); await healthy(page); await shot(page, '33-observacao'); await full.getByRole('button', { name: 'Guardar' }).click();
  await drag(110, false); await shot(page, '34-arrastando'); await page.mouse.move(385, 400, { steps: 5 }); await page.mouse.up(); await expect(full.locator('.undo')).toContainText('Aprovado'); await page.waitForTimeout(500); await shot(page, '35-desfazer'); await full.getByRole('button', { name: 'Desfazer' }).click();
  await drag(-190); await full.getByLabel('O que precisa mudar').fill('Trocar para 19h'); await full.getByRole('button', { name: 'Enviar pedido de ajuste' }).click(); await expect(full.locator('.undo')).toContainText('Ajuste pedido');
  await full.getByRole('button', { name: 'Aprovar', exact: true }).click(); await expect(full.getByRole('heading', { name: 'Tudo revisado' })).toBeVisible(); await page.waitForTimeout(500); await shot(page, '36-fim'); await full.getByRole('button', { name: 'Voltar' }).click(); await expect(page.locator('.ask')).toHaveCount(0);
  await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: /Caio/ }).last().click(); await page.getByRole('button', { name: 'Ver tudo' }).click(); await page.locator('.row', { hasText: 'Pediram ajuste' }).locator('.main').click(); await expect(page.locator('.say1').last()).toContainText('Pediu ajuste: Trocar para 19h');
});

test('colocar a arte, ver a prévia e conversar na demanda', async ({ page }) => {
  await enter(page, 'Caio'); await page.locator('.row .main').first().click(); await page.locator('dialog input[type=file]').first().setInputFiles(['src/assets/congresso.jpg', 'src/assets/acampamento.jpg']); await expect(page.locator('.strip img')).toHaveCount(2);
  await page.getByLabel('Escrever observação').fill('<b>oi</b>'); await page.getByRole('button', { name: 'Enviar observação' }).click(); await expect(page.locator('.say1 p')).toHaveText('<b>oi</b>'); await healthy(page); await page.locator('.strip').scrollIntoViewIfNeeded(); await shot(page, '37-demanda');
  await page.getByRole('button', { name: 'Ver como fica no Instagram' }).click(); await page.waitForTimeout(500); await expect(page.locator('.pi em')).toHaveText('1/2'); await page.locator('.pi').click({ position: { x: 250, y: 200 } }); await expect(page.locator('.pi em')).toHaveText('2/2'); await healthy(page); await shot(page, '38-carrossel');
  await page.getByRole('button', { name: 'Stories', exact: true }).click(); await page.getByRole('switch').click(); await page.waitForTimeout(600); await shot(page, '39-coberto'); await page.getByRole('button', { name: 'Perfil', exact: true }).click(); await page.waitForTimeout(600); await healthy(page); await shot(page, '40-perfil');
  await page.keyboard.press('Escape'); await expect(page.locator('dialog.full')).toHaveCount(0); await expect(page.locator('.strip')).toBeVisible();
});

test('pacote de comunicação entra no evento', async ({ page }) => {
  await enter(page, 'Caio'); await page.locator('.poster').nth(1).click(); await page.getByRole('button', { name: 'Demandas', exact: true }).click(); const before = await page.locator('.row').count(); await page.getByRole('button', { name: 'Pacote de comunicação' }).click();
  await healthy(page); await shot(page, '41-pacote'); const n = await page.locator('.kitl [aria-checked=true]:not(:disabled)').count(); await page.getByRole('button', { name: `Criar ${n} demandas` }).click(); await expect(page.locator('.row')).toHaveCount(before + n);
});

test('planilhas: criar, preencher, quadro, ordenar e exportar', async ({ page }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Planilhas', exact: true }).click(); await page.waitForTimeout(700); await healthy(page); await shot(page, '42-planilhas');
  await page.getByRole('button', { name: /Escala da Virada/ }).click(); await page.waitForTimeout(700); await healthy(page); await shot(page, '43-escala'); await page.locator('.tbw').evaluate(e => e.scrollTo(170, 0)); await page.waitForTimeout(300); await shot(page, '44-rolada');
  await page.getByLabel('Situação, Som').selectOption('Confirmado'); await page.getByRole('button', { name: 'Quadro' }).click(); await expect(page.locator('.board section').nth(1).locator('.bc')).toHaveCount(3); await healthy(page); await shot(page, '45-quadro'); await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: /Gastos do Congresso/ }).click(); await page.getByLabel('Nova linha').fill('Som extra'); await page.keyboard.press('Enter'); await page.getByLabel('Valor, Som extra').fill('1.000,50'); await page.keyboard.press('Enter'); await expect(page.locator('tfoot')).toContainText('Total 1.516'); await page.getByRole('checkbox', { name: 'Pago, Som extra' }).click(); await expect(page.locator('tfoot')).toContainText('2 de 4');
  await page.getByRole('button', { name: 'Valor', exact: true }).click(); await page.waitForTimeout(400); await healthy(page); await page.getByRole('button', { name: 'Ordenar ↓' }).click(); await expect(page.locator('tbody th').first()).toHaveText('Som extra'); await page.waitForTimeout(400); await shot(page, '46-gastos');
  await page.locator('tbody th button').first().click(); await page.waitForTimeout(500); await healthy(page); await shot(page, '47-linha'); await page.getByRole('button', { name: 'Fechar' }).click(); await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: 'Nova planilha' }).click(); await page.waitForTimeout(500); await healthy(page); await shot(page, '48-nova'); await page.getByRole('button', { name: 'Criar planilha' }).click(); await expect(page.locator('tbody tr')).toHaveCount(5);
  await page.getByRole('button', { name: 'Nova coluna' }).click(); await page.getByLabel('Nome da coluna').fill('Prioridade'); await page.getByRole('button', { name: 'Opções', exact: true }).click(); await page.getByLabel('Opções, separadas por vírgula').fill('Alta, Baixa'); await page.getByRole('button', { name: 'Criar coluna' }).click(); await expect(page.getByLabel('Prioridade, Tripé e luz')).toHaveCount(1); await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('button', { name: /Todas as demandas/ }).click(); await page.waitForTimeout(700); await healthy(page); await shot(page, '49-demandas'); await page.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: () => false }); }); const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exportar' }).click()]); expect(file.suggestedFilename()).toBe('Agenda ministerial.xlsx');
});

test('quem só acompanha vê as planilhas e não mexe', async ({ page }) => {
  await enter(page, 'Marta'); await page.getByRole('button', { name: 'Planilhas', exact: true }).click(); await expect(page.getByRole('button', { name: 'Nova planilha' })).toHaveCount(0); await page.getByRole('button', { name: /Escala da Virada/ }).click(); await expect(page.locator('main select, main input')).toHaveCount(0); await page.waitForTimeout(600); await healthy(page); await shot(page, '50-so-ver');
});

test('time: aprovar cadastro, montar, definir e ver quem não pode', async ({ page }) => {
  await enter(page, 'Caio'); await expect(page.getByRole('heading', { name: 'Querem entrar' })).toBeVisible(); await page.getByRole('button', { name: 'Escala', exact: true }).click(); await expect(page.locator('.sc', { hasText: 'Virada' })).toContainText('1 pessoa não pode'); await page.waitForTimeout(700); await healthy(page); await shot(page, '60-escala');
  await page.getByRole('button', { name: 'Time', exact: true }).click(); await healthy(page); await shot(page, '61-time'); await page.getByRole('button', { name: /tito@/ }).click(); await page.waitForTimeout(500); await healthy(page); await page.getByRole('button', { name: 'Aprovar' }).click(); await expect(page.getByRole('heading', { name: 'Cadastro novo' })).toBeVisible(); await page.locator('dialog').getByRole('button', { name: 'Mídia', exact: true }).click(); await page.waitForTimeout(300); await shot(page, '62-aprovar'); await page.getByRole('button', { name: 'Aprovar' }).click(); await expect(page.getByRole('heading', { name: 'Querem entrar' })).toHaveCount(0); await expect(page.locator('.who', { hasText: 'Tito' })).toContainText('Mídia');
  await page.getByRole('button', { name: 'Chamar para o time' }).click(); await page.waitForTimeout(500); await healthy(page); await shot(page, '63-chamar'); await page.getByRole('switch', { name: 'Cadastro aberto' }).click(); await expect(page.getByRole('button', { name: 'Mandar no grupo' })).toBeDisabled(); await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByLabel('Partes da escala').getByRole('button', { name: 'Eventos' }).click(); await page.getByRole('button', { name: /Virada/ }).click(); await expect(page.locator('.said1.no')).toHaveText('Não pode: Vou viajar'); await page.waitForTimeout(600); await healthy(page); await page.evaluate(() => scrollTo(0, 260)); await page.waitForTimeout(300); await shot(page, '64-respostas'); await page.getByRole('button', { name: 'Voltar', exact: true }).click();
  await page.getByRole('button', { name: /Acampamento/ }).click(); await expect(page.getByRole('button', { name: /Repetir a escala/ })).toBeVisible(); await page.getByRole('button', { name: 'Mídia', exact: true }).click(); await page.locator('.slot select').selectOption({ label: 'Tito' }); await page.getByRole('button', { name: 'Edição' }).click(); await page.getByRole('button', { name: 'Carrossel' }).click(); await page.getByLabel('Chegar às').fill('17:00'); await expect(page.getByText('a chegada está depois')).toHaveCount(1); await page.getByLabel('Chegar às').fill('07:00'); await expect(page.getByText('a chegada está depois')).toHaveCount(0); await healthy(page); await shot(page, '65-montar');
  await page.getByRole('button', { name: 'Definir escala' }).click(); await expect(page.getByRole('button', { name: 'Avisar no grupo' })).toBeVisible(); await page.getByRole('button', { name: 'Voltar', exact: true }).click(); await expect(page.locator('.sc', { hasText: 'Acampamento' })).toContainText('Definida'); await page.getByRole('button', { name: /Acampamento/ }).click(); await page.getByRole('button', { name: /Tirar vaga/ }).click(); await expect(page.getByRole('button', { name: 'Avisar no grupo' })).toHaveCount(0); await expect(page.locator('.bar .flag')).toHaveText('Rascunho');
});

test('time vê só a própria escala, confirma e muda de ideia', async ({ page }) => {
  await page.getByRole('button', { name: 'Começar' }).click(); await page.getByRole('button', { name: /Nina/ }).click(); await page.getByRole('button', { name: 'Continuar' }).click(); await expect(page.locator('.duty')).toHaveCount(1); await expect(page.locator('.duty')).toContainText('Captação'); await page.waitForTimeout(1100); await healthy(page); await shot(page, '66-minha');
  await page.getByRole('button', { name: 'Confirmo' }).click(); await expect(page.getByRole('heading', { name: 'Presença confirmada' })).toBeVisible(); await expect(page.getByRole('link', { name: 'Google Agenda' })).toHaveAttribute('href', /dates=\d{8}T180000/); await healthy(page); await shot(page, '73-agenda'); const [cal] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Agenda do/ }).click()]); expect(cal.suggestedFilename()).toBe('escala.ics'); await page.locator('dialog').getByRole('button', { name: 'Ligar avisos' }).click(); await expect(page.locator('.notify')).toHaveCount(0); await page.getByRole('button', { name: 'Fechar' }).click(); await expect(page.locator('.pres')).toContainText('Você confirmou'); await page.evaluate(() => scrollTo(0, 9999)); await page.waitForTimeout(400); await healthy(page); await shot(page, '67-confirmou'); await page.getByRole('button', { name: 'Mudar' }).click(); await page.getByRole('button', { name: 'Não posso' }).click(); await page.getByRole('button', { name: 'Não posso' }).click(); await expect(page.locator('.pres')).toContainText('não pode');
  await page.locator('.duty .top').click(); await expect(page.locator('.with')).toContainText('Davi'); await healthy(page); await shot(page, '68-todos'); await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Agenda', exact: true }).click(); await page.waitForTimeout(700); await healthy(page); await expect(page.locator('.yr').first()).toContainText('Fotografia'); await shot(page, '69-ano'); await page.getByRole('button', { name: 'Você', exact: true }).click(); await healthy(page); await expect(page.getByRole('button', { name: 'Planilhas' })).toHaveCount(0);
});

test('demanda avulsa com material, e evento sem foto', async ({ page }) => {
  await enter(page, 'Caio'); await page.getByRole('button', { name: 'Nova demanda' }).click(); await page.getByRole('button', { name: 'Avulsa' }).click(); await expect(page.locator('dialog .chips button')).toHaveCount(2); await page.getByLabel('O que precisa?').fill('Vídeo do líder'); await page.getByRole('button', { name: 'Vídeo', exact: true }).click(); await page.getByLabel('Para quando').fill('2026-12-26'); await page.getByLabel('Quem aprova').selectOption({ label: 'Helena' }); await page.getByLabel('Link do material no Drive').fill('drive.google.com/drive/folders/abc'); await page.waitForTimeout(400); await healthy(page); await shot(page, '70-avulsa'); await page.getByRole('button', { name: 'Criar demanda' }).click();
  await page.locator('.row', { hasText: 'Vídeo do líder' }).locator('.main').click(); await expect(page.getByRole('link', { name: 'Abrir o material no Drive' })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/abc'); await expect(page.locator('dialog').getByRole('button', { name: 'Pronto', exact: true })).toBeDisabled(); await healthy(page); await shot(page, '71-avulsa'); await page.locator('dialog').getByRole('button', { name: 'Para aprovar' }).click(); await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Agenda', exact: true }).click(); await page.getByRole('button', { name: 'Lista' }).click(); await page.getByRole('button', { name: 'Avulsas' }).click(); await expect(page.locator('.row')).toHaveCount(2); await page.getByRole('button', { name: 'Início', exact: true }).click();
  await page.getByRole('button', { name: 'Criar evento' }).click(); await page.getByLabel('Nome do evento').fill('Culto comum'); await page.getByLabel('Dia', { exact: true }).fill('2027-03-06'); await page.getByRole('button', { name: 'Sem posts' }).click(); await page.getByRole('button', { name: 'Colocar em cartaz' }).click(); await expect(page.getByRole('heading', { level: 1, name: 'Culto comum' })).toBeVisible(); await page.waitForTimeout(900); await shot(page, '72-sem-foto');
  await page.getByRole('button', { name: 'Voltar' }).click(); await page.getByRole('button', { name: 'Você', exact: true }).click(); await page.getByRole('button', { name: /Helena/ }).last().click(); await expect(page.locator('.ask', { hasText: 'Vídeo do líder' })).toBeVisible();
});

test('página da agenda, aberta pelo app instalado, funciona sem login', async ({ page }) => {
  await page.goto('/#agenda=' + encodeURIComponent(JSON.stringify({ id: 'e', title: 'Escala: <b>Culto</b>', date: '2026-12-31', time: '13:00', place: 'Sede', text: 'Captação' }))); await page.reload(); await expect(page.getByText('Escala: <b>Culto</b>')).toBeVisible(); await healthy(page); await shot(page, '74-pagina-agenda'); const [f] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Colocar na agenda' }).click()]); expect(f.suggestedFilename()).toBe('escala.ics');
});
