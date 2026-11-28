import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { getSession, AdminSession } from '../services/auth';
import { ApiError } from '../utils/errors';

export const COOKIE_NAME = 'prax_admin';

declare module 'express-serve-static-core' {
  interface Request {
    admin?: AdminSession;
    sessionToken?: string;
  }
}

export const requireAdmin: RequestHandler = async (req, _res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (typeof token !== 'string' || !token) throw new ApiError(401, 'unauthorized', 'Autenticação necessária.');
    const session = await getSession(token);
    if (!session) throw new ApiError(401, 'unauthorized', 'Sessão expirada. Faça login novamente.');
    req.admin = session;
    req.sessionToken = token;
    next();
  } catch (err) {
    next(err);
  }
};

/** CSRF: SameSite=Lax + token por sessão exigido em métodos que alteram estado. */
export const requireCsrf: RequestHandler = (req: Request, _res: Response, next: NextFunction) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const header = req.get('x-csrf-token');
  if (!req.admin || !header || header !== req.admin.csrfToken) {
    return next(new ApiError(403, 'csrf', 'Requisição inválida (CSRF).'));
  }
  next();
};
