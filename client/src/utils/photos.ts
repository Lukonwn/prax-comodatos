import type { EquipmentItem } from '../types';

/** Arquivo fotográfico de cada categoria em client/public/images/equipment/<nome>.webp */
export const PHOTO_FILE: Record<string, string> = {
  'geladeira-1-porta': 'refrigerator-single',
  'geladeira-2-portas': 'refrigerator-double',
  'geladeira-3-portas': 'refrigerator-triple',
  'freezer-horizontal': 'freezer-horizontal',
  'balcao-refrigerado': 'refrigerated-counter',
  'expositor-refrigerado': 'display-cooler',
  cooler: 'cooler',
  'post-mix': 'post-mix',
  'expositor-balcao': 'countertop-display',
  mesa: 'tables',
  cadeira: 'chairs',
};

export const HERO_PHOTO = '/images/hero/hero-store.webp';
export const ABOUT_PHOTOS = ['/images/about/establishment-1.webp', '/images/about/establishment-2.webp'];

/**
 * Ordem de preferência: imagem enviada pelo painel > fotografia do repositório > imagem cadastrada (legado).
 * Quando nada carrega, o componente <Photo> mostra "Fotografia em breve".
 */
export function equipmentSources(item: Pick<EquipmentItem, 'category' | 'imageUrl'>): string[] {
  const uploaded = item.imageUrl?.startsWith('/api/equipment/') ? item.imageUrl : null;
  if (uploaded) return [uploaded];
  const file = PHOTO_FILE[item.category];
  return [file ? `/images/equipment/${file}.webp` : null, item.imageUrl].filter(Boolean) as string[];
}
