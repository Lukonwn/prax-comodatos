import type { EquipmentItem } from '../types';

export const HERO_PHOTO = '/images/hero/hero-store.webp';
export const HERO_SRCSET = '/images/hero/hero-store-960.webp 960w, /images/hero/hero-store-1440.webp 1440w, /images/hero/hero-store.webp 1920w';
export const ABOUT_PHOTOS = ['/images/about/establishment-1.webp', '/images/about/establishment-2.webp'];

/** Fotografias usadas como cenário nos blocos de segmentos (equipamentos típicos de cada segmento). */
export const SEGMENT_PHOTOS: Record<string, string> = {
  mercados: '/images/equipment/refrigerator-triple.webp',
  bares: '/images/equipment/cooler.webp',
  restaurantes: '/images/equipment/tables.webp',
  conveniencias: '/images/equipment/refrigerator-single.webp',
  distribuidoras: '/images/equipment/freezer-horizontal.webp',
};

/** Imagem enviada pelo painel (/api/equipment/:id/image) ou fotografia cadastrada (.webp). Nunca reaproveita foto de outro item. */
export function equipmentSources(item: Pick<EquipmentItem, 'imageUrl'>): string[] {
  return item.imageUrl ? [item.imageUrl] : [];
}
