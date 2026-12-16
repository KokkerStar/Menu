export function renderSearchBar(
  container: HTMLElement,
  onQueryChange: (query: string) => void,
): void {
  const field = document.createElement('div');
  field.className = 'search-bar';

  const label = document.createElement('label');
  label.className = 'search-label';
  label.htmlFor = 'menu-search-input';
  label.textContent = 'Szukaj po nazwie lub składniku';

  const input = document.createElement('input');
  input.className = 'search-input';
  input.id = 'menu-search-input';
  input.type = 'search';
  input.name = 'search';
  input.autocomplete = 'off';

  input.addEventListener('input', () => {
    onQueryChange(input.value);
  });

  field.append(label, input);
  container.replaceChildren(field);
}
