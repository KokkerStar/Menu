import {
  ACCENTS,
  resolveMode,
  THEME_COLOR_BY_MODE,
  type ResolvedThemeMode,
  type ThemeSettings,
} from '../domain/theme';

export const DARK_MODE_MEDIA_QUERY = '(prefers-color-scheme: dark)';

type MatchMediaWindow = {
  matchMedia?: (query: string) => MediaQueryList;
};

export function getSystemPrefersDark(
  win: MatchMediaWindow | undefined = typeof window !== 'undefined'
    ? window
    : undefined,
): boolean {
  if (!win || typeof win.matchMedia !== 'function') {
    return false;
  }

  try {
    return Boolean(win.matchMedia(DARK_MODE_MEDIA_QUERY).matches);
  } catch {
    return false;
  }
}

export function watchSystemTheme(
  onChange: (prefersDark: boolean) => void,
  win: MatchMediaWindow | undefined = typeof window !== 'undefined'
    ? window
    : undefined,
): () => void {
  if (!win || typeof win.matchMedia !== 'function') {
    return () => {};
  }

  let mediaQuery: MediaQueryList;
  try {
    mediaQuery = win.matchMedia(DARK_MODE_MEDIA_QUERY);
  } catch {
    return () => {};
  }

  const handleChange = (event: MediaQueryListEvent) => {
    const prefersDark =
      typeof event.matches === 'boolean' ? event.matches : mediaQuery.matches;
    onChange(Boolean(prefersDark));
  };

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }

  if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(handleChange);
    return () => {
      mediaQuery.removeListener(handleChange);
    };
  }

  return () => {};
}

export function applyTheme(
  settings: ThemeSettings,
  prefersDark: boolean,
  doc: Document = document,
): ResolvedThemeMode {
  const resolved = resolveMode(settings.mode, prefersDark);
  const palette = ACCENTS[settings.accent][resolved];
  const root = doc.documentElement;

  root.dataset.theme = resolved;
  root.style.setProperty('--accent', palette.accent);
  root.style.setProperty('--accent-hover', palette.hover);
  root.style.setProperty('--text-on-accent', palette.onAccent);

  const meta = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', THEME_COLOR_BY_MODE[resolved]);
  }

  return resolved;
}
