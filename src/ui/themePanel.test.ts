// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCENT_IDS, ACCENTS, type ThemeSettings } from '../domain/theme';
import { THEME_STORAGE_KEY } from '../storage/themeStorage';
import { installDialogPolyfill } from './testing/dialogPolyfill';
import { renderThemePanel } from './themePanel';

function hexToRgbCss(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

describe('renderThemePanel', () => {
  it('renders Wygląd h3, Motyw and Kolor akcentu fieldsets with labels and swatches', () => {
    const container = document.createElement('div');
    renderThemePanel(
      container,
      {
        settings: { mode: 'system', accent: 'brown' },
        resolvedMode: 'light',
      },
      vi.fn(),
    );

    const heading = container.querySelector('h3');
    expect(heading?.textContent).toBe('Wygląd');

    const fieldsets = Array.from(container.querySelectorAll('fieldset'));
    expect(fieldsets).toHaveLength(2);
    expect(fieldsets.map((fs) => fs.querySelector('legend')?.textContent)).toEqual([
      'Motyw',
      'Kolor akcentu',
    ]);

    const modeLabels = Array.from(
      fieldsets[0].querySelectorAll<HTMLLabelElement>('label'),
    );
    expect(modeLabels.map((label) => label.textContent)).toEqual([
      'Systemowy',
      'Jasny',
      'Ciemny',
    ]);
    expect(
      fieldsets[0].querySelector<HTMLInputElement>(
        'input[name="theme-mode"]:checked',
      )?.value,
    ).toBe('system');
    expect(modeLabels[0].classList.contains('theme-option--selected')).toBe(true);
    expect(modeLabels[1].classList.contains('theme-option--selected')).toBe(false);

    const accentLabels = Array.from(
      fieldsets[1].querySelectorAll<HTMLLabelElement>('label'),
    );
    expect(accentLabels.map((label) => label.textContent)).toEqual([
      'Brązowy',
      'Zielony',
      'Niebieski',
      'Bordowy',
      'Ceglasty',
    ]);

    const swatches = Array.from(
      fieldsets[1].querySelectorAll<HTMLSpanElement>('.theme-swatch'),
    );
    expect(swatches).toHaveLength(5);
    ACCENT_IDS.forEach((accentId, index) => {
      expect(swatches[index].getAttribute('aria-hidden')).toBe('true');
      expect(swatches[index].style.backgroundColor).toBe(
        hexToRgbCss(ACCENTS[accentId].light.accent),
      );
    });

    const alert = container.querySelector<HTMLElement>('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.hidden).toBe(true);
    expect(alert?.textContent).toBe('');
  });

  it('calls onChange, updates swatches for resolved mode, and preserves focus on update', () => {
    const container = document.createElement('div');
    document.body.append(container);
    let settings: ThemeSettings = { mode: 'system', accent: 'brown' };
    const onChange = vi.fn((next: ThemeSettings) => {
      settings = next;
      panel.update({
        settings,
        resolvedMode: settings.mode === 'dark' ? 'dark' : 'light',
      });
    });

    const panel = renderThemePanel(
      container,
      { settings, resolvedMode: 'light' },
      onChange,
    );

    const darkRadio = container.querySelector<HTMLInputElement>(
      'input[name="theme-mode"][value="dark"]',
    )!;
    darkRadio.focus();
    darkRadio.checked = true;
    darkRadio.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onChange).toHaveBeenCalledWith({ mode: 'dark', accent: 'brown' });
    expect(document.activeElement).toBe(darkRadio);
    expect(
      darkRadio.closest('label')?.classList.contains('theme-option--selected'),
    ).toBe(true);

    const swatches = Array.from(
      container.querySelectorAll<HTMLSpanElement>('.theme-swatch'),
    );
    ACCENT_IDS.forEach((accentId, index) => {
      expect(swatches[index].style.backgroundColor).toBe(
        hexToRgbCss(ACCENTS[accentId].dark.accent),
      );
    });

    const blueRadio = container.querySelector<HTMLInputElement>(
      'input[name="theme-accent"][value="blue"]',
    )!;
    blueRadio.focus();
    blueRadio.checked = true;
    blueRadio.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onChange).toHaveBeenCalledWith({ mode: 'dark', accent: 'blue' });
    expect(document.activeElement).toBe(blueRadio);

    container.remove();
  });

  it('displays error message safely in role=alert and clears it on next update', () => {
    const container = document.createElement('div');
    const panel = renderThemePanel(
      container,
      {
        settings: { mode: 'light', accent: 'brown' },
        resolvedMode: 'light',
        errorMessage: '<b>Nie udało się zapisać wyglądu w przeglądarce.</b>',
      },
      vi.fn(),
    );

    const alert = container.querySelector<HTMLElement>('[role="alert"]')!;
    expect(alert.hidden).toBe(false);
    expect(alert.textContent).toBe(
      '<b>Nie udało się zapisać wyglądu w przeglądarce.</b>',
    );
    expect(alert.querySelector('b')).toBeNull();

    panel.update({
      settings: { mode: 'light', accent: 'green' },
      resolvedMode: 'light',
      errorMessage: null,
    });
    expect(alert.hidden).toBe(true);
    expect(alert.textContent).toBe('');
  });
});

describe('Settings theme integration in main.ts', () => {
  const originalMatchMedia = window.matchMedia;
  let uninstallDialogPolyfill: (() => void) | null = null;

  afterEach(() => {
    uninstallDialogPolyfill?.();
    uninstallDialogPolyfill = null;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
    document.body.replaceChildren();
    document.head.replaceChildren();
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.cssText = '';
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  async function bootApp() {
    vi.resetModules();
    uninstallDialogPolyfill = installDialogPolyfill();
    document.head.replaceChildren();
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = '#f5f1e8';
    document.head.append(meta);
    document.body.replaceChildren();
    const app = document.createElement('div');
    app.id = 'app';
    document.body.append(app);
    await import('../main');
    return { meta };
  }

  it('places Wygląd above Kopia zapasowa, focuses checked mode, does not write on startup, and reacts to system theme only in system mode', async () => {
    let mediaListener: ((event: MediaQueryListEvent) => void) | null = null;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn(() => ({
        matches: false,
        media: '(prefers-color-scheme: dark)',
        addEventListener: (
          _type: string,
          cb: (event: MediaQueryListEvent) => void,
        ) => {
          mediaListener = cb;
        },
        removeEventListener: vi.fn(),
      })),
    });

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const { meta } = await bootApp();

    expect(setItemSpy).not.toHaveBeenCalled();
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(meta.getAttribute('content')).toBe('#f5f1e8');

    const settingsTrigger =
      document.querySelector<HTMLButtonElement>('.settings-trigger')!;
    settingsTrigger.click();

    const sections = Array.from(
      document.querySelectorAll<HTMLElement>('.settings-section'),
    );
    expect(sections.map((section) => section.querySelector('h3')?.textContent)).toEqual([
      'Wygląd',
      'Kopia zapasowa',
    ]);

    const systemRadio = document.querySelector<HTMLInputElement>(
      'input[name="theme-mode"][value="system"]',
    )!;
    expect(document.activeElement).toBe(systemRadio);

    mediaListener!({ matches: true } as MediaQueryListEvent);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(meta.getAttribute('content')).toBe('#17140f');
    const firstSwatch =
      document.querySelector<HTMLSpanElement>('.theme-swatch')!;
    expect(firstSwatch.style.backgroundColor).toBe(
      hexToRgbCss(ACCENTS.brown.dark.accent),
    );

    const lightRadio = document.querySelector<HTMLInputElement>(
      'input[name="theme-mode"][value="light"]',
    )!;
    lightRadio.checked = true;
    lightRadio.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ mode: 'light', accent: 'brown' }),
    );

    mediaListener!({ matches: true } as MediaQueryListEvent);
    expect(document.documentElement.dataset.theme).toBe('light');

    const closeButton =
      document.querySelector<HTMLButtonElement>('#settings-dialog .app-dialog-close')!;
    closeButton.click();
    settingsTrigger.click();
    expect(document.activeElement).toBe(lightRadio);
  });

  it('applies theme in memory and shows alert when saving fails, then clears alert after successful save', async () => {
    await bootApp();

    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementationOnce(() => {
        throw new Error('QuotaExceededError');
      });

    const settingsTrigger =
      document.querySelector<HTMLButtonElement>('.settings-trigger')!;
    settingsTrigger.click();

    const darkRadio = document.querySelector<HTMLInputElement>(
      'input[name="theme-mode"][value="dark"]',
    )!;
    darkRadio.checked = true;
    darkRadio.dispatchEvent(new Event('change', { bubbles: true }));

    expect(document.documentElement.dataset.theme).toBe('dark');
    const alert = document.querySelector<HTMLElement>(
      '.theme-section [role="alert"]',
    )!;
    expect(alert.hidden).toBe(false);
    expect(alert.textContent).toBe(
      'Nie udało się zapisać wyglądu w przeglądarce.',
    );

    setItemSpy.mockRestore();

    const greenRadio = document.querySelector<HTMLInputElement>(
      'input[name="theme-accent"][value="green"]',
    )!;
    greenRadio.checked = true;
    greenRadio.dispatchEvent(new Event('change', { bubbles: true }));

    expect(alert.hidden).toBe(true);
    expect(alert.textContent).toBe('');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ mode: 'dark', accent: 'green' }),
    );
  });

  it('does not include theme in backup export and does not change theme on backup import', async () => {
    window.localStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: 'dark', accent: 'burgundy' }),
    );
    await bootApp();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.burgundy.dark.accent);

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    const settingsTrigger =
      document.querySelector<HTMLButtonElement>('.settings-trigger')!;
    settingsTrigger.click();

    const fileInput =
      document.querySelector<HTMLInputElement>('.backup-file-input')!;
    const backupPayload = JSON.stringify({
      app: 'menu',
      version: 2,
      dishes: [{ id: 'd1', name: 'Zupa', ingredients: ['woda'] }],
      pantry: ['woda'],
      shopping: { dishIds: [], bought: [], custom: [] },
    });
    const file = new File([backupPayload], 'kopia.json', {
      type: 'application/json',
    });
    Object.defineProperty(file, 'text', {
      configurable: true,
      value: () => Promise.resolve(backupPayload),
    });
    Object.defineProperty(fileInput, 'files', {
      configurable: true,
      value: [file],
    });
    fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    await Promise.resolve();
    await Promise.resolve();

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(
      document.documentElement.style.getPropertyValue('--accent'),
    ).toBe(ACCENTS.burgundy.dark.accent);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe(
      JSON.stringify({ mode: 'dark', accent: 'burgundy' }),
    );
  });
});
