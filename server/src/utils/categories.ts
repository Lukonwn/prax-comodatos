export const CATEGORIES = [
  { slug: 'geladeira-1-porta', label: 'Geladeira expositora de uma porta', group: 'vertical' },
  { slug: 'geladeira-2-portas', label: 'Geladeira expositora de duas portas', group: 'vertical' },
  { slug: 'geladeira-3-portas', label: 'Geladeira expositora de três portas', group: 'vertical' },
  { slug: 'freezer-horizontal', label: 'Freezer horizontal', group: 'horizontal' },
  { slug: 'balcao-refrigerado', label: 'Balcão refrigerado', group: 'horizontal' },
  { slug: 'expositor-refrigerado', label: 'Expositor refrigerado', group: 'horizontal' },
  { slug: 'cooler', label: 'Cooler', group: 'comercial' },
  { slug: 'post-mix', label: 'Post-Mix', group: 'comercial' },
  { slug: 'expositor-balcao', label: 'Expositor de balcão', group: 'comercial' },
  { slug: 'mesa', label: 'Mesa', group: 'estrutura' },
  { slug: 'cadeira', label: 'Cadeira', group: 'estrutura' },
] as const;

export const CATEGORY_GROUPS = [
  { slug: 'vertical', label: 'Refrigeração vertical', text: 'Geladeiras expositoras de uma, duas e três portas.' },
  { slug: 'horizontal', label: 'Refrigeração horizontal', text: 'Freezers, balcões e expositores refrigerados.' },
  { slug: 'comercial', label: 'Equipamentos comerciais', text: 'Coolers, Post-Mix e expositores de balcão.' },
  { slug: 'estrutura', label: 'Estrutura para estabelecimentos', text: 'Mesas e cadeiras para acomodar seus clientes.' },
] as const;

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
