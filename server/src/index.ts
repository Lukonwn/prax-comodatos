import { assertProductionConfig, config } from './config';
import { createApp } from './app';
import { closePool } from './database/pool';
import { runMigrations } from './database/migrate';
import { bootstrapAdmin } from './services/auth';

async function main() {
  assertProductionConfig();
  await runMigrations();
  await bootstrapAdmin();
  const app = createApp();
  const server = app.listen(config.port, '0.0.0.0', () => console.log(`[prax] servidor em http://0.0.0.0:${config.port} (${config.env})`));
  const shutdown = () => {
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  console.error('[prax] falha ao iniciar:', err.message);
  process.exit(1);
});
