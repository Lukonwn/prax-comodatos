export const CATEGORIES = [
  { slug: 'geladeira-1-porta', label: 'Geladeiras verticais de uma porta' },
  { slug: 'geladeira-2-portas', label: 'Geladeiras verticais de duas portas' },
  { slug: 'geladeira-3-portas', label: 'Geladeiras verticais de três portas' },
  { slug: 'balcao-refrigerado', label: 'Balcões refrigerados' },
  { slug: 'expositor', label: 'Expositores' },
  { slug: 'cooler', label: 'Coolers' },
  { slug: 'post-mix', label: 'Post-Mix' },
  { slug: 'mesa', label: 'Mesas' },
  { slug: 'cadeira', label: 'Cadeiras' },
] as const;

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
