import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';
import { ApiError } from '../utils/errors';

export const notFoundApi: RequestHandler = (_req, res) =>
  res.status(404).json({ error: { code: 'not_found', message: 'Rota não encontrada.' } });

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Dados inválidos.',
        fields: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
      },
    });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Imagem muito grande (máximo 2 MB).' : 'Falha no envio do arquivo.';
    return res.status(400).json({ error: { code: 'upload_error', message } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'bad_json', message: 'Corpo da requisição inválido.' } });
  }
  // Log seguro: sem corpo da requisição nem dados pessoais.
  console.error(`[erro] ${req.method} ${req.path}:`, err?.message ?? err);
  res.status(500).json({ error: { code: 'internal', message: 'Erro interno. Tente novamente.' } });
};

export const asyncHandler =
  (fn: (req: any, res: any) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };
