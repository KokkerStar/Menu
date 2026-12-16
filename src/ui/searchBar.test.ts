// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderSearchBar } from './searchBar';

describe('renderSearchBar', () => {
  it('renders a search input linked with the expected label', () => {
    const container = document.createElement('div');
    renderSearchBar(container, vi.fn());

    const label = container.querySelector('label');
    expect(label).not.toBeNull();
    expect(label?.textContent).toBe('Szukaj po nazwie lub składniku');

    const input = container.querySelector<HTMLInputElement>(`#${label?.htmlFor}`);
    expect(input).not.toBeNull();
    expect(input?.tagName).toBe('INPUT');
    expect(input?.type).toBe('search');
  });

  it('calls onQueryChange on input events when typing and clearing', () => {
    const container = document.createElement('div');
    const onQueryChange = vi.fn<(query: string) => void>();
    renderSearchBar(container, onQueryChange);

    const input = container.querySelector<HTMLInputElement>('input[type="search"]');
    expect(input).not.toBeNull();

    input!.value = 'jajk';
    input!.dispatchEvent(new Event('input', { bubbles: true }));

    input!.value = '';
    input!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(onQueryChange).toHaveBeenCalledTimes(2);
    expect(onQueryChange).toHaveBeenNthCalledWith(1, 'jajk');
    expect(onQueryChange).toHaveBeenNthCalledWith(2, '');
  });
});
