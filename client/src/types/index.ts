export type RegistrationStatus = 'approved_automatic' | 'pending_manual_review' | 'approved_manual' | 'rejected';

export interface PublicTracking { requireConsent: boolean; consentMode: 'hold' | 'after'; meta: { pixelId: string } | null; tiktok: { pixelId: string } | null; triggers: Record<string, { meta?: string; tiktok?: string }> }
export interface PublicConfig {
  tracking: PublicTracking | null;
  businessName: string;
  appDownload: { enabled: boolean; url: string | null; kind: 'store' | 'apk' | 'link' | null };
  whatsappUrl: string | null;
}
export interface Category { slug: string; label: string; group?: string }
export interface CategoryGroup { slug: string; label: string; text: string }
export interface EquipmentItem { id: number; name: string; description: string; category: string; imageUrl: string | null }
export interface AdminEquipmentItem extends EquipmentItem { active: boolean; sortOrder: number; requests: number }

export interface RegistrationListItem {
  id: number; protocol: string; createdAt: string; cnpj: string; tradeName: string; city: string; state: string;
  openingDate: string | null; daysExisting: number | null; cnpjSituation: string | null; status: RegistrationStatus; equipment: string[];
}
export interface HistoryEntry {
  id: number; action: string; actorType: string; actorLabel: string | null; fromStatus: string | null; toStatus: string | null;
  details: Record<string, any>; createdAt: string;
}
export interface RegistrationDetail extends RegistrationListItem {
  razaoSocial: string | null; cep: string; street: string; number: string; complement: string | null; neighborhood: string;
  email: string; phone: string; alreadyOpen: boolean; monthlyRevenueLabel: string; openingHours: string;
  deliveryRestrictions: string | null; notes: string | null; consentAt: string; cnpjCheckedAt: string | null;
  cnpjLookupError: string | null; decisionReason: string; decisionSource: 'system' | 'admin'; decidedAt: string;
  equipmentItems: { id: number; name: string; category: string }[]; history: HistoryEntry[];
}
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }
export interface DashboardData {
  daily: { day: string; count: number }[];
  totals: { total: number; today: number; approvedAutomatic: number; pendingManualReview: number; approvedManual: number; rejected: number };
  topEquipment: { id: number; name: string; requests: number }[];
}
export interface AdminSettings { business_name: string; app_download_url: string; app_download_enabled: string; whatsapp_url: string }
export interface AuditItem {
  id: number; registrationId: number | null; protocol: string | null; entityType: string; entityId: string | null; action: string;
  actorType: string; actorLabel: string | null; fromStatus: string | null; toStatus: string | null; details: Record<string, any>; createdAt: string;
}

export interface TrackingTriggerInfo { key: string; label: string; group: string; hint?: string; suggest?: { meta: string; tiktok: string } }
export interface TrackingAdminConfig {
  requireConsent: boolean;
  consentMode: 'hold' | 'after';
  meta: { enabled: boolean; pixelId: string; code: string };
  tiktok: { enabled: boolean; pixelId: string; code: string };
  triggers: Record<string, { enabled: boolean; meta: string; tiktok: string }>;
}
