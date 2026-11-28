import { vi } from 'vitest';
vi.hoisted(() => {
  process.env.RATE_LIMIT_TEST = '1';
});
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { closePool, query } from '../src/database/pool';
import { runMigrations } from '../src/database/migrate';

describe('rate limiting', () => {
  beforeAll(async () => {
    await query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await runMigrations(() => undefined);
  });
  afterAll(closePool);

  it('bloqueia tentativas excessivas de login (8 falhas / 15 min)', async () => {
    const app = createApp();
    const codes: number[] = [];
    for (let i = 0; i < 10; i++) {
      codes.push((await request(app).post('/api/admin/auth/login').send({ email: 'a@b.com', password: 'x' })).status);
    }
    expect(codes.slice(0, 8).every((c) => c === 401)).toBe(true);
    expect(codes.slice(8)).toEqual([429, 429]);
  });
});
