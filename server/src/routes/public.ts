import { Router } from 'express';
import { query } from '../database/pool';
import { asyncHandler } from '../middlewares/errorHandler';
import { lookupLimiter, protocolLimiter, registrationLimiter } from '../middlewares/rateLimits';
import { getPublicConfig } from '../services/settings';
import * as equipment from '../services/equipment';
import { LookupError, lookupCep, lookupCnpj } from '../services/brasilapi';
import { createRegistration, getPublicByProtocol, registrationSchema } from '../services/registrations';
import { isValidCnpj, normalizeCnpj } from '../utils/cnpj';
import { isValidCep, normalizeCep } from '../utils/cep';
import { ApiError } from '../utils/errors';
import { CATEGORIES, CATEGORY_GROUPS } from '../utils/categories';
import { PROTOCOL_REGEX } from '../utils/protocol';

export const publicRouter = Router();

publicRouter.get('/health', asyncHandler(async (_req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok', time: new Date().toISOString() });
}));

publicRouter.get('/config/public', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(await getPublicConfig());
}));

publicRouter.get('/equipment', asyncHandler(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ categories: CATEGORIES, groups: CATEGORY_GROUPS, items: await equipment.listPublic() });
}));

publicRouter.get('/equipment/:id/image', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const img = Number.isInteger(id) ? await equipment.getImage(id) : null;
  if (!img) throw new ApiError(404, 'not_found', 'Imagem não encontrada.');
  res.set({ 'Content-Type': img.image_mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
  res.send(img.image_data);
}));

function lookupFailure(err: unknown): never {
  if (err instanceof LookupError) {
    const map = { not_found: [404, 'Não encontramos dados para o valor informado.'], timeout: [504, 'A consulta demorou além do esperado.'],
      rate_limited: [503, 'Serviço de consulta temporariamente indisponível.'], unavailable: [502, 'Serviço de consulta indisponível.'] } as const;
    const [status, message] = map[err.code];
    throw new ApiError(status, `lookup_${err.code}`, `${message} Você pode preencher manualmente.`, { manual: true });
  }
  throw err;
}

// Devolve apenas o necessário para pré-preenchimento (nada de situação cadastral/decisão).
publicRouter.get('/cnpj/:cnpj', lookupLimiter, asyncHandler(async (req, res) => {
  if (!isValidCnpj(req.params.cnpj)) throw new ApiError(400, 'invalid_cnpj', 'CNPJ inválido.');
  try {
    const d = await lookupCnpj(normalizeCnpj(req.params.cnpj));
    res.json({
      cnpj: d.cnpj,
      razaoSocial: d.razaoSocial,
      tradeName: d.nomeFantasia ?? d.razaoSocial,
      address: d.address,
    });
  } catch (err) {
    lookupFailure(err);
  }
}));

publicRouter.get('/cep/:cep', lookupLimiter, asyncHandler(async (req, res) => {
  if (!isValidCep(req.params.cep)) throw new ApiError(400, 'invalid_cep', 'CEP inválido.');
  try {
    res.json(await lookupCep(normalizeCep(req.params.cep)));
  } catch (err) {
    lookupFailure(err);
  }
}));

publicRouter.post('/registrations', registrationLimiter, asyncHandler(async (req, res) => {
  const input = registrationSchema.parse(req.body);
  const result = await createRegistration(input);
  res.status(201).json(result);
}));

publicRouter.get('/registrations/:protocol', protocolLimiter, asyncHandler(async (req, res) => {
  const protocol = String(req.params.protocol).toUpperCase();
  if (!PROTOCOL_REGEX.test(protocol)) throw new ApiError(404, 'not_found', 'Protocolo não encontrado.');
  const r = await getPublicByProtocol(protocol);
  if (!r) throw new ApiError(404, 'not_found', 'Protocolo não encontrado.');
  res.set('Cache-Control', 'no-store');
  res.json(r);
}));
