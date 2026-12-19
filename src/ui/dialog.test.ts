// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDialog } from './dialog';
import { installDialogPolyfill } from './testing/dialogPolyfill';

describe('createDialog', () => {
  let restorePolyfill: (() => void) | null = null;

  beforeEach(() => {
    restorePolyfill = installDialogPolyfill();
  });

  afterEach(() => {
    document.body.replaceChildren();
    restorePolyfill?.();
    restorePolyfill = null;
  });

  it('creates native dialog with id, h2 title linked via aria-labelledby, and close button', () => {
    const dialog = createDialog({
      id: 'add-dish-dialog',
      title: '<b>Dodaj danie</b>',
    });

    expect(dialog.element.tagName).toBe('DIALOG');
    expect(dialog.element.id).toBe('add-dish-dialog');
    expect(dialog.element.open).toBe(false);

    const heading = dialog.element.querySelector('h2');
    expect(heading).not.toBeNull();
    expect(heading?.textContent).toBe('<b>Dodaj danie</b>');
    expect(heading?.querySelector('b')).toBeNull();
    expect(dialog.element.getAttribute('aria-labelledby')).toBe(heading?.id);

    const closeButton = dialog.element.querySelector<HTMLButtonElement>(
      'button[aria-label="Zamknij"]',
    );
    expect(closeButton).not.toBeNull();
    expect(closeButton?.type).toBe('button');
    expect(closeButton?.textContent).toBe('✕');
  });

  it('opens with showModal and moves focus to initialFocus inside body', () => {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = 'Otwórz';

    const dialog = createDialog({
      id: 'focus-dialog',
      title: 'Test',
      initialFocus: '#target-input',
    });

    const input = document.createElement('input');
    input.id = 'target-input';
    dialog.body.append(input);

    document.body.append(trigger, dialog.element);
    trigger.focus();

    const showModalSpy = vi.spyOn(dialog.element, 'showModal');
    dialog.open();

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(dialog.element.open).toBe(true);
    expect(document.activeElement).toBe(input);

    dialog.close();
    expect(dialog.element.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it('closes when close button is clicked and preserves body content', () => {
    const dialog = createDialog({
      id: 'close-button-dialog',
      title: 'Dopisz do listy',
    });

    const input = document.createElement('input');
    input.value = 'kawa';
    dialog.body.append(input);
    document.body.append(dialog.element);

    dialog.open();
    expect(dialog.element.open).toBe(true);

    const closeButton = dialog.element.querySelector<HTMLButtonElement>(
      'button[aria-label="Zamknij"]',
    );
    closeButton?.click();

    expect(dialog.element.open).toBe(false);
    expect(input.value).toBe('kawa');
  });

  it('closes on backdrop click when press and release are both outside the panel', () => {
    const dialog = createDialog({
      id: 'backdrop-dialog',
      title: 'Okno',
    });
    document.body.append(dialog.element);

    dialog.open();
    expect(dialog.element.open).toBe(true);

    dialog.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    dialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.element.open).toBe(false);
  });

  it('does not close when clicking inside the dialog body', () => {
    const dialog = createDialog({
      id: 'inside-dialog',
      title: 'Okno',
    });
    const input = document.createElement('input');
    dialog.body.append(input);
    document.body.append(dialog.element);

    dialog.open();

    input.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    input.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    input.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.element.open).toBe(true);
  });

  it('does not close when dragging from inside the dialog to the backdrop', () => {
    const dialog = createDialog({
      id: 'drag-out-dialog',
      title: 'Okno',
    });
    const input = document.createElement('input');
    dialog.body.append(input);
    document.body.append(dialog.element);

    dialog.open();

    input.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    dialog.element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    dialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.element.open).toBe(true);
  });

  it('does not close when dragging from the backdrop into the dialog', () => {
    const dialog = createDialog({
      id: 'drag-in-dialog',
      title: 'Okno',
    });
    const input = document.createElement('input');
    dialog.body.append(input);
    document.body.append(dialog.element);

    dialog.open();

    dialog.element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    input.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    dialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(dialog.element.open).toBe(true);
  });

  it('handles repeated open and close calls without throwing', () => {
    const dialog = createDialog({
      id: 'repeat-dialog',
      title: 'Okno',
      initialFocus: 'input',
    });
    const input = document.createElement('input');
    dialog.body.append(input);
    document.body.append(dialog.element);

    const showModalSpy = vi.spyOn(dialog.element, 'showModal');
    const closeSpy = vi.spyOn(dialog.element, 'close');

    expect(() => {
      dialog.close();
      dialog.close();
      dialog.open();
      dialog.open();
      dialog.close();
      dialog.close();
    }).not.toThrow();

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(dialog.element.open).toBe(false);
  });
});
