// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCENTS, THEME_COLOR_BY_MODE } from '../domain/theme';
import {
  applyTheme,
  DARK_MODE_MEDIA_QUERY,
  getSystemPrefersDark,
  watchSystemTheme,
} from './applyTheme';

describe('applyTheme', () => {
  beforeEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.cssText = '';
    document.head.replaceChildren();
  });

  it('sets data-theme, accent variables, and meta theme-color for light and dark themes', () => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#000000';
    document.head.append(meta);

    const lightResolved = applyTheme(
      { mode: 'light', accent: 'green' },
      true,
      document,
    );
    expect(lightResolved).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.green.light.accent);
    expect(
      document.documentElement.style.getPropertyValue('--accent-hover'),
    ).toBe(ACCENTS.green.light.hover);
    expect(
      document.documentElement.style.getPropertyValue('--text-on-accent'),
    ).toBe(ACCENTS.green.light.onAccent);
    expect(meta.getAttribute('content')).toBe(THEME_COLOR_BY_MODE.light);

    const darkResolved = applyTheme(
      { mode: 'dark', accent: 'terracotta' },
      false,
      document,
    );
    expect(darkResolved).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.terracotta.dark.accent);
    expect(
      document.documentElement.style.getPropertyValue('--accent-hover'),
    ).toBe(ACCENTS.terracotta.dark.hover);
    expect(
      document.documentElement.style.getPropertyValue('--text-on-accent'),
    ).toBe(ACCENTS.terracotta.dark.onAccent);
    expect(meta.getAttribute('content')).toBe(THEME_COLOR_BY_MODE.dark);
  });

  it('resolves system mode using prefersDark and works without meta theme-color', () => {
    expect(
      applyTheme({ mode: 'system', accent: 'blue' }, true, document),
    ).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.blue.dark.accent);

    expect(
      applyTheme({ mode: 'system', accent: 'blue' }, false, document),
    ).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.blue.light.accent);
  });
});

describe('system theme media query helpers', () => {
  it('handles missing or throwing matchMedia without error', () => {
    expect(getSystemPrefersDark({})).toBe(false);
    expect(
      getSystemPrefersDark({
        matchMedia: () => {
          throw new Error('unsupported');
        },
      }),
    ).toBe(false);

    const stop = watchSystemTheme(vi.fn(), {});
    expect(() => stop()).not.toThrow();
  });

  it('reads prefersDark and notifies on change with addEventListener', () => {
    let listener: ((event: MediaQueryListEvent) => void) | null = null;
    const addEventListener = vi.fn(
      (_type: string, cb: (event: MediaQueryListEvent) => void) => {
        listener = cb;
      },
    );
    const removeEventListener = vi.fn();

    const fakeWin = {
      matchMedia: vi.fn((query: string) => {
        expect(query).toBe(DARK_MODE_MEDIA_QUERY);
        return {
          matches: true,
          media: query,
          addEventListener,
          removeEventListener,
        } as unknown as MediaQueryList;
      }),
    };

    expect(getSystemPrefersDark(fakeWin)).toBe(true);

    const onChange = vi.fn();
    const stop = watchSystemTheme(onChange, fakeWin);
    expect(addEventListener).toHaveBeenCalledTimes(1);

    listener!({ matches: false } as MediaQueryListEvent);
    listener!({ matches: true } as MediaQueryListEvent);
    expect(onChange).toHaveBeenNthCalledWith(1, false);
    expect(onChange).toHaveBeenNthCalledWith(2, true);

    stop();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
  });

  it('falls back to addListener/removeListener when addEventListener is absent', () => {
    let listener: ((event: MediaQueryListEvent) => void) | null = null;
    const addListener = vi.fn((cb: (event: MediaQueryListEvent) => void) => {
      listener = cb;
    });
    const removeListener = vi.fn();

    const fakeWin = {
      matchMedia: () =>
        ({
          matches: false,
          addListener,
          removeListener,
        }) as unknown as MediaQueryList,
    };

    const onChange = vi.fn();
    const stop = watchSystemTheme(onChange, fakeWin);

    listener!({ matches: true } as MediaQueryListEvent);
    expect(onChange).toHaveBeenCalledWith(true);

    stop();
    expect(removeListener).toHaveBeenCalledTimes(1);
  });
});
