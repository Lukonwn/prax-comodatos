import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { config } from '../config';
import { COOKIE_NAME, requireAdmin, requireCsrf } from '../middlewares/auth';
import { asyncHandler } from '../middlewares/errorHandler';
import { loginLimiter } from '../middlewares/rateLimits';
import * as authService from '../services/auth';
import * as equipment from '../services/equipment';
import * as regs from '../services/registrations';
import { getSettings, settingsPatchSchema, updateSettings } from '../services/settings';
import { writeAudit } from '../services/audit';
import { ApiError } from '../utils/errors';
import { diagnoseBrasilApi } from '../services/brasilapi';
import { getTracking, saveTracking, trackingSchema, validateTracking } from '../services/tracking';
import { META_STANDARD_EVENTS, TIKTOK_STANDARD_EVENTS, TRACKING_GROUPS, TRACKING_TRIGGERS } from '../utils/trackingTriggers';

export const adminRouter = Router();
adminRouter.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });
const cookieOpts = () => ({ httpOnly: true, secure: config.isProd, sameSite: 'lax' as const, path: '/' });
const idParam = (v: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(404, 'not_found', 'Recurso não encontrado.');
  return n;
};

// ---- Autenticação ----
const loginSchema = z.object({ email: z.string().trim().email().max(200), password: z.string().min(1).max(200) });

adminRouter.post('/auth/login', loginLimiter, asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const result = await authService.login(email, password, req.ip, req.get('user-agent'));
  if (!result) throw new ApiError(401, 'invalid_credentials', 'E-mail ou senha inválidos.');
  res.cookie(COOKIE_NAME, result.token, { ...cookieOpts(), expires: result.expiresAt });
  res.json({ admin: { email: result.session.email, name: result.session.name }, csrfToken: result.session.csrfToken });
}));

adminRouter.post('/auth/logout', requireAdmin, requireCsrf, asyncHandler(async (req, res) => {
  await authService.logout(req.sessionToken!);
  res.clearCookie(COOKIE_NAME, cookieOpts());
  res.json({ ok: true });
}));

adminRouter.get('/auth/me', requireAdmin, (req, res) => {
  res.json({ admin: { email: req.admin!.email, name: req.admin!.name }, csrfToken: req.admin!.csrfToken });
});

// Tudo abaixo exige sessão válida; mutações exigem CSRF.
adminRouter.use(requireAdmin, requireCsrf);

adminRouter.get('/dashboard', asyncHandler(async (_req, res) => res.json(await regs.dashboard())));

// ---- Cadastros ----
adminRouter.get('/registrations', asyncHandler(async (req, res) => {
  res.json(await regs.listRegistrations(regs.listQuerySchema.parse(req.query)));
}));

adminRouter.get('/registrations/:id', asyncHandler(async (req, res) => {
  const d = await regs.getRegistrationDetail(idParam(req.params.id));
  if (!d) throw new ApiError(404, 'not_found', 'Cadastro não encontrado.');
  res.json(d);
}));

adminRouter.patch('/registrations/:id/status', asyncHandler(async (req, res) => {
  const input = regs.statusChangeSchema.parse(req.body);
  const r = await regs.changeStatus(idParam(req.params.id), input, req.admin!);
  res.json(r);
}));

// ---- Equipamentos ----
function parseEquipmentForm(body: any) {
  const b = { ...body };
  if (typeof b.active === 'string') b.active = b.active === 'true';
  if (typeof b.sort_order === 'string') b.sort_order = Number(b.sort_order);
  return b;
}
function takeImage(file?: Express.Multer.File): equipment.UploadedImage | undefined {
  if (!file) return undefined;
  const mime = equipment.detectImageMime(file.buffer);
  if (!mime) throw new ApiError(400, 'invalid_image', 'Envie uma imagem PNG, JPG ou WebP.');
  return { buffer: file.buffer, mime };
}

adminRouter.get('/equipment', asyncHandler(async (_req, res) => res.json({ items: await equipment.listAdmin() })));

adminRouter.post('/equipment', upload.single('image'), asyncHandler(async (req, res) => {
  const input = equipment.equipmentSchema.parse(parseEquipmentForm(req.body));
  const id = await equipment.createEquipment(input, takeImage(req.file));
  await writeAudit({ entityType: 'equipment', entityId: id, action: 'equipment.created', actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email, details: { name: input.name } });
  res.status(201).json({ id });
}));

adminRouter.post('/equipment/reorder', asyncHandler(async (req, res) => {
  const { ids } = z.object({ ids: z.array(z.number().int().positive()).min(1).max(500) }).parse(req.body);
  await equipment.reorderEquipment(ids);
  await writeAudit({ entityType: 'equipment', action: 'equipment.reordered', actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email });
  res.json({ ok: true });
}));

adminRouter.patch('/equipment/:id', upload.single('image'), asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const patch = equipment.equipmentPatchSchema.parse(parseEquipmentForm(req.body));
  await equipment.updateEquipment(id, patch, takeImage(req.file));
  await writeAudit({ entityType: 'equipment', entityId: id, action: 'equipment.updated', actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email, details: { fields: [...Object.keys(patch), ...(req.file ? ['image'] : [])] } });
  res.json({ ok: true });
}));

adminRouter.delete('/equipment/:id', asyncHandler(async (req, res) => {
  const id = idParam(req.params.id);
  const result = await equipment.deleteEquipment(id);
  await writeAudit({ entityType: 'equipment', entityId: id, action: `equipment.${result}`, actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email });
  res.json({ result });
}));

// ---- Configurações ----
adminRouter.get('/settings', asyncHandler(async (_req, res) => res.json(await getSettings())));

adminRouter.patch('/settings', asyncHandler(async (req, res) => {
  const patch = settingsPatchSchema.parse(req.body);
  const { changed } = await updateSettings(patch, req.admin!.adminId);
  await writeAudit({ entityType: 'settings', action: 'settings.updated', actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email, details: { changed } });
  res.json(await getSettings());
}));

// ---- Pixels de anúncios (Meta Ads / TikTok Ads) ----
adminRouter.get('/tracking', asyncHandler(async (_req, res) => {
  res.json({ config: await getTracking(), triggers: TRACKING_TRIGGERS, groups: TRACKING_GROUPS, events: { meta: META_STANDARD_EVENTS, tiktok: TIKTOK_STANDARD_EVENTS } });
}));

adminRouter.put('/tracking', asyncHandler(async (req, res) => {
  const { cfg, warnings } = validateTracking(trackingSchema.parse(req.body));
  await saveTracking(cfg, req.admin!.adminId);
  const active = Object.entries(cfg.triggers).filter(([, t]) => t.enabled).map(([k]) => k);
  await writeAudit({ entityType: 'settings', action: 'tracking.updated', actorType: 'admin', actorAdminId: req.admin!.adminId, actorLabel: req.admin!.email,
    details: { meta: cfg.meta.enabled, tiktok: cfg.tiktok.enabled, metaCode: Boolean(cfg.meta.code), tiktokCode: Boolean(cfg.tiktok.code), requireConsent: cfg.requireConsent, triggers: active } });
  res.json({ config: await getTracking(), warnings });
}));

// ---- Diagnóstico ----
adminRouter.get('/diagnostics/brasilapi', asyncHandler(async (_req, res) => res.json(await diagnoseBrasilApi())));

// ---- Auditoria ----
adminRouter.get('/audit-logs', asyncHandler(async (req, res) => {
  const { page, pageSize } = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(5).max(100).default(30) }).parse(req.query);
  res.json(await regs.listAuditLogs(page, pageSize));
}));
