export const onlyDigits = (v: string) => v.replace(/\D/g, '');

export function maskCnpj(v: string): string {
  const c = v.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14);
  let out = c.slice(0, 2);
  if (c.length > 2) out += '.' + c.slice(2, 5);
  if (c.length > 5) out += '.' + c.slice(5, 8);
  if (c.length > 8) out += '/' + c.slice(8, 12);
  if (c.length > 12) out += '-' + c.slice(12, 14);
  return out;
}
export const maskCep = (v: string) => {
  const d = onlyDigits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
};
export function maskPhone(v: string): string {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

// Validação de CNPJ (numérico e alfanumérico) — espelha o backend; o backend é a fonte da verdade.
export function isValidCnpj(input: string): boolean {
  const c = input.toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c) || /^(.)\1{13}$/.test(c)) return false;
  const digit = (base: string) => {
    let w = 2, sum = 0;
    for (let i = base.length - 1; i >= 0; i--) { sum += (base.charCodeAt(i) - 48) * w; w = w === 9 ? 2 : w + 1; }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = digit(c.slice(0, 12));
  return c.endsWith(`${d1}${digit(c.slice(0, 12) + d1)}`);
}
export const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isValidPhone = (v: string) => /^[1-9]{2}9?\d{8}$/.test(onlyDigits(v));

const TZ = 'America/Sao_Paulo';
export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '—';
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return new Intl.DateTimeFormat('pt-BR', { timeZone: /^\d{4}-\d{2}-\d{2}$/.test(iso) ? 'UTC' : TZ }).format(d);
};
export const formatDateTime = (iso: string | null | undefined) =>
  iso ? new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso)) : '—';
export function formatCnpj(c: string) { return maskCnpj(c); }
export function formatPhone(p: string) { return maskPhone(p); }

export const STATUS_LABEL: Record<string, string> = {
  approved_automatic: 'Aprovado (automático)',
  pending_manual_review: 'Aguardando análise',
  approved_manual: 'Aprovado (manual)',
  rejected: 'Recusado',
};
export const REVENUE_OPTIONS = [
  { value: 'ate_20k', label: 'Até R$ 20 mil' },
  { value: '20k_50k', label: 'De R$ 20 mil a R$ 50 mil' },
  { value: '50k_100k', label: 'De R$ 50 mil a R$ 100 mil' },
  { value: '100k_300k', label: 'De R$ 100 mil a R$ 300 mil' },
  { value: 'acima_300k', label: 'Acima de R$ 300 mil' },
];
export const UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
