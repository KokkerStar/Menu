import { ingredientKey } from '../domain/shoppingList';

const EMPTY_PANTRY_MESSAGE = 'Dopisz, co masz w lodówce i szafkach.';

export type PantryHandlers = {
  onRemove: (key: string) => void;
};

export function renderPantry(
  container: HTMLElement,
  pantry: string[],
  handlers?: PantryHandlers,
): void {
  const heading = document.createElement('h2');
  heading.className = 'pantry-heading';
  heading.textContent = 'Mam w domu';

  if (pantry.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'pantry-empty';
    empty.textContent = EMPTY_PANTRY_MESSAGE;
    container.replaceChildren(heading, empty);
    return;
  }

  const list = document.createElement('ul');
  list.className = 'pantry-items';

  for (const entry of pantry) {
    const li = document.createElement('li');
    li.className = 'pantry-item';

    const text = document.createElement('span');
    text.className = 'pantry-item-text';
    text.textContent = entry;

    const key = ingredientKey(entry);
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'pantry-remove';
    removeButton.textContent = 'Usuń';
    removeButton.setAttribute('aria-label', `Usuń z domu: ${entry}`);
    removeButton.addEventListener('click', () => {
      handlers?.onRemove(key);
    });

    li.append(text, removeButton);
    list.append(li);
  }

  container.replaceChildren(heading, list);
}
