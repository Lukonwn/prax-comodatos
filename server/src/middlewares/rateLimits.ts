import rateLimit from 'express-rate-limit';

// Em testes automatizados os limitadores ficam desligados, salvo RATE_LIMIT_TEST=1.
const skip = () => process.env.NODE_ENV === 'test' && process.env.RATE_LIMIT_TEST !== '1';

const base = { standardHeaders: true, legacyHeaders: false, skip } as const;
const msg = (m: string) => ({ error: { code: 'rate_limited', message: m } });

export const apiLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 240, message: msg('Muitas requisições. Tente novamente em instantes.') });
export const lookupLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 30, message: msg('Muitas consultas. Aguarde um instante.') });
export const registrationLimiter = rateLimit({ ...base, windowMs: 3600_000, limit: 15, message: msg('Muitas solicitações enviadas. Tente novamente mais tarde.') });
export const protocolLimiter = rateLimit({ ...base, windowMs: 60_000, limit: 20, message: msg('Muitas consultas. Aguarde um instante.') });
export const loginLimiter = rateLimit({
  ...base, windowMs: 15 * 60_000, limit: 8, skipSuccessfulRequests: true,
  message: msg('Muitas tentativas de login. Tente novamente em 15 minutos.'),
});
