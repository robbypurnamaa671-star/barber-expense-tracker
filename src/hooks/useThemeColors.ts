import { useEffect, useState } from 'react';
import { useSettings } from './useSettings';

const read = () => {
  const s = getComputedStyle(document.documentElement);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return {
    income: v('--income') || '#43b581',
    expense: v('--expense') || '#e47777',
    muted: v('--muted') || '#929b94',
    border: v('--border') || '#2a332d',
    card: v('--card') || '#1a211d',
    elevated: v('--card-elevated') || '#212923',
    foreground: v('--foreground') || '#f4f6f3',
  };
};

/** Resolved theme colors for SVG charts (SVG attributes can't rely on CSS variables everywhere). */
export function useThemeColors() {
  const { settings } = useSettings();
  const [colors, setColors] = useState(read);
  useEffect(() => {
    const id = requestAnimationFrame(() => setColors(read()));
    return () => cancelAnimationFrame(id);
  }, [settings.theme]);
  return colors;
}
