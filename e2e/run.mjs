// Teste ponta a ponta (Playwright) contra a build de produção, com BrasilAPI simulada.
// Uso: npm run build && node e2e/run.mjs   (requer PostgreSQL acessível em E2E_ADMIN_DB_URL)
import http from 'node:http';
import { spawn, execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const PORT = 3100, FAKE = 45992;
const DB = process.env.E2E_DATABASE_URL ?? 'postgresql://postgres@localhost:5433/prax_e2e';
const ADMIN_DB = process.env.E2E_ADMIN_DB_URL ?? 'postgresql://postgres@localhost:5433/postgres';
const SHOTS = process.env.E2E_SHOTS ?? 'e2e/screenshots';
mkdirSync(SHOTS, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + extra}`); };

function digit(base) { let w = 2, s = 0; for (let i = base.length - 1; i >= 0; i--) { s += (base.charCodeAt(i) - 48) * w; w = w === 9 ? 2 : w + 1; } const r = s % 11; return r < 2 ? 0 : 11 - r; }
const cnpj = (b) => { const d1 = digit(b); return `${b}${d1}${digit(b + d1)}`; };
const daysAgo = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() - n - 1); return d.toISOString().slice(0, 10); }; // margem p/ fuso
const C = { ok: cnpj('E2E000000001'), novo: cnpj('E2E000000002'), susp: cnpj('E2E000000003'), off: cnpj('E2E000000004') };
const fakeData = {
  [C.ok]: { days: 90, sit: 'ATIVA', name: 'Mercado Central E2E' },
  [C.novo]: { days: 10, sit: 'ATIVA', name: 'Bar Novo E2E' },
  [C.susp]: { days: 900, sit: 'SUSPENSA', name: 'Distribuidora Suspensa E2E' },
};

const fake = http.createServer((req, res) => {
  const send = (s, b) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(b)); };
  const m = req.url.match(/^\/api\/cnpj\/v1\/(\w+)$/);
  if (m) {
    const f = fakeData[m[1]];
    if (!f) return send(m[1] === C.off ? 503 : 404, { message: 'x' });
    return send(200, { razao_social: f.name.toUpperCase() + ' LTDA', nome_fantasia: f.name, data_inicio_atividade: daysAgo(f.days), descricao_situacao_cadastral: f.sit,
      situacao_cadastral: f.sit === 'ATIVA' ? 2 : 3, logradouro: 'RUA DAS FLORES', numero: '123', complemento: 'LOJA 1', bairro: 'CENTRO', municipio: 'CAMPINAS', uf: 'SP', cep: '13010000' });
  }
  if (req.url === '/api/cep/v2/13010000') return send(200, { cep: '13010000', state: 'SP', city: 'Campinas', neighborhood: 'Centro', street: 'Rua das Flores' });
  send(404, { message: 'nf' });
});

const sh = (c) => execSync(c, { stdio: 'pipe' }).toString();
sh(`psql "${ADMIN_DB}" -c "DROP DATABASE IF EXISTS prax_e2e" -c "CREATE DATABASE prax_e2e"`);
await new Promise((r) => fake.listen(FAKE, '127.0.0.1', r));
const server = spawn('node', ['server/dist/index.js'], {
  env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), DATABASE_URL: DB, SESSION_SECRET: 'e'.repeat(48), BRASILAPI_BASE_URL: `http://127.0.0.1:${FAKE}`,
    ADMIN_BOOTSTRAP_EMAIL: 'admin@prax-e2e.com', ADMIN_BOOTSTRAP_PASSWORD: 'senha-e2e-segura-1' }, stdio: ['ignore', 'pipe', 'pipe'],
});
server.stderr.on('data', (d) => process.stderr.write(d));
const BASE = `http://127.0.0.1:${PORT}`;
for (let i = 0; i < 50; i++) { try { if ((await fetch(`${BASE}/api/health`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 200)); }

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const pageErrors = [];
page.on('pageerror', (e) => pageErrors.push(e.message));
page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) pageErrors.push(m.text()); });

async function fillWizard(page, { cnpjValue, name, expectPrefill }) {
  await page.getByTestId('hero-cta').click();
  await page.getByPlaceholder('00.000.000/0000-00').fill(cnpjValue);
  if (expectPrefill) await page.waitForFunction((n) => document.querySelector('input[autocomplete="organization"]')?.value === n, expectPrefill);
  else await page.getByText('Preencha os dados manualmente').waitFor();
  if (!expectPrefill) { await page.getByPlaceholder('00000-000').fill('13010000'); await page.getByText('Endereço localizado').waitFor(); await page.locator('input[autocomplete="organization"]').fill(name); }
  await page.getByRole('button', { name: /Continuar/ }).click();
  // etapa 2
  await page.getByText('Estabelecimento').first().waitFor();
  await page.locator('input[type=email]').fill('contato@e2e.com.br');
  await page.locator('input[autocomplete="tel-national"]').fill('19987654321');
  await page.getByLabel('Sim, já está aberto').check();
  const number = page.locator('label:has-text("Número") input'); if (!(await number.inputValue())) await number.fill('123');
  await page.getByRole('button', { name: /Continuar/ }).click();
  // etapa 3
  await page.locator('select').first().selectOption('20k_50k');
  await page.locator('label:has-text("Horário de funcionamento") input').fill('Seg a Sáb, 8h às 20h');
  await page.getByRole('button', { name: /Continuar/ }).click();
  // etapa 4
  await page.getByTestId('equipment-options').waitFor();
}

try {
  // ---------- Home (desktop) ----------
  await page.goto(BASE);
  await page.waitForSelector('[data-testid=catalog] li');
  check('Home: catálogo carregado do PostgreSQL (11 itens em 4 grupos)', (await page.locator('[data-testid=catalog] li').count()) === 11);
  check('Home: título e botão principal', (await page.locator('h1').innerText()).toUpperCase().includes('IMPULSIONAR'));
  check('Home: fontes corporativas carregadas', await page.evaluate(() => document.fonts.check('16px "Manrope Variable"') && document.fonts.check('16px "Inter Variable"')));
  await page.screenshot({ path: `${SHOTS}/01-home-desktop.png` });
  await page.locator('#equipamentos').scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/02-catalogo-desktop.png` });

  check('Catálogo: nenhum card sem imagem ("Fotografia em breve")', (await page.getByText('Fotografia em breve').count()) === 0);
  if (process.env.E2E_EXPECT_WEBP) {
    const src = await page.locator('[data-testid=catalog] img[alt="Cooler"]').getAttribute('src');
    check('Catálogo: fotografia .webp do repositório tem prioridade sobre o fallback', src === `/images/equipment/${process.env.E2E_EXPECT_WEBP}.webp`, String(src));
  }
  // ---------- Catálogo: seleção direto nos cards ----------
  await page.getByTestId(/^card-select-/).nth(0).click(); await page.getByTestId(/^card-select-/).nth(4).click();
  check('Catálogo: barra de seleção mostra a contagem', (await page.getByTestId('selection-bar').innerText()).includes('2'));
  await page.screenshot({ path: `${SHOTS}/02b-selecao-barra.png` });
  await page.getByTestId('selection-cta').click();
  await page.getByPlaceholder('00.000.000/0000-00').fill(C.ok);
  await page.waitForFunction((n) => document.querySelector('input[autocomplete="organization"]')?.value === n, 'Mercado Central E2E');
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: /Continuar/ }).click().catch(() => {});
  await page.locator('input[type=email]').fill('a@b.com.br'); await page.locator('input[autocomplete="tel-national"]').fill('19987654321'); await page.getByLabel('Sim, já está aberto').check();
  const n0 = page.locator('label:has-text("Número") input'); if (!(await n0.inputValue())) await n0.fill('1');
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.locator('select').first().selectOption('20k_50k'); await page.locator('label:has-text("Horário de funcionamento") input').fill('Seg a Sáb 8h às 20h');
  await page.getByRole('button', { name: /Continuar/ }).click();
  await page.getByTestId('equipment-options').waitFor();
  check('Catálogo: itens escolhidos na vitrine chegam pré-selecionados no formulário', (await page.locator('[data-testid=selection-summary] li').count()) === 2);
  await page.keyboard.press('Escape'); await page.reload(); await page.waitForSelector('[data-testid=catalog] li');

  // ---------- Digitação real: o foco não pode sair do campo a cada tecla ----------
  await page.getByTestId('hero-cta').click();
  await page.getByPlaceholder('00.000.000/0000-00').fill(C.ok);
  await page.waitForFunction((n) => document.querySelector('input[autocomplete="organization"]')?.value === n, 'Mercado Central E2E');
  await page.getByRole('button', { name: /Continuar/ }).click();
  const em = page.locator('input[type=email]'); await em.click(); await em.pressSequentially('contato@mercado.com.br', { delay: 25 });
  check('Digitação contínua no e-mail (foco mantido)', (await em.inputValue()) === 'contato@mercado.com.br', await em.inputValue());
  const ph = page.locator('input[autocomplete="tel-national"]'); await ph.click(); await ph.pressSequentially('19987654321', { delay: 25 });
  check('Digitação contínua no celular com máscara', (await ph.inputValue()) === '(19) 98765-4321', await ph.inputValue());
  const num = page.locator('label:has-text("Número") input'); await num.fill(''); await num.click(); await num.pressSequentially('1234', { delay: 25 });
  check('Digitação contínua em campo de texto', (await num.inputValue()) === '1234');
  await page.keyboard.press('Escape');
  await page.reload(); await page.waitForSelector('[data-testid=catalog] li');

  // ---------- Wizard: validação, voltar sem perder dados ----------
  await page.getByTestId('hero-cta').click();
  await page.getByRole('button', { name: /Continuar/ }).click();
  check('Wizard: bloqueia avanço sem dados válidos', await page.getByText('Informe um CNPJ válido.').isVisible());
  await page.getByPlaceholder('00.000.000/0000-00').fill('11.222.333/0001-82');
  check('Wizard: rejeita CNPJ com dígito errado', !(await page.getByText('Dados localizados').isVisible().catch(() => false)));
  await page.getByPlaceholder('00.000.000/0000-00').fill(C.ok);
  await page.waitForFunction((n) => document.querySelector('input[autocomplete="organization"]')?.value === n, 'Mercado Central E2E');
  check('Wizard: CNPJ preenche nome e endereço automaticamente', (await page.getByPlaceholder('00000-000').inputValue()) === '13010-000');
  await page.screenshot({ path: `${SHOTS}/03-wizard-etapa1.png` });
  await page.getByRole('button', { name: /Continuar/ }).click();
  check('Wizard: endereço do CNPJ preenchido na etapa 2', (await page.locator('input[autocomplete="address-line1"]').inputValue()) === 'RUA DAS FLORES');
  await page.screenshot({ path: `${SHOTS}/04-wizard-etapa2.png` });
  await page.getByRole('button', { name: /Voltar/ }).click();
  check('Wizard: voltar mantém os dados', (await page.locator('input[autocomplete="organization"]').inputValue()) === 'Mercado Central E2E');
  await page.keyboard.press('Escape');

  // ---------- Cadastro aprovado automaticamente (90 dias, ATIVA) ----------
  await page.reload(); await page.waitForSelector('[data-testid=catalog] li');
  await fillWizard(page, { cnpjValue: C.ok, expectPrefill: 'Mercado Central E2E' });
  await page.getByTestId('submit-registration').click();
  check('Wizard: exige consentimento', await page.getByText('É necessário aceitar a Política de Privacidade').first().isVisible());
  await page.getByTestId(/^eq-/).nth(0).click(); await page.getByTestId(/^eq-/).nth(2).click(); await page.getByTestId(/^eq-/).nth(5).click();
  check('Wizard: seleção múltipla e resumo', (await page.locator('[data-testid=selection-summary] li').count()) === 3);
  await page.locator('input[type=checkbox]').last().check();
  await page.screenshot({ path: `${SHOTS}/05-wizard-etapa4.png` });
  await page.getByTestId('submit-registration').click();
  await page.getByTestId('result-approved_automatic').waitFor();
  const protoOk = await page.getByTestId('protocol').innerText();
  check('Resultado: aprovado automaticamente com protocolo', /^PRX-\d{8}-[A-Z0-9]{6}$/.test(protoOk), protoOk);
  check('Resultado: sem link configurado, não exibe botão de download', (await page.getByTestId('download-app').count()) === 0);
  await page.screenshot({ path: `${SHOTS}/06-resultado-aprovado.png` });
  await page.getByRole('button', { name: 'Fechar' }).click();

  // ---------- Pendente (10 dias) ----------
  await fillWizard(page, { cnpjValue: C.novo, expectPrefill: 'Bar Novo E2E' });
  await page.getByTestId(/^eq-/).nth(1).click(); await page.locator('input[type=checkbox]').last().check();
  await page.getByTestId('submit-registration').click();
  await page.getByTestId('result-pending_manual_review').waitFor();
  const protoPend = await page.getByTestId('protocol').innerText();
  check('Resultado: CNPJ com 10 dias vai para análise (sem aprovação falsa)', (await page.getByText('Cadastro aprovado').count()) === 0);
  await page.screenshot({ path: `${SHOTS}/07-resultado-analise.png` });
  await page.getByRole('button', { name: 'Fechar' }).click();

  // ---------- Falha da BrasilAPI: preenchimento manual ----------
  await fillWizard(page, { cnpjValue: C.off, name: 'Padaria Offline E2E' });
  await page.getByTestId(/^eq-/).nth(3).click(); await page.locator('input[type=checkbox]').last().check();
  await page.getByTestId('submit-registration').click();
  await page.getByTestId('result-pending_manual_review').waitFor();
  check('Falha da BrasilAPI: cadastro manual segue para análise', true);
  await page.getByRole('button', { name: 'Fechar' }).click();

  // ---------- Acompanhamento público ----------
  await page.goto(`${BASE}/acompanhar`);
  await page.getByPlaceholder('PRX-AAAAMMDD-XXXXXX').fill(protoPend);
  await page.getByRole('button', { name: 'Consultar' }).click();
  await page.getByTestId('result-pending_manual_review').waitFor();
  check('Acompanhar: protocolo retorna status', true);

  // ---------- Admin ----------
  await page.goto(`${BASE}/admin`);
  await page.waitForURL('**/admin/login');
  check('Admin: redireciona para login sem sessão', true);
  await page.getByLabel('E-mail').fill('admin@prax-e2e.com'); await page.getByLabel('Senha').fill('errada');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByText('E-mail ou senha inválidos.').waitFor();
  check('Admin: senha incorreta é recusada', true);
  await page.screenshot({ path: `${SHOTS}/08-admin-login.png` });
  await page.getByLabel('Senha').fill('senha-e2e-segura-1'); await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByTestId('kpis').waitFor();
  const kpis = await page.getByTestId('kpis').innerText();
  check('Admin: dashboard com indicadores reais (3 cadastros)', /Total de cadastros\s*3/i.test(kpis.replace(/\n+/g, ' ')), kpis.replace(/\n+/g, ' '));
  await page.screenshot({ path: `${SHOTS}/09-admin-dashboard.png` });

  // cadastros
  await page.getByRole('link', { name: 'Cadastros', exact: true }).click();
  await page.getByTestId('registrations-table').locator('tbody tr').first().waitFor();
  check('Admin: tabela lista os 3 cadastros', (await page.getByTestId('registrations-table').locator('tbody tr').count()) === 3);
  await page.getByLabel('Filtrar por status').selectOption('pending_manual_review');
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=registrations-table] tbody tr').length === 2);
  check('Admin: filtro por status', true);
  await page.getByPlaceholder(/Buscar por protocolo/).fill(protoPend);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=registrations-table] tbody tr').length === 1);
  check('Admin: busca por protocolo', true);
  await page.screenshot({ path: `${SHOTS}/10-admin-cadastros.png` });
  await page.getByRole('link', { name: /Ver cadastro/ }).click();
  await page.getByTestId('approve').waitFor();
  check('Admin: aprovar exige justificativa', await page.getByTestId('approve').isDisabled());
  await page.locator('#just').fill('Documentação conferida pelo comercial.');
  await page.screenshot({ path: `${SHOTS}/11-admin-detalhe.png` });
  await page.getByTestId('approve').click();
  await page.getByText('Aprovado manualmente').first().waitFor();
  check('Admin: aprovação manual registrada no histórico', (await page.getByTestId('history').innerText()).includes('Documentação conferida'));

  // configurações: link da Play Store
  await page.getByRole('link', { name: 'Configurações', exact: true }).click();
  await page.getByTestId('app-url').fill('http://play.google.com/store/apps/details?id=x');
  await page.getByTestId('app-enabled').check(); await page.getByTestId('save-settings').click();
  await page.getByText('use somente HTTPS').waitFor();
  check('Admin: link HTTP é rejeitado', true);
  await page.getByTestId('app-url').fill('https://play.google.com/store/apps/details?id=com.prax.app');
  await page.getByTestId('save-settings').click();
  await page.getByText('Configurações salvas').waitFor();
  await page.screenshot({ path: `${SHOTS}/12-admin-config.png` });

  // equipamentos: criar com imagem
  await page.getByRole('link', { name: 'Equipamentos', exact: true }).click();
  await page.getByTestId('new-equipment').click();
  await page.getByLabel('Nome').fill('Freezer Horizontal E2E');
  await page.getByLabel('Descrição').fill('Freezer horizontal para conservação.');
  await page.getByLabel('Categoria').selectOption('cooler');
  await page.getByTestId('image-input').setInputFiles('client/public/images/favicon.svg'.replace('.svg', '.svg'));
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByText('Envie uma imagem PNG, JPG ou WebP.').waitFor();
  check('Admin: SVG enviado como imagem é recusado (só PNG/JPG/WebP)', true);
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  await page.getByTestId('image-input').setInputFiles({ name: 'f.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByText('Freezer Horizontal E2E').waitFor();
  await page.screenshot({ path: `${SHOTS}/13-admin-equipamentos.png` });

  // reflexo no site público + botão de download sem novo deploy
  await page.goto(BASE); await page.waitForSelector('[data-testid=catalog] li');
  check('Público: novo equipamento aparece no site automaticamente', (await page.locator('[data-testid=catalog]').innerText()).includes('Freezer Horizontal E2E'));
  const imgOk = await page.evaluate(async () => { const im = document.querySelector('[data-testid=catalog] img[alt="Freezer Horizontal E2E"]'); await im.decode().catch(() => 0); return im.naturalWidth > 0; });
  check('Público: imagem enviada é servida pelo backend', imgOk);

  // aprovado novamente agora com link configurado
  await page.goto(`${BASE}/acompanhar`);
  const approvedProto = protoOk;
  await page.getByPlaceholder('PRX-AAAAMMDD-XXXXXX').fill(approvedProto);
  await page.getByRole('button', { name: 'Consultar' }).click();
  await page.getByTestId('result-approved_automatic').waitFor();
  const href = await page.getByTestId('download-app').getAttribute('href');
  check('Download: botão aparece só após configurar o link no painel (HTTPS Play Store)', href === 'https://play.google.com/store/apps/details?id=com.prax.app', String(href));
  check('Download: abre em nova aba com rel seguro', (await page.getByTestId('download-app').getAttribute('rel')) === 'noopener noreferrer');

  // ---------- Mobile ----------
  const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const m = await mctx.newPage();
  await m.goto(BASE); await m.waitForSelector('[data-testid=catalog] li');
  const overflow = await m.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check('Mobile: sem rolagem horizontal na home', overflow <= 1, `overflow=${overflow}`);
  await m.screenshot({ path: `${SHOTS}/14-home-mobile.png` });
  await m.getByRole('button', { name: 'Abrir menu' }).click();
  await m.screenshot({ path: `${SHOTS}/15-menu-mobile.png` });
  await m.getByRole('button', { name: 'Solicitar comodato' }).last().click();
  await m.getByPlaceholder('00.000.000/0000-00').waitFor();
  const wOverflow = await m.evaluate(() => { const d = document.querySelector('[role=dialog]'); return d.scrollWidth - d.clientWidth; });
  check('Mobile: wizard sem rolagem horizontal', wOverflow <= 1, `overflow=${wOverflow}`);
  await m.screenshot({ path: `${SHOTS}/16-wizard-mobile.png` });
  await mctx.close();

  check('Sem erros de JavaScript no navegador', pageErrors.length === 0, pageErrors.join(' | '));
} catch (err) {
  check(`Exceção durante o fluxo: ${err.message.split('\n')[0]}`, false, err.message);
  await page.screenshot({ path: `${SHOTS}/zz-falha.png` }).catch(() => {});
} finally {
  await browser.close(); server.kill('SIGTERM'); fake.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} verificações E2E passaram`);
  process.exit(failed ? 1 : 0);
}
