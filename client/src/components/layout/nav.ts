export const NAV = [
  { id: 'inicio', href: '/#inicio', label: 'Início' },
  { id: 'equipamentos', href: '/#equipamentos', label: 'Equipamentos' },
  { id: 'como-funciona', href: '/#como-funciona', label: 'Como funciona' },
  { id: 'sobre', href: '/#sobre', label: 'Sobre' },
  { id: 'contato', href: '/#contato', label: 'Contato' },
] as const;
export const SECTION_IDS = NAV.map((n) => n.id) as string[];
