// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderBackupPanel } from './backupPanel';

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
      'Kopia obejmuje dania, „Mam w domu” i listę zakupów.',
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
