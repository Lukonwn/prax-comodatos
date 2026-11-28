# PRAX COMODATOS — plataforma de equipamentos em comodato

Aplicação full stack: site institucional, catálogo dinâmico, cadastro em 4 etapas com consulta de CNPJ/CEP (BrasilAPI), aprovação automática por regra no backend e painel administrativo. Um único serviço web (Express serve o React compilado) + PostgreSQL.

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, Vite, TypeScript, Tailwind CSS (Manrope + Inter, auto-hospedadas) |
| Backend | Node.js 22, Express 4, TypeScript, Zod, `pg` |
| Banco | PostgreSQL (migrations SQL versionadas) |
| Integração | BrasilAPI (CNPJ v1 e CEP v2) — sempre via backend |
| Deploy | GitHub → Railway (`railway.json`, health check `/api/health`) |

## Estrutura

```
client/   React (components, pages, layouts, contexts, hooks, services, styles, types, utils) + public/images
server/   src/{routes,services,middlewares,database,utils} · migrations/*.sql · tests/
e2e/      teste ponta a ponta (Playwright) com BrasilAPI simulada
scripts/  generate-brand-assets.py (logos SVG e ilustrações iniciais do catálogo)
docs/     brand-reference.png (referência de identidade visual)
```
Os handlers ficam diretamente em `server/src/routes/*` (sem camada `controllers/` separada) para evitar indireção desnecessária; a lógica de negócio está em `services/`.

## Interface (mobile first)

Componentes reutilizáveis em `client/src/components/`: `layout/` (Header com menu lateral animado, MobileNavigation — barra inferior com área segura —, Footer), `home/` (Hero, CategoryFilter, ProductCard, ProductGrid, ProductDetail, Segments, HowItWorks, About, FinalCTA), `form/Field`, `ui/` (Reveal, SectionHeading, Spinner), `admin/Charts` (gráficos SVG sem biblioteca), `Photo`, `Modal`. Botões e campos são classes em `client/src/styles/index.css`. Animações são CSS puro e respeitam `prefers-reduced-motion`.

## Rodando localmente

Requisitos: Node 22+ e PostgreSQL.

```bash
npm install
cp .env.example .env        # preencha DATABASE_URL, SESSION_SECRET, ADMIN_BOOTSTRAP_*
npm run dev                 # API em :3000 (migrations + admin inicial no boot) e Vite em :5173
```
Acesse `http://localhost:5173` (site) e `http://localhost:5173/admin` (painel).

Produção local: `npm run build && npm start` (executa as migrations e sobe tudo em `PORT`).

| Script | Função |
|---|---|
| `npm run dev` | API (tsx watch) + Vite com proxy de `/api` |
| `npm run build` | build do frontend e compilação do backend |
| `npm start` | `db:migrate` + servidor de produção |
| `npm run db:migrate` | aplica migrations pendentes (requer `build`) |
| `npm run typecheck` | TypeScript em client e server |
| `npm test` | testes do backend (Vitest; usa `TEST_DATABASE_URL`, padrão `postgresql://postgres@localhost:5433/prax_test`, **recria o schema `public`** desse banco) |
| `npm run e2e` | E2E com Playwright (requer `build`; cria o banco `prax_e2e`): fluxo completo, matriz de larguras 320–1440 px, formulário no celular, menu, filtros, admin responsivo e `prefers-reduced-motion` |
| `npm run photos` | otimiza fotografias de `assets/photos-source/` para WebP (veja `docs/fotografias.md`) |

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|---|---|---|
| `DATABASE_URL` | sim | conexão PostgreSQL |
| `PORT` | não | Railway define automaticamente (padrão 3000) |
| `NODE_ENV` | recomendada | `production` ativa cookies `Secure` e exige `SESSION_SECRET` ≥ 32 caracteres |
| `SESSION_SECRET` | sim em produção | segredo longo e aleatório (`openssl rand -hex 32`) |
| `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` | no 1º deploy | cria o primeiro admin se o e-mail ainda não existir (senha ≥ 10 caracteres). Nunca sobrescreve admins existentes |
| `BRASILAPI_BASE_URL` | não | padrão `https://brasilapi.com.br` |
| `APP_DOWNLOAD_ALLOWED_HOSTS` | não | domínios aceitos no link do app (padrão `play.google.com,apps.apple.com`) |
| `DATABASE_SSL` | não | `true` se o provedor exigir SSL |

Não há credenciais padrão no código. Após criar o admin, remova `ADMIN_BOOTSTRAP_PASSWORD` das variáveis.

## Deploy na Railway

1. Suba este repositório no GitHub e, na Railway, crie **New Project → Deploy from GitHub repo**.
2. Adicione o serviço **PostgreSQL** (Add → Database → PostgreSQL).
3. No serviço web, em **Variables**: `DATABASE_URL = ${{Postgres.DATABASE_URL}}`, `NODE_ENV=production`, `SESSION_SECRET`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`.
4. O `railway.json` já define build (`npm ci --include=dev && npm run build`), start (`npm start`, que roda as migrations antes de subir), porta dinâmica e health check `/api/health`. Node 22 vem de `engines` / `.nvmrc`.
5. Gere o domínio em **Settings → Networking** e acesse `/admin`.
6. No painel, em **Configurações**, informe o link da Play Store e ative o botão — sem novo deploy.

## Banco de dados (migrations em `server/migrations`)

`admins`, `admin_sessions`, `equipment` (imagens enviadas ficam em `bytea`, pois o disco da Railway é efêmero), `registrations`, `registration_equipment`, `registration_audit_logs`, `settings`, `schema_migrations`. Com chaves estrangeiras, checks, índices, protocolo único, triggers de `updated_at` e transações no cadastro e na decisão manual.

## Regra de aprovação automática (`server/src/services/approval.ts`)

Executada **somente no backend**, que refaz a consulta à BrasilAPI no momento do cadastro (o frontend nunca envia nem altera status):

- situação cadastral `ATIVA` **e** ≥ 30 dias de calendário completos desde a abertura (data de São Paulo) → `approved_automatic`;
- qualquer outro caso (menos de 30 dias, situação ≠ ATIVA, data ausente/futura, falha ou timeout da API) → `pending_manual_review`. **Nunca recusa automaticamente.**
- Persistido: CNPJ, data de abertura, situação, dias de existência, data/hora da consulta, motivo, origem (`system`/`admin`) e erro de consulta, mais registro em `registration_audit_logs`.
- A situação cadastral é de fonte pública e pode ter defasagem; o painel exibe a data da consulta e o aviso de que não é confirmação em tempo real.

Status: `approved_automatic`, `pending_manual_review`, `approved_manual`, `rejected`. Alterações manuais exigem justificativa e geram histórico.

## API

Públicas: `GET /api/health` · `GET /api/config/public` · `GET /api/equipment` · `GET /api/equipment/:id/image` · `GET /api/cnpj/:cnpj` · `GET /api/cep/:cep` · `POST /api/registrations` · `GET /api/registrations/:protocol` (somente protocolo/status/data — sem dados pessoais).

Admin (sessão + CSRF): `POST /api/admin/auth/login` · `POST /api/admin/auth/logout` · `GET /api/admin/auth/me` · `GET /api/admin/dashboard` · `GET /api/admin/registrations` · `GET /api/admin/registrations/:id` · `PATCH /api/admin/registrations/:id/status` · `GET|POST /api/admin/equipment` · `POST /api/admin/equipment/reorder` · `PATCH|DELETE /api/admin/equipment/:id` · `GET|PATCH /api/admin/settings` · `GET /api/admin/audit-logs`.

`GET /api/cnpj/:cnpj` devolve apenas o necessário para pré-preencher (nome e endereço), nunca a situação cadastral.

## Pixels de anúncios (Meta Ads e TikTok Ads)

Painel → **Pixels de anúncios**: informe o ID do Pixel da Meta e/ou do TikTok, ative a plataforma e marque, em uma lista com todos os botões e etapas do site/cadastro (29 gatilhos, ex.: "Solicitar comodato" do hero, "Finalizar cadastro", "Cadastro enviado com sucesso", "Cadastro aprovado", "Baixar aplicativo"), quais disparam evento e com qual nome (padrões de cada plataforma ou personalizado). A configuração fica em `settings` (`tracking_config`), vale sem novo deploy e é auditada.

- Cada plataforma tem um campo para colar o **código base completo** do pixel (o bloco `<script>` da Meta/TikTok). O sistema extrai o ID do pixel e mostra os avisos (eventos extras, endereços estranhos), mas **não insere nem executa o código colado**: carrega o script oficial com o ID extraído. Isso mantém a CSP rígida (sem `unsafe-inline`) e o controle de consentimento; um admin comprometido não consegue injetar código nos visitantes. Eventos extras do código devem ser configurados nos gatilhos.
- Consentimento: por padrão os pixels **carregam já, mas bloqueados** (modo de consentimento oficial: `fbq('consent','revoke')` antes do init e `ttq.holdConsent()`), sem enviar dados nem cookies até o "Aceitar"; isso permite que Pixel Helper e "Testar eventos" detectem o pixel. No painel dá para trocar para "só carregar depois do aceite" (mais restrito) ou desligar a exigência de consentimento. A política de privacidade já descreve o uso. Os eventos não levam CNPJ, e-mail nem telefone.
- Botões usam `data-track="chave"` (delegação de clique em `client/src/services/tracking.ts`); momentos sem botão (formulário aberto, cadastro enviado, tela de resultado) chamam `track()` direto. O registro dos gatilhos está em `server/src/utils/trackingTriggers.ts`: para criar um novo, adicione ali e use `data-track`/`track()`.
- A CSP (`server/src/app.ts`) libera os domínios de script/conexão da Meta e do TikTok.
- Rotas: `GET|PUT /api/admin/tracking`; a parte pública vai em `GET /api/config/public` (`tracking`).

## Segurança e LGPD

Helmet + CSP restritiva · senhas com scrypt · sessão opaca (hash SHA-256 no banco) em cookie `HttpOnly`/`SameSite=Lax`/`Secure` (produção) · token CSRF por sessão em mutações administrativas · rate limiting (login, consultas, cadastro, protocolo, geral) · validação com Zod · SQL parametrizado (ordenação por whitelist) · upload validado por assinatura real do arquivo (PNG/JPG/WebP, ≤ 2 MB; SVG recusado) · logs sem dados pessoais · consentimento registrado (`consent_at`) · páginas de Privacidade e Termos.

## Identidade visual

Paleta `#142C38` · `#204858` · `#C58B55` · `#F5F5F5` · `#E8E4DC`; Manrope (títulos) e Inter (texto). O símbolo foi redesenhado em SVG a partir de `docs/brand-reference.png` (`client/public/images/logo-*.svg`, `favicon.svg`; versões para fundo claro e escuro).

## Fotografias

O catálogo, o hero e a seção institucional usam fotografias WebP em `client/public/images/`. O guia completo (nomes, padrão fotográfico, prompts e como instalar com `npm run photos`) está em [`docs/fotografias.md`](docs/fotografias.md). Sem fotos, o site usa imagens provisórias; imagens enviadas pelo painel têm prioridade.

## Pendências reais

- **Fotografias dos equipamentos:** ainda não há fotos reais no repositório; o catálogo usa ilustrações provisórias. Siga `docs/fotografias.md` (`npm run photos`) ou envie pelo painel em *Equipamentos → Editar → Imagem*.
- **Textos legais:** Política de Privacidade e Termos são um texto-base; precisam de revisão jurídica e dos dados do controlador (razão social, CNPJ, endereço, canal do encarregado) — não foram inventados.
- **Contato institucional:** telefone, endereço e CNPJ não foram preenchidos; o WhatsApp aparece apenas quando configurado no painel.
- **Link do app:** deve ser informado no painel.
- **Deploy:** não foi executado (sem acesso à Railway nesta sessão).
- **BrasilAPI real:** o ambiente de desenvolvimento não alcança `brasilapi.com.br` (bloqueado pelo proxy); a integração foi validada contra um servidor simulado com o mesmo formato de resposta. Valide uma consulta real após o deploy.
- CNPJ alfanumérico é validado e aceito, mas depende de a BrasilAPI já suportá-lo; se falhar, o cadastro segue para análise manual.
