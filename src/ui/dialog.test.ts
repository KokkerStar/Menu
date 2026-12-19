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

  it('closes only the top stacked dialog on Escape and restores focus step by step', () => {
    const headerTrigger = document.createElement('button');
    headerTrigger.type = 'button';
    headerTrigger.textContent = 'Lista zakupów';

    const listDialog = createDialog({
      id: 'shopping-dialog',
      title: 'Lista zakupów',
      initialFocus: '.shopping-add-trigger',
    });

    const addTrigger = document.createElement('button');
    addTrigger.type = 'button';
    addTrigger.className = 'shopping-add-trigger';
    addTrigger.textContent = 'Dopisz do listy';
    listDialog.body.append(addTrigger);

    const addDialog = createDialog({
      id: 'shopping-custom-dialog',
      title: 'Dopisz do listy',
      initialFocus: '#custom-item-input',
    });

    const input = document.createElement('input');
    input.id = 'custom-item-input';
    addDialog.body.append(input);

    document.body.append(headerTrigger, listDialog.element, addDialog.element);

    headerTrigger.focus();
    listDialog.open();
    expect(listDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(addTrigger);

    addDialog.open();
    expect(listDialog.element.open).toBe(true);
    expect(addDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(input);

    const firstEsc = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(firstEsc);

    expect(firstEsc.defaultPrevented).toBe(true);
    expect(addDialog.element.open).toBe(false);
    expect(listDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(addTrigger);

    const secondEsc = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    addTrigger.dispatchEvent(secondEsc);

    expect(secondEsc.defaultPrevented).toBe(true);
    expect(listDialog.element.open).toBe(false);
    expect(document.activeElement).toBe(headerTrigger);
  });

  it('closes only the top stacked dialog on close button or backdrop click and restores focus', () => {
    const headerTrigger = document.createElement('button');
    headerTrigger.type = 'button';

    const outerDialog = createDialog({
      id: 'pantry-dialog',
      title: 'Mam w domu',
      initialFocus: '.pantry-add-trigger',
    });

    const innerTrigger = document.createElement('button');
    innerTrigger.type = 'button';
    innerTrigger.className = 'pantry-add-trigger';
    outerDialog.body.append(innerTrigger);

    const innerDialog = createDialog({
      id: 'pantry-custom-dialog',
      title: 'Dopisz do domu',
      initialFocus: '#pantry-item-input',
    });

    const input = document.createElement('input');
    input.id = 'pantry-item-input';
    innerDialog.body.append(input);

    document.body.append(headerTrigger, outerDialog.element, innerDialog.element);

    headerTrigger.focus();
    outerDialog.open();
    innerDialog.open();

    // Backdrop click on the lower dialog must not close it while upper dialog is open
    outerDialog.element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    );
    outerDialog.element.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true }),
    );
    outerDialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(outerDialog.element.open).toBe(true);
    expect(innerDialog.element.open).toBe(true);

    // Close button on upper dialog closes only upper dialog
    innerDialog.element
      .querySelector<HTMLButtonElement>('button[aria-label="Zamknij"]')
      ?.click();
    expect(innerDialog.element.open).toBe(false);
    expect(outerDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(innerTrigger);

    // Reopen upper dialog and close via backdrop click
    innerDialog.open();
    expect(document.activeElement).toBe(input);

    innerDialog.element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    );
    innerDialog.element.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true }),
    );
    innerDialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(innerDialog.element.open).toBe(false);
    expect(outerDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(innerTrigger);

    // Backdrop click on outer dialog now closes it and restores focus to header trigger
    outerDialog.element.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true }),
    );
    outerDialog.element.dispatchEvent(
      new MouseEvent('mouseup', { bubbles: true }),
    );
    outerDialog.element.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(outerDialog.element.open).toBe(false);
    expect(document.activeElement).toBe(headerTrigger);
  });

  it('ignores a delayed close event after reopening the upper dialog so Escape still closes only the upper dialog first', () => {
    const headerTrigger = document.createElement('button');
    headerTrigger.type = 'button';

    const outerDialog = createDialog({
      id: 'shopping-dialog',
      title: 'Lista zakupów',
      initialFocus: '.shopping-add-trigger',
    });

    const innerTrigger = document.createElement('button');
    innerTrigger.type = 'button';
    innerTrigger.className = 'shopping-add-trigger';
    outerDialog.body.append(innerTrigger);

    const innerDialog = createDialog({
      id: 'shopping-custom-dialog',
      title: 'Dopisz do listy',
      initialFocus: '#custom-item-input',
    });

    const input = document.createElement('input');
    input.id = 'custom-item-input';
    innerDialog.body.append(input);

    document.body.append(headerTrigger, outerDialog.element, innerDialog.element);

    headerTrigger.focus();
    outerDialog.open();
    innerDialog.open();

    // Close upper dialog and immediately reopen it before the browser delivers the async 'close' event
    innerDialog.close();
    innerDialog.open();
    innerDialog.element.dispatchEvent(new Event('close'));

    expect(innerDialog.element.open).toBe(true);
    expect(outerDialog.element.open).toBe(true);

    const firstEsc = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(firstEsc);

    expect(firstEsc.defaultPrevented).toBe(true);
    expect(innerDialog.element.open).toBe(false);
    expect(outerDialog.element.open).toBe(true);
    expect(document.activeElement).toBe(innerTrigger);

    const secondEsc = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    innerTrigger.dispatchEvent(secondEsc);

    expect(secondEsc.defaultPrevented).toBe(true);
    expect(outerDialog.element.open).toBe(false);
    expect(document.activeElement).toBe(headerTrigger);
  });
});
