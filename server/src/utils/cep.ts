export function normalizeCep(input: string): string {
  return String(input ?? '').replace(/\D/g, '');
}
export function isValidCep(input: string): boolean {
  const c = normalizeCep(input);
  return /^\d{8}$/.test(c) && c !== '00000000';
}
