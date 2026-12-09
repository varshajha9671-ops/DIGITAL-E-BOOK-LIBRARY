export type Prefs = { size: number; family: 'serif' | 'sans'; leading: number; width: number; theme: 'light' | 'dark' | 'sepia' };
export const DEFAULT_PREFS: Prefs = { size: 20, family: 'serif', leading: 1.8, width: 68, theme: 'light' };
export const THEMES = {
  light: { bg: '#FFFFFF', fg: '#1A1F2E' },
  dark: { bg: '#12172A', fg: '#E6E9F2' },
  sepia: { bg: '#F4ECD8', fg: '#3B2F1E' },
};
