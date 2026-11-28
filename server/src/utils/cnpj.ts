/** Suporta CNPJ numérico e alfanumérico (IN RFB nº 2.229/2024). */
export function normalizeCnpj(input: string): string {
  return String(input ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
}

const value = (ch: string) => ch.charCodeAt(0) - 48;

function checkDigit(base: string): number {
  let weight = 2;
  let sum = 0;
  for (let i = base.length - 1; i >= 0; i--) {
    sum += value(base[i]) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }
  const rest = sum % 11;
  return rest < 2 ? 0 : 11 - rest;
}

export function isValidCnpj(input: string): boolean {
  const c = normalizeCnpj(input);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(c)) return false;
  if (/^(.)\1{13}$/.test(c)) return false;
  const d1 = checkDigit(c.slice(0, 12));
  const d2 = checkDigit(c.slice(0, 12) + d1);
  return c.endsWith(`${d1}${d2}`);
}

/** Monta um CNPJ válido a partir de 12 caracteres-base (útil para testes e ferramentas). */
export function buildCnpj(base12: string): string {
  const b = normalizeCnpj(base12).slice(0, 12);
  const d1 = checkDigit(b);
  return `${b}${d1}${checkDigit(b + d1)}`;
}
