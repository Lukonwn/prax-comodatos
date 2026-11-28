// Deve rodar antes de qualquer import da aplicação (config lê process.env no carregamento).
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://postgres@localhost:5433/prax_test';
process.env.BRASILAPI_BASE_URL = 'http://127.0.0.1:45991';
process.env.BRASILAPI_TIMEOUT_MS = '400';
process.env.ADMIN_BOOTSTRAP_EMAIL = 'admin@prax.test';
process.env.ADMIN_BOOTSTRAP_PASSWORD = 'senha-de-teste-123';
process.env.SESSION_SECRET = 'x'.repeat(40);
