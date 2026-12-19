import { ingredientKey } from '../domain/shoppingList';

const EMPTY_PANTRY_MESSAGE = 'Dopisz, co masz w lodówce i szafkach.';

export type PantryHandlers = {
  onRemove: (key: string) => void;
};

export type PantryOptions = {
  errorMessage?: string | null;
};

function createErrorAlert(errorMessage: string): HTMLParagraphElement {
  const error = document.createElement('p');
  error.className = 'form-error pantry-error';
  error.setAttribute('role', 'alert');
  error.textContent = errorMessage;
  return error;
}

export function renderPantry(
  container: HTMLElement,
  pantry: string[],
  handlers?: PantryHandlers,
  options?: PantryOptions,
): void {
  const errorMessage = options?.errorMessage ?? null;
  const children: HTMLElement[] = [];

  if (pantry.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'pantry-empty';
    empty.textContent = EMPTY_PANTRY_MESSAGE;
    children.push(empty);
  } else {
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
      removeButton.dataset.itemKey = key;
      removeButton.setAttribute('aria-label', `Usuń z domu: ${entry}`);
      removeButton.addEventListener('click', () => {
        handlers?.onRemove(key);
      });

      li.append(text, removeButton);
      list.append(li);
    }

    children.push(list);
  }

  if (errorMessage !== null && errorMessage.length > 0) {
    children.push(createErrorAlert(errorMessage));
  }

  container.replaceChildren(...children);
}
