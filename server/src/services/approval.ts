import { calendarDaysBetween, isIsoDate, todayInSaoPaulo } from '../utils/dates';
import type { CnpjData } from './brasilapi';

export const MIN_DAYS_FOR_AUTO_APPROVAL = 30;

export type RegistrationStatus = 'approved_automatic' | 'pending_manual_review' | 'approved_manual' | 'rejected';

export interface Decision {
  status: 'approved_automatic' | 'pending_manual_review';
  reason: string;
  daysExisting: number | null;
  source: 'system';
}

export function isActiveSituation(cnpj: Pick<CnpjData, 'situation' | 'situationCode'>): boolean {
  if (cnpj.situation) return cnpj.situation.trim().toUpperCase() === 'ATIVA';
  return cnpj.situationCode === 2;
}

/**
 * Regra de aprovação automática (executada somente no backend):
 *  1. situação cadastral ATIVA; e
 *  2. ao menos 30 dias de calendário completos desde a abertura (America/Sao_Paulo).
 * Qualquer outro caso — incluindo dados ausentes ou falha na consulta — vai para análise manual.
 * Nunca recusa automaticamente.
 */
export function decide(lookup: CnpjData | null, now: Date = new Date()): Decision {
  const manual = (reason: string, daysExisting: number | null = null): Decision => ({
    status: 'pending_manual_review',
    reason,
    daysExisting,
    source: 'system',
  });

  if (!lookup) return manual('Consulta cadastral indisponível no momento do cadastro; encaminhado para análise manual.');

  const opening = lookup.openingDate;
  const days =
    opening && isIsoDate(opening) ? calendarDaysBetween(opening, todayInSaoPaulo(now)) : null;

  if (!isActiveSituation(lookup)) {
    return manual(
      `Situação cadastral "${lookup.situation ?? 'não informada'}" diferente de ATIVA; encaminhado para análise manual.`,
      days,
    );
  }
  if (days === null) return manual('Data de abertura ausente ou inválida; encaminhado para análise manual.');
  if (days < 0) return manual('Data de abertura posterior à data da solicitação; encaminhado para análise manual.', days);
  if (days < MIN_DAYS_FOR_AUTO_APPROVAL) {
    return manual(
      `CNPJ ativo com ${days} dia(s) de existência (mínimo de ${MIN_DAYS_FOR_AUTO_APPROVAL} para aprovação automática); encaminhado para análise manual.`,
      days,
    );
  }
  return {
    status: 'approved_automatic',
    reason: `CNPJ com situação ATIVA e ${days} dias de existência (mínimo de ${MIN_DAYS_FOR_AUTO_APPROVAL}).`,
    daysExisting: days,
    source: 'system',
  };
}
