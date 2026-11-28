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
const C = { ok: cnpj('E2E000000001'), novo: cnpj('E2E000000002'), susp: cnpj('E2E000000003'), off: cnpj('E2E000000004'), mob: cnpj('E2E000000005'), trk: cnpj('E2E000000006') };
const fakeData = {
  [C.ok]: { days: 90, sit: 'ATIVA', name: 'Mercado Central E2E' },
  [C.novo]: { days: 10, sit: 'ATIVA', name: 'Bar Novo E2E' },
  [C.susp]: { days: 900, sit: 'SUSPENSA', name: 'Distribuidora Suspensa E2E' },
  [C.mob]: { days: 120, sit: 'ATIVA', name: 'Conveniência Mobile E2E' },
  [C.trk]: { days: 100, sit: 'ATIVA', name: 'Mercado Pixel E2E' },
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
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(() => { window.__PRAX_ANALYSIS_SECONDS = 1; });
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
  check('Home: catálogo carregado do PostgreSQL (12 itens)', (await page.locator('[data-testid=catalog] li').count()) === 12);
  check('Home: título e botão principal', (await page.locator('h1').innerText()).toUpperCase().includes('MOVIMENTAM'));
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
  await page.getByTestId('registrations-cards').locator('li').first().waitFor();
  check('Admin: lista mostra os 3 cadastros', (await page.getByTestId('registrations-cards').locator('li').count()) === 3);
  await page.getByRole('group', { name: 'Filtrar por status' }).getByRole('button', { name: 'Aguardando análise' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=registrations-cards] li').length === 2);
  check('Admin: filtro por status', true);
  await page.getByPlaceholder(/Protocolo, CNPJ/).fill(protoPend);
  await page.waitForFunction(() => document.querySelectorAll('[data-testid=registrations-cards] li').length === 1);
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
  await page.getByTestId('app-url').fill('https://downloads.prax-e2e.com/app/prax.apk');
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
  check('Download: botão aparece só após configurar o link no painel (APK em domínio próprio)', href === 'https://downloads.prax-e2e.com/app/prax.apk', String(href));
  check('Download: aviso de instalação de APK é exibido', await page.getByTestId('apk-hint').isVisible());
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
  const wOverflow = await m.evaluate(() => { const d = document.querySelector('[role=dialog][aria-modal=true]'); return d.scrollWidth - d.clientWidth; });
  check('Mobile: wizard sem rolagem horizontal', wOverflow <= 1, `overflow=${wOverflow}`);
  await m.screenshot({ path: `${SHOTS}/16-wizard-mobile.png` });
  await mctx.close();

  // ---------- Pixels de anúncios (Meta / TikTok) ----------
  await page.goto(`${BASE}/admin/pixels`);
  await page.getByTestId('meta-pixel-id').waitFor();
  const nTriggers = await page.locator('[data-testid^="trigger-"][data-testid$="-enabled"]').count();
  check(`Pixels: painel lista todos os gatilhos de botões/etapas (${nTriggers})`, nTriggers >= 25, String(nTriggers));
  await page.getByTestId('meta-pixel-id').fill('abc');
  await page.getByTestId('meta-enabled').check(); await page.getByTestId('save-tracking').click();
  await page.getByTestId('tracking-msg').waitFor();
  check('Pixels: ID inválido da Meta é rejeitado', /inválido/.test(await page.getByTestId('tracking-msg').innerText()));
  // código base completo colado (com extras e um trecho estranho que NÃO pode ser executado)
  const metaCode = `<!-- Meta Pixel Code -->\n<script>\n!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');\nfbq('init', '123456789012345');\nfbq('track', 'PageView');\nfbq('track', 'ViewContent');\nwindow.__SNIPPET_RAN = true;\nfetch('https://evil.example.com/x');\n</script>\n<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=123456789012345&ev=PageView&noscript=1"/></noscript>\n<!-- End Meta Pixel Code -->`;
  await page.getByTestId('meta-code').fill(metaCode);
  check('Pixels: código da Meta colado → ID detectado e preenchido sozinho', (await page.getByTestId('meta-code-status').innerText()).includes('123456789012345') && (await page.getByTestId('meta-pixel-id').inputValue()) === '123456789012345' && await page.getByTestId('meta-pixel-id').evaluate((e) => e.readOnly));
  await page.getByTestId('tiktok-code').fill('qualquer texto sem o código do pixel');
  check('Pixels: código inválido do TikTok mostra erro na hora', /Não encontrei o ID/.test(await page.getByTestId('tiktok-code-status').innerText()));
  await page.getByTestId('tiktok-code').fill(`<script>\n!function (w, d, t) { w.TiktokAnalyticsObject=t; var ttq=w[t]=w[t]||[]; ttq.load=function(e,n){ var r="https://analytics.tiktok.com/i18n/pixel/events.js"; };\n  ttq.load('C1234567890ABCDEFGHI');\n  ttq.page();\n}(window, document, 'ttq');\n</script>`);
  check('Pixels: código do TikTok colado → ID detectado', (await page.getByTestId('tiktok-code-status').innerText()).includes('C1234567890ABCDEFGHI'));
  await page.getByTestId('tiktok-enabled').check();
  await page.getByTestId('apply-suggestion').click();
  for (const k of ['cta_hero', 'form_open', 'form_step1_next', 'product_select', 'form_submit_click']) await page.getByTestId(`trigger-${k}-enabled`).check();
  await page.getByTestId('trigger-form_open-meta').selectOption('__custom__');
  await page.getByTestId('trigger-form_open-meta-custom').fill('AbriuFormulario');
  await page.getByTestId('trigger-form_open-tiktok').selectOption('');
  await page.screenshot({ path: `${SHOTS}/40-admin-pixels.png`, fullPage: true });
  await page.getByTestId('save-tracking').click();
  await page.waitForFunction(() => /Configuração salva/.test(document.querySelector('[data-testid=tracking-msg]')?.textContent ?? ''));
  check('Pixels: configuração salva pelo painel', true);
  const warnTxt = await page.getByTestId('tracking-warnings').innerText();
  check('Pixels: avisa sobre eventos extras e endereço estranho no código colado', /ViewContent/.test(warnTxt) && /evil\.example\.com/.test(warnTxt), warnTxt);
  await page.reload(); await page.getByTestId('meta-pixel-id').waitFor();
  check('Pixels: configuração persiste após recarregar', (await page.getByTestId('meta-code').inputValue()) === metaCode && (await page.getByTestId('meta-pixel-id').inputValue()) === '123456789012345' && await page.getByTestId('trigger-cta_hero-enabled').isChecked() && await page.getByTestId('trigger-form_open-meta-custom').inputValue() === 'AbriuFormulario' && !(await page.getByTestId('trigger-cta_final-enabled').isChecked()));
  check('Pixels: config pública só expõe gatilhos ativos', await (async () => { const t = (await (await fetch(`${BASE}/api/config/public`)).json()).tracking; return !!t && !!t.triggers.cta_hero && !t.triggers.cta_final && t.triggers.form_open.meta === 'AbriuFormulario' && !t.triggers.form_open.tiktok; })());

  // verificador que NÃO executa JavaScript (lê só o HTML entregue pelo servidor)
  {
    const raw = await (await fetch(BASE)).text(); const head = raw.slice(0, raw.indexOf('</head>'));
    check('Verificador sem JavaScript: o <head> do HTML já contém o código oficial do pixel da Meta', head.includes("fbq('init','123456789012345')") && head.includes('connect.facebook.net/en_US/fbevents.js'));
    check('Verificador sem JavaScript: o <head> do HTML já contém o código oficial do pixel do TikTok', head.includes("ttq.load('C1234567890ABCDEFGHI')") && head.includes('analytics.tiktok.com/i18n/pixel/events.js'));
    check('Segurança: o código do <head> é o gerado pelo servidor (não o texto colado) e usa nonce', !head.includes('evil.example.com') && !head.includes('__SNIPPET_RAN') && /<script nonce="[A-Za-z0-9+/=]+">/.test(head));
    const deep = await (await fetch(`${BASE}/privacidade`)).text();
    check('Verificador: o pixel está no HTML de qualquer página, não só da home', deep.includes("fbq('init','123456789012345')"));
  }
  const stubPixels = (c) => c.route(/connect\.facebook\.net|analytics\.tiktok\.com/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stub do pixel */' }));
  const fb = (pg) => pg.evaluate(() => (window.fbq?.queue ?? []).map((a) => Array.from(a)));
  const tt = (pg) => pg.evaluate(() => (window.ttq ?? []).filter((x) => Array.isArray(x)));
  // — o pixel precisa existir só com o HTML do servidor, mesmo que o JavaScript do site nem rode
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await stubPixels(c);
    await c.route(/\/assets\/.*\.js/, (r) => r.abort()); // bloqueia todo o JS do aplicativo
    const reqs = []; c.on('request', (r) => { if (/facebook|tiktok/.test(r.url())) reqs.push(r.url()); });
    const pg = await c.newPage(); await pg.goto(BASE); await pg.waitForTimeout(600);
    const q0 = await fb(pg); const t0 = await tt(pg);
    check('Verificador com JS do site bloqueado: a Meta é iniciada pelo <head> (init com o ID, em modo bloqueado)', (await pg.evaluate(() => typeof window.fbq)) === 'function' && q0.some((a) => a[0] === 'init' && a[1] === '123456789012345') && q0.some((a) => a[0] === 'consent' && a[1] === 'revoke') && reqs.some((u) => /fbevents\.js/.test(u)));
    check('Verificador com JS do site bloqueado: o TikTok é iniciado pelo <head> (sdkid correto)', t0.some((a) => a[0] === 'holdConsent') && reqs.some((u) => /sdkid=C1234567890ABCDEFGHI/.test(u)));
    await c.close();
  }
  // — visitante que RECUSA
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await stubPixels(c);
    const reqs = []; c.on('request', (r) => { if (/facebook|tiktok/.test(r.url())) reqs.push(r.url()); });
    const pg = await c.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.goto(BASE); await pg.getByTestId('consent-banner').waitFor();
    await pg.waitForTimeout(400);
    const qBefore = await pg.evaluate(() => (window.fbq?.queue ?? []).map((a) => Array.from(a)));
    check('Detecção: antes do aceite o pixel da Meta JÁ está carregado (detectável pelo Pixel Helper / Testar eventos)', (await pg.evaluate(() => typeof window.fbq)) === 'function' && qBefore.some((a) => a[0] === 'init' && a[1] === '123456789012345') && reqs.some((u) => /fbevents\.js/.test(u)));
    check('Sem duplicidade: o pixel da Meta é iniciado uma única vez (código do head + app)', qBefore.filter((a) => a[0] === 'init').length === 1);
    check('Detecção: antes do aceite o pixel do TikTok JÁ está carregado', reqs.some((u) => /analytics\.tiktok\.com\/i18n\/pixel\/events\.js\?sdkid=C1234567890ABCDEFGHI/.test(u)));
    check('Consentimento: carregado, mas BLOQUEADO — Meta revoga o consentimento antes do init e não envia PageView/eventos', qBefore.findIndex((a) => a[0] === 'consent' && a[1] === 'revoke') >= 0 && qBefore.findIndex((a) => a[0] === 'consent') < qBefore.findIndex((a) => a[0] === 'init') && !qBefore.some((a) => a[0] === 'track' || a[0] === 'trackCustom'));
    check('Consentimento: TikTok em espera (holdConsent) e sem eventos enviados', (await pg.evaluate(() => (window.ttq ?? []).filter((x) => Array.isArray(x)).some((a) => a[0] === 'holdConsent'))) && !(await pg.evaluate(() => (window.ttq ?? []).filter((x) => Array.isArray(x)).some((a) => a[0] === 'track'))));
    await pg.getByTestId('consent-deny').click(); await pg.getByTestId('hero-cta').click(); await pg.waitForTimeout(300);
    const qDeny = await pg.evaluate(() => (window.fbq?.queue ?? []).map((a) => Array.from(a)));
    check('Consentimento: ao recusar, nenhum evento é enviado (cliques e abertura do formulário ignorados)', !qDeny.some((a) => a[0] === 'track' || a[0] === 'trackCustom' || (a[0] === 'consent' && a[1] === 'grant')) && !(await pg.evaluate(() => (window.ttq ?? []).filter((x) => Array.isArray(x)).some((a) => a[0] === 'track' || a[0] === 'grantConsent'))));
    await pg.keyboard.press('Escape'); await pg.reload(); await pg.waitForSelector('[data-testid=catalog] li');
    check('Consentimento: a recusa fica salva (sem banner após recarregar)', (await pg.getByTestId('consent-banner').count()) === 0);
    await pg.getByRole('button', { name: 'Preferências de cookies' }).click();
    check('Consentimento: "Preferências de cookies" reabre a escolha', await pg.getByTestId('consent-banner').isVisible());
    await c.close();
  }
  // — visitante que ACEITA: fluxo completo com eventos
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await stubPixels(c);
    await c.addInitScript(() => { window.__PRAX_ANALYSIS_SECONDS = 1; });
    const pg = await c.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await pg.goto(BASE); await pg.getByTestId('consent-banner').waitFor();
    await pg.getByTestId('consent-accept').click(); await pg.waitForFunction(() => window.fbq && window.ttq);
    await pg.waitForFunction(() => (window.fbq.queue ?? []).some((a) => a[0] === 'consent' && a[1] === 'grant'));
    let q = await fb(pg);
    check('Sem duplicidade: um único PageView da Meta após o aceite', q.filter((a) => a[0] === 'track' && a[1] === 'PageView').length === 1);
    check('Consentimento: ao aceitar, Meta recebe grant e envia o PageView; TikTok libera (grantConsent)', q.findIndex((a) => a[0] === 'consent' && a[1] === 'grant') < q.findIndex((a) => a[0] === 'track' && a[1] === 'PageView') && (await tt(pg)).some((a) => a[0] === 'grantConsent'));
    check('Pixels: Meta inicializa com o ID configurado e envia PageView', q.some((a) => a[0] === 'init' && a[1] === '123456789012345') && q.some((a) => a[0] === 'track' && a[1] === 'PageView'));
    check('Pixels: TikTok inicializa e envia page', (await tt(pg)).some((a) => a[0] === 'page'));
    check('Segurança: o código colado NÃO é executado nem inserido no site', await pg.evaluate(() => window.__SNIPPET_RAN === undefined && ![...document.scripts].some((x) => x.textContent.includes('evil.example.com'))));
    check('Pixels: scripts oficiais solicitados (e permitidos pela CSP)', await pg.evaluate(() => [...document.scripts].some((s) => s.src.includes('connect.facebook.net/en_US/fbevents.js')) && [...document.scripts].some((s) => s.src.includes('analytics.tiktok.com/i18n/pixel/events.js?sdkid=C1234567890ABCDEFGHI'))));
    const countName = async (name) => (await fb(pg)).filter((a) => (a[0] === 'track' || a[0] === 'trackCustom') && a[2]?.content_name === name).length;
    await pg.getByTestId(/^card-select-/).first().click(); await pg.getByTestId(/^card-select-/).first().click(); await pg.getByTestId(/^card-select-/).first().click();
    check('Gatilho: "Selecionar" dispara só ao selecionar (2 seleções, 1 remoção = 2 eventos)', (await countName('product_select')) === 2, String(await countName('product_select')));
    await pg.getByTestId('final-cta').scrollIntoViewIfNeeded(); // gatilho desligado
    await pg.getByTestId('final-cta').click(); await pg.waitForTimeout(250);
    check('Gatilho desligado (cta_final) não dispara evento', (await countName('cta_final')) === 0);
    check('Gatilho ativo (form_open) usa o evento personalizado configurado', (await fb(pg)).some((a) => a[0] === 'trackCustom' && a[1] === 'AbriuFormulario'));
    check('Gatilho ativo na Meta e sem evento no TikTok (form_open) respeita a escolha', !(await tt(pg)).some((a) => a[0] === 'track' && a[2]?.content_name === 'form_open'));
    await pg.keyboard.press('Escape');
    await pg.getByTestId('hero-cta').click();
    check('Gatilho: botão do hero dispara Lead (Meta) e ClickButton (TikTok)', (await countName('cta_hero')) === 1 && (await tt(pg)).some((a) => a[0] === 'track' && a[1] === 'ClickButton' && a[2]?.content_name === 'cta_hero'));
    await pg.keyboard.press('Escape');
    await fillWizard(pg, { cnpjValue: C.trk, expectPrefill: 'Mercado Pixel E2E' });
    check('Gatilho: avanço da etapa 1 dispara só quando válido', (await countName('form_step1_next')) >= 1);
    await pg.locator('input[type=checkbox]').last().check();
    await pg.getByTestId('submit-registration').click();
    await pg.getByTestId('result-approved_automatic').waitFor({ timeout: 20000 });
    await pg.waitForTimeout(300);
    const submitClicks = await countName('form_submit_click'); const success = await countName('form_submit_success'); const approved = await countName('result_approved');
    check('Gatilho: "Finalizar cadastro" (clique) disparou 1x', submitClicks === 1, String(submitClicks));
    check('Conversão: cadastro enviado → Lead (Meta) e SubmitForm (TikTok)', success === 1 && (await fb(pg)).some((a) => a[1] === 'Lead' && a[2]?.content_name === 'form_submit_success') && (await tt(pg)).some((a) => a[1] === 'SubmitForm' && a[2]?.content_name === 'form_submit_success'));
    check('Conversão: aprovado → CompleteRegistration nas duas plataformas (1x)', approved === 1 && (await tt(pg)).some((a) => a[1] === 'CompleteRegistration' && a[2]?.content_name === 'result_approved'));
    const pop = pg.waitForEvent('popup', { timeout: 3000 }).catch(() => null);
    await pg.getByTestId('download-app').click(); await pop;
    check('Conversão: clique em "Baixar aplicativo" → Contact (Meta) e Download (TikTok)', (await fb(pg)).some((a) => a[1] === 'Contact' && a[2]?.content_name === 'download_app_click') && (await tt(pg)).some((a) => a[1] === 'Download' && a[2]?.content_name === 'download_app_click'));
    const piiLeak = JSON.stringify([await fb(pg), await tt(pg)]);
    check('Privacidade: eventos não carregam CNPJ, e-mail nem telefone', !/contato@|E2E0000|1998765|@e2e/.test(piiLeak));
    check('Pixels: sem erros de JavaScript/CSP', errs.length === 0, errs.join(' | '));
    await pg.reload(); await pg.waitForFunction(() => window.fbq);
    check('Consentimento: aceite fica salvo (pixels carregam direto após recarregar)', (await pg.getByTestId('consent-banner').count()) === 0);
    await c.close();
  }
  // — celular: banner não pode ficar atrás da barra inferior
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 760 }, isMobile: true, hasTouch: true }); await stubPixels(c);
    const pg = await c.newPage(); await pg.goto(BASE); await pg.getByTestId('consent-banner').waitFor(); await pg.waitForTimeout(500);
    const gap = await pg.evaluate(() => document.querySelector('[data-testid=bottom-nav]').getBoundingClientRect().top - document.querySelector('[data-testid=consent-banner]').getBoundingClientRect().bottom);
    check('Mobile: aviso de cookies fica acima da barra inferior', gap >= -1, String(gap));
    check('Mobile: aviso de cookies sem rolagem horizontal', (await pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1);
    await pg.screenshot({ path: `${SHOTS}/41-consentimento-mobile.png` });
    await c.close();
  }
  // — modo restrito ("só depois do aceite"): nada carrega antes
  await page.goto(`${BASE}/admin/pixels`); await page.getByTestId('consent-mode-after').waitFor();
  check('Pixels: painel explica como testar na Meta/TikTok', /clique em “Aceitar”|clique em "Aceitar"/i.test(await page.getByTestId('how-to-test').innerText()));
  await page.getByTestId('consent-mode-after').check(); await page.getByTestId('save-tracking').click();
  await page.waitForFunction(() => /Configuração salva/.test(document.querySelector('[data-testid=tracking-msg]')?.textContent ?? ''));
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await stubPixels(c);
    const reqs = []; c.on('request', (r) => { if (/facebook|tiktok/.test(r.url())) reqs.push(r.url()); });
    const pg = await c.newPage(); await pg.goto(BASE); await pg.getByTestId('consent-banner').waitFor(); await pg.waitForTimeout(400);
    check('Modo restrito: o HTML do servidor não traz nenhum código de pixel', !/fbq|ttq/.test(await (await fetch(BASE)).text()));
    check('Modo restrito: antes do aceite nada é carregado nem contatado', (await pg.evaluate(() => typeof window.fbq)) === 'undefined' && reqs.length === 0);
    await pg.getByTestId('consent-accept').click(); await pg.waitForFunction(() => window.fbq && window.ttq);
    const q2 = await fb(pg);
    check('Modo restrito: após o aceite carrega e envia o PageView', q2.some((a) => a[0] === 'track' && a[1] === 'PageView') && !q2.some((a) => a[0] === 'consent'));
    await c.close();
  }
  await page.getByTestId('consent-mode-hold').check(); await page.getByTestId('save-tracking').click();
  await page.waitForFunction(() => /Configuração salva/.test(document.querySelector('[data-testid=tracking-msg]')?.textContent ?? ''));

  // ---------- Matriz de larguras (mobile first) ----------
  const hOverflow = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const w of [320, 360, 375, 390, 430, 768, 1024, 1440]) {
    const mobile = w < 1024;
    const c = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, deviceScaleFactor: 1, isMobile: w < 768, hasTouch: w < 1024 });
    const pg = await c.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(BASE); await pg.waitForSelector('[data-testid=catalog] li');
    await pg.waitForTimeout(900);
    await pg.screenshot({ path: `${SHOTS}/22-hero-${w}.png` });
    check(`[${w}px] Home sem rolagem horizontal`, (await hOverflow(pg)) <= 1, `overflow=${await hOverflow(pg)}`);
    // percorre a página para disparar o carregamento sob demanda e as animações de entrada
    // visita cada imagem (dispara o carregamento sob demanda, como um usuário rolando) e espera todas terminarem
    await pg.evaluate(async () => { for (const im of [...document.images]) { im.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo({ top: 0, behavior: 'instant' }); });
    await pg.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(300);
    const imgs = await pg.evaluate(() => [...document.images].map((i) => ({ src: i.currentSrc || i.src, ok: i.complete && i.naturalWidth > 0, lazy: i.loading })));
    const broken = imgs.filter((i) => !i.ok).map((i) => i.src);
    check(`[${w}px] Todas as ${imgs.length} imagens carregam (sem quebradas)`, broken.length === 0, broken.join(', '));
    check(`[${w}px] Nenhum card "Fotografia em breve"`, (await pg.getByText('Fotografia em breve').count()) === 0);
    const small = await pg.evaluate(() => [...document.querySelectorAll('[data-testid=catalog-grid] > li')].map((l) => l.getBoundingClientRect().width).filter((x) => x < 150).length);
    check(`[${w}px] Cards do catálogo grandes (nenhum < 150px)`, small === 0);
    // cada foto do catálogo é diferente
    const uniq = await pg.evaluate(() => { const s = [...document.querySelectorAll('[data-testid=catalog-grid] img')].map((i) => i.getAttribute('src')); return new Set(s).size === s.length && s.length; });
    check(`[${w}px] Fotografia própria para cada equipamento (${uniq} únicas)`, uniq === (await pg.locator('[data-testid=catalog-grid] > li').count()));
    if (mobile) {
      const nav = pg.getByTestId('bottom-nav');
      check(`[${w}px] Barra inferior visível`, await nav.isVisible());
      // não sobrepõe o fim do conteúdo: rolar até o fim e conferir que o rodapé fica acima da barra
      for (let k = 0; k < 3; k++) { await pg.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await pg.waitForTimeout(400); }
      const gap = await pg.evaluate(() => { const nb = document.querySelector('[data-testid=bottom-nav]').getBoundingClientRect(); const cp = [...document.querySelectorAll('footer div')].pop().getBoundingClientRect(); return nb.top - cp.bottom; });
      check(`[${w}px] Barra inferior não cobre o fim da página`, gap >= -2, `gap=${gap}`);
      await pg.evaluate(() => window.scrollTo(0, 0));
      // menu lateral
      await pg.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await pg.getByTestId('menu-open').click(); await pg.waitForTimeout(600);
      check(`[${w}px] Menu lateral abre`, await pg.locator('#mobile-menu').isVisible());
      check(`[${w}px] Menu aberto sem rolagem horizontal`, (await hOverflow(pg)) <= 1);
      if (w === 390) await pg.screenshot({ path: `${SHOTS}/20-menu-aberto-${w}.png` });
      await pg.getByTestId('menu-close').click(); await pg.waitForTimeout(800);
      check(`[${w}px] Menu lateral fecha`, !(await pg.locator('#mobile-menu').isVisible()));
    } else {
      check(`[${w}px] Barra inferior oculta no desktop`, !(await pg.getByTestId('bottom-nav').isVisible()));
      check(`[${w}px] Menu de navegação do cabeçalho visível`, await pg.getByRole('navigation', { name: 'Principal' }).isVisible());
    }
    // filtros de categoria
    await pg.getByTestId('filter-vertical').click();
    check(`[${w}px] Filtro "vertical" mostra 3 geladeiras`, (await pg.locator('[data-testid=catalog-grid] > li').count()) === 3);
    await pg.getByTestId('filter-estrutura').click();
    check(`[${w}px] Filtro "estrutura" mostra 3 itens (mesa e cadeiras)`, (await pg.locator('[data-testid=catalog-grid] > li').count()) === 3);
    await pg.getByTestId('filter-todos').click();
    // detalhe do produto
    await pg.getByTestId(/^card-details-/).first().click();
    await pg.getByTestId('product-detail').waitFor();
    check(`[${w}px] Detalhe do produto abre sem rolagem horizontal`, (await hOverflow(pg)) <= 1);
    await pg.waitForTimeout(600);
    const dlg = await pg.locator('[role=dialog][aria-modal=true]').boundingBox();
    check(`[${w}px] Detalhe do produto ocupa a tela (modal por cima de tudo)`, !!dlg && dlg.width >= Math.min(w, 560) - 2 && dlg.y + dlg.height <= (w < 768 ? 800 : 900) + 1);
    if (w === 390 || w === 1440) await pg.screenshot({ path: `${SHOTS}/21-detalhe-${w}.png` });
    await pg.keyboard.press('Escape');
    check(`[${w}px] Sem erros de JavaScript`, errs.length === 0, errs.join('|'));
    if (w === 320 || w === 360 || w === 430 || w === 768 || w === 1024 || w === 1440) await pg.screenshot({ path: `${SHOTS}/22-home-${w}.png`, fullPage: false });
    await c.close();
  }

  // ---------- Formulário completo no celular (teclado e toque) ----------
  {
    const c = await browser.newContext({ viewport: { width: 375, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const m = await c.newPage();
    await m.goto(BASE); await m.waitForSelector('[data-testid=catalog] li');
    await m.getByTestId('bottom-cta').click();
    const attrs = async (sel) => m.locator(sel).first().evaluate((e) => ({ mode: e.inputMode, hint: e.enterKeyHint, ac: e.autocomplete, type: e.type }));
    const cn = m.getByPlaceholder('00.000.000/0000-00'); await cn.click(); await cn.pressSequentially(C.mob, { delay: 15 });
    await m.waitForFunction((n) => document.querySelector('input[autocomplete="organization"]')?.value === n, 'Conveniência Mobile E2E');
    check('Form mobile: CNPJ digitado com máscara e dados preenchidos', (await cn.inputValue()) === C.mob.replace(/^(\w{2})(\w{3})(\w{3})(\w{4})(\w{2})$/, '$1.$2.$3/$4-$5'));
    check('Form mobile: CEP usa teclado numérico', (await attrs('input[autocomplete="postal-code"]')).mode === 'numeric');
    await m.screenshot({ path: `${SHOTS}/23-form-etapa1-mobile.png` });
    await m.getByTestId('next-step').click();
    const em = await attrs('input[type=email]'); const ph = await attrs('input[autocomplete="tel-national"]');
    check('Form mobile: e-mail usa teclado de e-mail', em.mode === 'email' && em.type === 'email');
    check('Form mobile: celular usa teclado de telefone', ph.mode === 'tel');
    const fs = await m.locator('input[type=email]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    check('Form mobile: campos com fonte >= 16px (sem zoom automático no iOS)', fs >= 16, String(fs));
    const hgt = await m.locator('input[type=email]').evaluate((e) => e.getBoundingClientRect().height);
    check('Form mobile: campos com altura de toque >= 44px', hgt >= 44, String(hgt));
    await m.locator('input[type=email]').click(); await m.locator('input[type=email]').pressSequentially('loja@mercado.com.br', { delay: 15 });
    await m.locator('input[autocomplete="tel-national"]').click(); await m.locator('input[autocomplete="tel-national"]').pressSequentially('19987654321', { delay: 15 });
    check('Form mobile: celular com máscara', (await m.locator('input[autocomplete="tel-national"]').inputValue()) === '(19) 98765-4321');
    await m.getByLabel('Sim, já está aberto').check();
    await m.screenshot({ path: `${SHOTS}/24-form-etapa2-mobile.png` });
    await m.locator('input[autocomplete="tel-national"]').press('Enter'); // Enter avança
    await m.locator('select').first().waitFor();
    check('Form mobile: Enter avança para a etapa 3 e a barra de progresso anda', (await m.getByTestId('progress-bar').evaluate((e) => e.style.width)) === '75%');
    await m.locator('select').first().selectOption('50k_100k');
    await m.locator('label:has-text("Horário de funcionamento") input').fill('Seg a Dom 7h às 22h');
    await m.getByTestId('next-step').click();
    await m.getByTestId('equipment-options').waitFor();
    await m.getByTestId(/^eq-/).nth(1).click(); await m.getByTestId(/^eq-/).nth(6).click();
    const eqW = await m.getByTestId(/^eq-/).first().evaluate((e) => e.getBoundingClientRect().width);
    check('Form mobile: cards de equipamento grandes (largura > 280px)', eqW > 280, String(eqW));
    await m.screenshot({ path: `${SHOTS}/25-form-etapa4-mobile.png` });
    const sbtn = m.getByTestId('submit-registration');
    check('Form mobile: botão de envio mostra a quantidade selecionada', (await sbtn.innerText()).includes('(2)'));
    check('Form mobile: sem rolagem horizontal no formulário', (await hOverflow(m)) <= 1);
    await m.locator('input[type=checkbox]').last().check();
    const t0 = Date.now(); await sbtn.click();
    await m.getByTestId('result-analyzing').waitFor();
    const s0 = Number(await m.getByTestId('analysis-seconds').innerText());
    check('Análise: roleta de progresso aparece com contagem de ~30 s', s0 >= 28 && s0 <= 30, String(s0));
    const clk = await m.getByTestId('analysis-clock').innerText();
    check('Análise: relógio "Tempo restante: 00:SS" visível', /Tempo restante: 00:(29|30)/.test(clk), clk);
    check('Análise: protocolo já visível durante a análise', /^PRX-/.test(await m.getByTestId('protocol').innerText()));
    check('Análise: não mostra "aprovado" antes do tempo', (await m.getByTestId('result-approved_automatic').count()) === 0);
    await m.screenshot({ path: `${SHOTS}/27-analise-mobile.png` });
    await m.waitForTimeout(8000);
    const s8 = Number(await m.getByTestId('analysis-seconds').innerText());
    check('Análise: contagem regressiva diminui na tela (~22 s após 8 s)', s8 >= 20 && s8 <= 23, String(s8));
    const ring = await m.getByTestId('analysis-ring').evaluate((e) => parseFloat(e.getAttribute('stroke-dashoffset')) / parseFloat(e.getAttribute('stroke-dasharray')));
    check('Análise: anel de progresso avança (~25% após 8 s)', ring > 0.6 && ring < 0.85, String(ring.toFixed(2)));
    await m.keyboard.press('Escape');
    check('Análise: Esc não fecha a tela durante a análise', await m.getByTestId('result-analyzing').isVisible());
    await m.getByTestId('result-approved_automatic').waitFor({ timeout: 40000 });
    const secs = (Date.now() - t0) / 1000;
    check('Análise: resultado aprovado só após ~30 s', secs >= 29 && secs <= 36, secs.toFixed(1) + 's');
    check('Form mobile: cadastro concluído com protocolo', /^PRX-/.test(await m.getByTestId('protocol').innerText()));
    check('Form mobile: botão de download (APK) aparece após aprovado', (await m.getByTestId('download-app').getAttribute('href')) === 'https://downloads.prax-e2e.com/app/prax.apk');
    await m.screenshot({ path: `${SHOTS}/26-resultado-mobile.png` });
    await c.close();
  }

  // ---------- prefers-reduced-motion ----------
  {
    const c = await browser.newContext({ viewport: { width: 390, height: 800 }, reducedMotion: 'reduce' });
    const r = await c.newPage(); await r.goto(BASE); await r.waitForSelector('[data-testid=catalog] li');
    const hidden = await r.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => parseFloat(getComputedStyle(e).opacity) < 1).length);
    check('Acessibilidade: com prefers-reduced-motion nada fica escondido por animação', hidden === 0, `ocultos=${hidden}`);
    await c.close();
  }

  // ---------- Painel administrativo responsivo ----------
  for (const w of [360, 768, 1440, 1600]) {
    const c = await browser.newContext({ viewport: { width: w, height: 860 }, isMobile: w < 768, hasTouch: w < 768 });
    const a = await c.newPage(); const errs = []; a.on('pageerror', (e) => errs.push(e.message));
    await a.goto(`${BASE}/admin/login`); await a.getByLabel('E-mail').fill('admin@prax-e2e.com'); await a.getByLabel('Senha').fill('senha-e2e-segura-1'); await a.getByRole('button', { name: 'Entrar' }).click();
    await a.getByTestId('kpis').waitFor(); await a.waitForTimeout(400);
    check(`[admin ${w}px] Dashboard sem rolagem horizontal`, (await hOverflow(a)) <= 1, `overflow=${await hOverflow(a)}`);
    check(`[admin ${w}px] Gráficos reais renderizados`, (await a.getByTestId('donut').count()) === 1 && (await a.getByTestId('daily-bars').count()) === 1);
    if (w !== 768 && w !== 1600) await a.screenshot({ path: `${SHOTS}/30-admin-dashboard-${w}.png` });
    await a.goto(`${BASE}/admin/cadastros`); await a.waitForFunction(() => document.querySelector('[data-testid=registrations-cards] li')); await a.waitForTimeout(300);
    check(`[admin ${w}px] Lista de cadastros sem rolagem horizontal`, (await hOverflow(a)) <= 1, `overflow=${await hOverflow(a)}`);
    const cardsVisible = await a.getByTestId('registrations-cards').isVisible(); const tableVisible = await a.getByTestId('registrations-table').isVisible().catch(() => false);
    check(`[admin ${w}px] ${w >= 1536 ? 'Tabela' : 'Cartões'} na lista de cadastros`, w >= 1536 ? tableVisible : cardsVisible);
    if (w >= 1536) check(`[admin ${w}px] Tabela cabe na largura (sem rolagem interna)`, await a.getByTestId('registrations-table').evaluate((t) => t.parentElement.scrollWidth <= t.parentElement.clientWidth + 1));
    if (w !== 768) await a.screenshot({ path: `${SHOTS}/31-admin-cadastros-${w}.png` });
    for (const path of ['/admin/equipamentos', '/admin/configuracoes', '/admin/pixels', '/admin/auditoria']) {
      await a.goto(`${BASE}${path}`); await a.waitForTimeout(500);
      check(`[admin ${w}px] ${path} sem rolagem horizontal`, (await hOverflow(a)) <= 1, `overflow=${await hOverflow(a)}`);
    }
    check(`[admin ${w}px] Sem erros de JavaScript`, errs.length === 0, errs.join('|'));
    await c.close();
  }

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
