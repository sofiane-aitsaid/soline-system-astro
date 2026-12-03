import * as simpleIcons from 'simple-icons';
import { ui } from './content';

// Icône générique pour les outils sans logo disponible.
const MAIL = { path: 'M2 5h20v14H2zm2 2v.5l8 5.5 8-5.5V7zm16 3.2-8 5.4-8-5.4V17h16z', hex: '12161C' };
const logosByName = ui.toolLogos as Record<string, string[]>;

const iconFor = (slug: string) => {
  if (slug === 'mail') return MAIL;
  const key = 'si' + slug.charAt(0).toUpperCase() + slug.slice(1);
  return (simpleIcons as Record<string, any>)[key] ?? null;
};

/** Logo (chemin SVG 24×24) d'un outil cité dans site.json, ou null. */
export const toolIcon = (name: string): { path: string; hex: string } | null =>
  (logosByName[name] ?? []).map(iconFor).filter(Boolean)[0] ?? null;
