// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderCookedPanel } from './cookedPanel';

describe('renderCookedPanel', () => {
  it('renders group role, aria-label, heading, items with checkboxes, and action buttons', () => {
    const container = document.createElement('div');

    renderCookedPanel(container, {
      dishName: 'Jajecznica',
      items: [
        { key: 'jajka', label: 'jajka 6 szt.' },
        { key: 'masło', label: 'masło 200 g' },
        { key: 'sól', label: 'sól' },
      ],
      checkedKeys: [],
      errorMessage: null,
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });

    const group = container.querySelector('[role="group"]');
    expect(group).not.toBeNull();
    expect(group?.getAttribute('aria-label')).toBe(
      'Co się skończyło: Jajecznica',
    );
    expect(group?.querySelector('.cooked-panel-heading')?.textContent).toBe(
      'Co się skończyło?',
    );

    const checkboxes = container.querySelectorAll<HTMLInputElement>(
      'input[type="checkbox"].cooked-panel-checkbox',
    );
    expect(checkboxes).toHaveLength(3);
    expect(Array.from(checkboxes, (cb) => cb.checked)).toEqual([
      false,
      false,
      false,
    ]);
    expect(Array.from(checkboxes, (cb) => cb.dataset.itemKey)).toEqual([
      'jajka',
      'masło',
      'sól',
    ]);

    const labels = container.querySelectorAll('.cooked-panel-label');
    expect(Array.from(labels, (el) => el.textContent)).toEqual([
      'jajka 6 szt.',
      'masło 200 g',
      'sól',
    ]);

    const saveButton = container.querySelector<HTMLButtonElement>(
      'button.cooked-panel-save',
    );
    const cancelButton = container.querySelector<HTMLButtonElement>(
      'button.cooked-panel-cancel',
    );
    expect(saveButton?.type).toBe('button');
    expect(saveButton?.textContent).toBe('Zapisz');
    expect(cancelButton?.type).toBe('button');
    expect(cancelButton?.textContent).toBe('Anuluj');
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it('checks checkboxes matching checkedKeys and calls onToggle, onSave, and onCancel', () => {
    const container = document.createElement('div');
    document.body.append(container);
    try {
      const onToggle = vi.fn<(key: string, checked: boolean) => void>();
      const onSave = vi.fn();
      const onCancel = vi.fn();

      renderCookedPanel(container, {
        dishName: 'Naleśniki',
        items: [
          { key: 'mąka', label: 'mąka 1 kg' },
          { key: 'jajka', label: 'jajka 6 szt.' },
        ],
        checkedKeys: ['jajka'],
        errorMessage: null,
        onToggle,
        onSave,
        onCancel,
      });

      const checkboxes = container.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"].cooked-panel-checkbox',
      );
      expect(checkboxes[0].checked).toBe(false);
      expect(checkboxes[1].checked).toBe(true);

      checkboxes[0].click();
      checkboxes[1].click();

      expect(onToggle).toHaveBeenCalledTimes(2);
      expect(onToggle).toHaveBeenNthCalledWith(1, 'mąka', true);
      expect(onToggle).toHaveBeenNthCalledWith(2, 'jajka', false);

      container
        .querySelector<HTMLButtonElement>('button.cooked-panel-save')!
        .click();
      container
        .querySelector<HTMLButtonElement>('button.cooked-panel-cancel')!
        .click();

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(1);
    } finally {
      container.remove();
    }
  });

  it('renders errorMessage in role=alert when provided and hides it when null or empty', () => {
    const container = document.createElement('div');

    renderCookedPanel(container, {
      dishName: 'Jajecznica',
      items: [{ key: 'jajka', label: 'jajka' }],
      checkedKeys: ['jajka'],
      errorMessage: 'Nie udało się zapisać danych w przeglądarce.',
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });

    const alert = container.querySelector('[role="alert"]');
    expect(alert).not.toBeNull();
    expect(alert?.textContent).toBe(
      'Nie udało się zapisać danych w przeglądarce.',
    );

    renderCookedPanel(container, {
      dishName: 'Jajecznica',
      items: [{ key: 'jajka', label: 'jajka' }],
      checkedKeys: ['jajka'],
      errorMessage: '',
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });

    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it('inserts dishName, item labels, and errorMessage safely without parsing HTML', () => {
    const container = document.createElement('div');

    renderCookedPanel(container, {
      dishName: '<img src=x onerror=alert(1)>',
      items: [{ key: 'ser', label: '<b>ser</b>' }],
      checkedKeys: [],
      errorMessage: '<script>alert(1)</script>',
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(
      container.querySelector('[role="group"]')?.getAttribute('aria-label'),
    ).toBe('Co się skończyło: <img src=x onerror=alert(1)>');
    expect(container.querySelector('.cooked-panel-item-text')?.textContent).toBe(
      '<b>ser</b>',
    );
    expect(container.querySelector('[role="alert"]')?.textContent).toBe(
      '<script>alert(1)</script>',
    );
  });

  it('renders optional clearedSlotLabel notice and escapes HTML safely', () => {
    const container = document.createElement('div');

    renderCookedPanel(container, {
      dishName: 'Zupa pomidorowa',
      items: [{ key: 'pomidory', label: 'pomidory' }],
      checkedKeys: [],
      errorMessage: null,
      clearedSlotLabel: 'poniedziałek, obiad',
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });

    const note = container.querySelector('.cooked-panel-plan-note');
    expect(note?.textContent).toBe(
      'W planie zostanie wyczyszczone: poniedziałek, obiad.',
    );

    renderCookedPanel(container, {
      dishName: 'Zupa pomidorowa',
      items: [{ key: 'pomidory', label: 'pomidory' }],
      checkedKeys: [],
      errorMessage: null,
      clearedSlotLabel: null,
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });
    expect(container.querySelector('.cooked-panel-plan-note')).toBeNull();

    renderCookedPanel(container, {
      dishName: 'Zupa pomidorowa',
      items: [{ key: 'pomidory', label: 'pomidory' }],
      checkedKeys: [],
      errorMessage: null,
      clearedSlotLabel: '<b>poniedziałek</b>, obiad',
      onToggle: vi.fn(),
      onSave: vi.fn(),
      onCancel: vi.fn(),
    });
    expect(container.querySelector('b')).toBeNull();
    expect(container.querySelector('.cooked-panel-plan-note')?.textContent).toBe(
      'W planie zostanie wyczyszczone: <b>poniedziałek</b>, obiad.',
    );
  });
});
