import { randomInt } from 'node:crypto';
import { todayInSaoPaulo } from './dates';

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem caracteres ambíguos

export function generateProtocol(now: Date = new Date()): string {
  const day = todayInSaoPaulo(now).replace(/-/g, '');
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += ALPHABET[randomInt(ALPHABET.length)];
  return `PRX-${day}-${suffix}`;
}

export const PROTOCOL_REGEX = /^PRX-\d{8}-[A-Z0-9]{6}$/;
