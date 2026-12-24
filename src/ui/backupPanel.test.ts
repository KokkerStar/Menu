// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackup } from '../domain/backup';
import type { Dish } from '../domain/dish';
import type { WeekPlan } from '../domain/weekPlan';
import { loadDishes, saveDishes } from '../storage/dishStorage';
import { savePantry } from '../storage/pantryStorage';
import { loadShopping, saveShopping } from '../storage/shoppingStorage';
import {
  loadWeekPlan,
  saveWeekPlan,
  WEEK_PLAN_STORAGE_KEY,
} from '../storage/weekPlanStorage';
import { renderBackupPanel } from './backupPanel';
import { installDialogPolyfill } from './testing/dialogPolyfill';

function createMockFile(content: string | Error, name = 'menu-kopia-2026-12-18.json'): File {
  const file = new File(
    [content instanceof Error ? '' : content],
    name,
    { type: 'application/json' },
  );

  Object.defineProperty(file, 'text', {
    configurable: true,
    value:
      content instanceof Error
        ? () => Promise.reject(content)
        : () => Promise.resolve(content),
  });

  return file;
}

function selectFile(fileInput: HTMLInputElement, file: File): void {
  Object.defineProperty(fileInput, 'files', {
    configurable: true,
    value: [file],
  });
  fileInput.dispatchEvent(new Event('change', { bubbles: true }));
}

async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
}

describe('renderBackupPanel', () => {
  it('renders heading, description, action buttons, hidden json file input, and status region', () => {
    const container = document.createElement('div');
    renderBackupPanel(container, {
      onExport: vi.fn(),
      onImport: vi.fn(() => null),
    });

    const heading = container.querySelector('h3');
    const description = container.querySelector<HTMLParagraphElement>(
      '.backup-description',
    );
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button[type="button"]'));
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]');
    const status = container.querySelector<HTMLElement>('[role="status"]');

    expect(container.querySelector('h2')).toBeNull();
    expect(heading?.textContent).toBe('Kopia zapasowa');
    expect(description?.textContent).toBe(
      'Kopia obejmuje dania, „Mam w domu”, listę zakupów i plan tygodnia.',
    );
    expect(heading?.nextElementSibling).toBe(description);
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Pobierz kopię',
      'Wczytaj kopię',
    ]);
    expect(fileInput).not.toBeNull();
    expect(fileInput?.hidden).toBe(true);
    expect(fileInput?.accept).toBe('.json,application/json');
    expect(status).not.toBeNull();
    expect(status?.textContent).toBe('');
  });

  it('calls onExport when clicking export button and opens file picker on import button click', () => {
    const container = document.createElement('div');
    const onExport = vi.fn();
    renderBackupPanel(container, {
      onExport,
      onImport: vi.fn(() => null),
    });

    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('button'));
    const exportButton = buttons.find((button) => button.textContent === 'Pobierz kopię');
    const importButton = buttons.find((button) => button.textContent === 'Wczytaj kopię');
    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const clickSpy = vi.spyOn(fileInput, 'click');

    exportButton!.click();
    expect(onExport).toHaveBeenCalledTimes(1);

    importButton!.click();
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('passes file text to onImport, displays returned status safely, and clears file input', async () => {
    const container = document.createElement('div');
    const onImport = vi.fn<(text: string) => string | null>(
      () => '<b>Wczytano dania: 2.</b>',
    );
    renderBackupPanel(container, {
      onExport: vi.fn(),
      onImport,
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const valueSetter = vi.spyOn(fileInput, 'value', 'set');

    selectFile(fileInput, createMockFile('{"app":"menu","version":1,"dishes":[]}'));
    await flushMicrotasks();

    expect(onImport).toHaveBeenCalledWith('{"app":"menu","version":1,"dishes":[]}');
    const status = container.querySelector<HTMLElement>('[role="status"]')!;
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe('<b>Wczytano dania: 2.</b>');
    expect(status.querySelector('b')).toBeNull();
    expect(valueSetter).toHaveBeenCalledWith('');
    expect(fileInput.value).toBe('');
  });

  it('clears previous status message when onImport returns null', async () => {
    const container = document.createElement('div');
    const onImport = vi
      .fn<(text: string) => string | null>()
      .mockReturnValueOnce('Wczytano dania: 1.')
      .mockReturnValueOnce(null);

    renderBackupPanel(container, {
      onExport: vi.fn(),
      onImport,
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const status = container.querySelector<HTMLElement>('[role="status"]')!;

    selectFile(fileInput, createMockFile('first'));
    await flushMicrotasks();
    expect(status.textContent).toBe('Wczytano dania: 1.');
    expect(status.hidden).toBe(false);

    selectFile(fileInput, createMockFile('second'));
    await flushMicrotasks();
    expect(status.textContent).toBe('');
    expect(status.hidden).toBe(true);
  });

  it('shows read error message and clears file input when file cannot be read', async () => {
    const container = document.createElement('div');
    const onImport = vi.fn<(text: string) => string | null>(() => 'OK');

    renderBackupPanel(container, {
      onExport: vi.fn(),
      onImport,
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const valueSetter = vi.spyOn(fileInput, 'value', 'set');

    selectFile(fileInput, createMockFile(new Error('Disk read failed')));
    await flushMicrotasks();

    const status = container.querySelector<HTMLElement>('[role="status"]')!;
    expect(onImport).not.toHaveBeenCalled();
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe('Nie udało się odczytać pliku.');
    expect(valueSetter).toHaveBeenCalledWith('');
    expect(fileInput.value).toBe('');
  });

  it('clears displayed status message when clearStatus is called', async () => {
    const container = document.createElement('div');
    const onImport = vi.fn<(text: string) => string | null>(
      () => 'Wczytano dania: 3.',
    );

    const panel = renderBackupPanel(container, {
      onExport: vi.fn(),
      onImport,
    });

    const fileInput = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const status = container.querySelector<HTMLElement>('[role="status"]')!;

    selectFile(fileInput, createMockFile('{"app":"menu","version":1,"dishes":[]}'));
    await flushMicrotasks();
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe('Wczytano dania: 3.');

    panel.clearStatus();
    expect(status.hidden).toBe(true);
    expect(status.textContent).toBe('');

    selectFile(fileInput, createMockFile(new Error('Read error')));
    await flushMicrotasks();
    expect(status.hidden).toBe(false);
    expect(status.textContent).toBe('Nie udało się odczytać pliku.');

    panel.clearStatus();
    expect(status.hidden).toBe(true);
    expect(status.textContent).toBe('');
  });
});

describe('backup import and export in main.ts', () => {
  const pasta: Dish = {
    id: 'pasta',
    name: 'Spaghetti',
    ingredients: ['makaron 500 g'],
  };
  const soup: Dish = { id: 'soup', name: 'Zupa', ingredients: ['bulion 1 l'] };
  const emptyShopping = { dishIds: [], bought: [], custom: [] };
  let restorePolyfill: (() => void) | null = null;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    restorePolyfill?.();
    restorePolyfill = null;
    document.body.replaceChildren();
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  async function bootApp(): Promise<void> {
    vi.resetModules();
    restorePolyfill = installDialogPolyfill();
    const app = document.createElement('div');
    app.id = 'app';
    document.body.replaceChildren(app);
    await import('../main');
  }

  async function importText(text: string): Promise<string> {
    selectFile(
      document.querySelector<HTMLInputElement>('.backup-file-input')!,
      createMockFile(text),
    );
    await flushMicrotasks();
    return document.querySelector('.backup-status')?.textContent ?? '';
  }

  function backupV3(weekPlan: WeekPlan): string {
    return createBackup({
      dishes: [pasta, soup],
      pantry: ['makaron 300 g'],
      shopping: { dishIds: [], bought: ['makaron'], custom: ['kawa'] },
      weekPlan,
    });
  }

  function storageSnapshot(): Record<string, string> {
    return { ...window.localStorage };
  }

  const shownAmounts = () =>
    Array.from(document.querySelectorAll('.shopping-list-items > li'), (li) =>
      [
        li.querySelector('.shopping-list-ingredient')?.textContent,
        li.querySelector('.shopping-list-amount')?.textContent ?? '',
      ].join(' ').trim(),
    );

  it('restores the week plan and its shopping list from version 3', async () => {
    saveDishes(window.localStorage, []);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await bootApp();

    const plan: WeekPlan = { 'mon-lunch': 'pasta', 'tue-lunch': 'pasta' };
    expect(await importText(backupV3(plan))).toBe(
      'Wczytano dania: 2, w domu: 1, lista zakupów i plan tygodnia.',
    );

    expect(confirm.mock.calls[0][0]).toContain('plan tygodnia');
    expect(confirm.mock.calls[0][0]).toContain('pola planu: 2');
    expect(loadWeekPlan(window.localStorage)).toEqual(plan);
    expect(loadShopping(window.localStorage).bought).toEqual(['makaron']);
    expect(shownAmounts()).toEqual(['makaron 700 g', 'kawa']);
    expect(document.querySelectorAll('.week-plan-slot--filled')).toHaveLength(2);
  });

  it('replaces the current plan with an empty one from version 3', async () => {
    saveDishes(window.localStorage, [pasta]);
    saveWeekPlan(window.localStorage, { 'fri-dinner': 'pasta' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await bootApp();

    await importText(backupV3({}));
    expect(loadWeekPlan(window.localStorage)).toEqual({});
  });

  it('keeps the plan for versions 1 and 2, dropping only missing dishes', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const files = [
      { app: 'menu', version: 1, dishes: [pasta] },
      {
        app: 'menu',
        version: 2,
        dishes: [pasta],
        pantry: [],
        shopping: emptyShopping,
      },
    ];

    for (const file of files) {
      saveDishes(window.localStorage, [pasta, soup]);
      saveWeekPlan(window.localStorage, {
        'mon-lunch': 'pasta',
        'tue-lunch': 'soup',
      });
      await bootApp();

      expect(await importText(JSON.stringify(file))).toMatch(
        /Starsza kopia .*planu tygodnia\.$/,
      );
      expect(loadWeekPlan(window.localStorage)).toEqual({ 'mon-lunch': 'pasta' });
      restorePolyfill?.();
    }
  });

  it('changes nothing on an invalid file, cancel, or save failure', async () => {
    saveDishes(window.localStorage, [soup]);
    savePantry(window.localStorage, ['sól']);
    saveShopping(window.localStorage, { ...emptyShopping, custom: ['chleb'] });
    saveWeekPlan(window.localStorage, { 'fri-dinner': 'soup' });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await bootApp();
    const before = storageSnapshot();
    const shownBefore = shownAmounts();
    const file = backupV3({ 'mon-lunch': 'pasta' });

    expect(await importText(file.replace('mon-lunch', 'mon-brunch'))).toBe(
      'To nie jest poprawny plik kopii Menu.',
    );
    expect(confirm).not.toHaveBeenCalled();

    expect(await importText(file)).toBe('');
    expect(confirm).toHaveBeenCalledTimes(1);

    confirm.mockReturnValue(true);
    const originalSetItem = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (
      this: Storage,
      key: string,
      value: string,
    ) {
      if (key === WEEK_PLAN_STORAGE_KEY) {
        throw new Error('QuotaExceededError');
      }
      originalSetItem.call(this, key, value);
    });
    expect(await importText(file)).toBe(
      'Nie udało się zapisać danych w przeglądarce.',
    );

    expect(storageSnapshot()).toEqual(before);
    expect(loadDishes(window.localStorage)).toEqual([soup]);
    expect(shownAmounts()).toEqual(shownBefore);
  });

  it('exports the current week plan', async () => {
    saveDishes(window.localStorage, [pasta]);
    saveWeekPlan(window.localStorage, { 'sat-lunch': 'pasta' });
    const blobs: Blob[] = [];
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    URL.createObjectURL = (blob) => {
      blobs.push(blob as Blob);
      return 'blob:kopia';
    };
    URL.revokeObjectURL = () => undefined;
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    try {
      await bootApp();
      document.querySelector<HTMLButtonElement>('.backup-export')?.click();
    } finally {
      URL.createObjectURL = originalCreate;
      URL.revokeObjectURL = originalRevoke;
    }

    expect(blobs).toHaveLength(1);
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blobs[0]);
    });
    expect(JSON.parse(text)).toMatchObject({
      version: 3,
      weekPlan: { slots: { 'sat-lunch': 'pasta' } },
    });
  });
});
