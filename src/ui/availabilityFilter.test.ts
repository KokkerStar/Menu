// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderAvailabilityFilter } from './availabilityFilter';

describe('renderAvailabilityFilter', () => {
  it('renders a checkbox with the exact Polish label and hides container by default', () => {
    const container = document.createElement('div');
    renderAvailabilityFilter(container, vi.fn());

    const label = container.querySelector('label.availability-filter');
    const checkbox = container.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );

    expect(label).not.toBeNull();
    expect(label?.textContent).toBe('Tylko dania, do których mam wszystko');
    expect(checkbox).not.toBeNull();
    expect(checkbox?.checked).toBe(false);
    expect(container.hidden).toBe(true);
  });

  it('controls visibility and resets checked state when hidden and shown again', () => {
    const container = document.createElement('div');
    const filter = renderAvailabilityFilter(container, vi.fn(), {
      visible: true,
      checked: false,
    });

    const checkbox = container.querySelector<HTMLInputElement>(
      'input[type="checkbox"]',
    );
    expect(container.hidden).toBe(false);
    expect(checkbox?.checked).toBe(false);

    filter.update({ visible: true, checked: true });
    expect(container.hidden).toBe(false);
    expect(checkbox?.checked).toBe(true);

    filter.update({ visible: false, checked: true });
    expect(container.hidden).toBe(true);
    expect(checkbox?.checked).toBe(false);

    filter.update({ visible: true, checked: false });
    expect(container.hidden).toBe(false);
    expect(checkbox?.checked).toBe(false);
  });

  it('invokes onChange on toggle and keeps focus on the checkbox', () => {
    const container = document.createElement('div');
    document.body.append(container);
    try {
      const onChange = vi.fn<(checked: boolean) => void>();
      const filter = renderAvailabilityFilter(
        container,
        (checked) => {
          onChange(checked);
          filter.update({ visible: true, checked });
        },
        { visible: true, checked: false },
      );

      const checkbox = container.querySelector<HTMLInputElement>(
        'input[type="checkbox"]',
      );
      expect(checkbox).not.toBeNull();

      checkbox!.focus();
      expect(document.activeElement).toBe(checkbox);

      checkbox!.click();
      expect(onChange).toHaveBeenNthCalledWith(1, true);
      expect(checkbox?.checked).toBe(true);
      expect(document.activeElement).toBe(checkbox);

      checkbox!.click();
      expect(onChange).toHaveBeenNthCalledWith(2, false);
      expect(checkbox?.checked).toBe(false);
      expect(document.activeElement).toBe(checkbox);
    } finally {
      container.remove();
    }
  });
});
