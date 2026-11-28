import { describe, expect, it } from 'vitest';
import { buildCnpj, isValidCnpj, normalizeCnpj } from '../src/utils/cnpj';
import { isValidCep } from '../src/utils/cep';
import { calendarDaysBetween, todayInSaoPaulo } from '../src/utils/dates';
import { decide } from '../src/services/approval';
import { hashPassword, verifyPassword } from '../src/utils/password';
import { detectImageMime } from '../src/services/equipment';
import { normalizeCnpjResponse, type CnpjData } from '../src/services/brasilapi';

const NOW = new Date('2026-06-15T15:00:00Z'); // 12:00 em São Paulo

function lookup(over: Partial<CnpjData> = {}): CnpjData {
  return {
    cnpj: '11222333000181', razaoSocial: 'X', nomeFantasia: null, openingDate: '2020-01-01',
    situation: 'ATIVA', situationCode: 2,
    address: { cep: null, street: null, number: null, complement: null, neighborhood: null, city: null, state: null },
    checkedAt: NOW.toISOString(), ...over,
  };
}
const daysAgo = (n: number) => {
  const [y, m, d] = todayInSaoPaulo(NOW).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
};

describe('CNPJ', () => {
  it('valida CNPJ numérico (com e sem máscara)', () => {
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('00000000000191')).toBe(true);
  });
  it('rejeita dígitos errados, repetidos e tamanhos inválidos', () => {
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
    expect(isValidCnpj('11111111111111')).toBe(false);
    expect(isValidCnpj('123')).toBe(false);
    expect(isValidCnpj('')).toBe(false);
  });
  it('valida CNPJ alfanumérico (exemplo oficial da RFB)', () => {
    expect(isValidCnpj('12.ABC.345/01DE-35')).toBe(true);
    expect(isValidCnpj('12.ABC.345/01DE-36')).toBe(false);
    expect(normalizeCnpj('12.abc.345/01de-35')).toBe('12ABC34501DE35');
  });
  it('buildCnpj gera CNPJs válidos', () => {
    expect(isValidCnpj(buildCnpj('AB1234560001'))).toBe(true);
  });
  it('valida CEP', () => {
    expect(isValidCep('01310-100')).toBe(true);
    expect(isValidCep('00000-000')).toBe(false);
    expect(isValidCep('123')).toBe(false);
  });
});

describe('datas (America/Sao_Paulo)', () => {
  it('usa a data de calendário de São Paulo, não a UTC', () => {
    expect(todayInSaoPaulo(new Date('2026-06-15T02:30:00Z'))).toBe('2026-06-14');
    expect(todayInSaoPaulo(new Date('2026-06-15T03:00:00Z'))).toBe('2026-06-15');
  });
  it('conta dias de calendário', () => {
    expect(calendarDaysBetween('2026-05-16', '2026-06-15')).toBe(30);
    expect(calendarDaysBetween('2024-02-28', '2024-03-01')).toBe(2);
  });
});

describe('regra de aprovação automática', () => {
  it.each([
    [0, 'pending_manual_review'], [10, 'pending_manual_review'], [29, 'pending_manual_review'],
    [30, 'approved_automatic'], [31, 'approved_automatic'], [365, 'approved_automatic'],
  ])('CNPJ ATIVO com %i dias → %s', (days, expected) => {
    const d = decide(lookup({ openingDate: daysAgo(days) }), NOW);
    expect(d.status).toBe(expected);
    expect(d.daysExisting).toBe(days);
    expect(d.source).toBe('system');
  });
  it.each(['SUSPENSA', 'BAIXADA', 'INAPTA', 'NULA'])('situação %s → análise manual', (s) => {
    expect(decide(lookup({ situation: s, situationCode: 3, openingDate: daysAgo(500) }), NOW).status).toBe('pending_manual_review');
  });
  it('usa o código 2 quando a descrição não vem', () => {
    expect(decide(lookup({ situation: null, situationCode: 2, openingDate: daysAgo(90) }), NOW).status).toBe('approved_automatic');
  });
  it('data ausente, futura ou consulta falha → análise manual (nunca recusa)', () => {
    expect(decide(lookup({ openingDate: null }), NOW).status).toBe('pending_manual_review');
    expect(decide(lookup({ openingDate: daysAgo(-5) }), NOW).status).toBe('pending_manual_review');
    expect(decide(null, NOW).status).toBe('pending_manual_review');
  });
  it('a virada do dia usa o fuso de São Paulo', () => {
    const open = '2026-05-16';
    // 30 dias completos em SP no dia 15/06; ainda 29 às 02:59Z (dia 14/06 em SP)
    expect(decide(lookup({ openingDate: open }), new Date('2026-06-15T03:00:00Z')).status).toBe('approved_automatic');
    expect(decide(lookup({ openingDate: open }), new Date('2026-06-15T02:59:00Z')).status).toBe('pending_manual_review');
  });
});

describe('utilitários', () => {
  it('hash de senha com scrypt verifica corretamente', async () => {
    const h = await hashPassword('segredo-forte-1');
    expect(h.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('segredo-forte-1', h)).toBe(true);
    expect(await verifyPassword('errada', h)).toBe(false);
  });
  it('detecta tipo de imagem pelo conteúdo', () => {
    expect(detectImageMime(Buffer.from('89504e470d0a1a0a0000000d4948', 'hex'))).toBe('image/png');
    expect(detectImageMime(Buffer.from('ffd8ffe000104a464946', 'hex'))).toBe('image/jpeg');
    expect(detectImageMime(Buffer.from('<svg onload=alert(1)></svg>'))).toBeNull();
  });
  it('normaliza resposta da BrasilAPI', () => {
    const d = normalizeCnpjResponse(
      { razao_social: 'ACME LTDA', nome_fantasia: '', data_inicio_atividade: '2020-02-03', descricao_situacao_cadastral: 'Ativa', situacao_cadastral: 2, cep: '01310100', uf: 'sp', municipio: 'SAO PAULO' },
      '11222333000181',
    );
    expect(d.situation).toBe('ATIVA');
    expect(d.nomeFantasia).toBeNull();
    expect(d.openingDate).toBe('2020-02-03');
    expect(d.address.state).toBe('SP');
  });
});
