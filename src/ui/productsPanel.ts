import {
  COUNT_UNITS,
  formatDecimal,
  searchProducts,
  type Product,
} from '../domain/product';

const EMPTY_MESSAGE =
  'Słownik jest pusty. Dodaj pierwszy produkt z wartościami z etykiety.';
const NO_RESULTS_MESSAGE = 'Brak produktów pasujących do wyszukiwania.';

export type ProductsPanelHandlers = {
  onAdd: () => void;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
};

export type ProductsPanelHandle = {
  update: (products: Product[]) => void;
  showStatus: (message: string) => void;
  showError: (message: string) => void;
  clearMessages: () => void;
  focusProduct: (id: string) => void;
  focusAdd: () => void;
};

function nutritionText(product: Product): string {
  const parts = [
    `${formatDecimal(product.kcal)} kcal na 100 ${product.basis}`,
  ];
  if (product.protein !== undefined) {
    parts.push(`białko ${formatDecimal(product.protein)} g`);
  }
  if (product.fat !== undefined) {
    parts.push(`tłuszcz ${formatDecimal(product.fat)} g`);
  }
  if (product.carbs !== undefined) {
    parts.push(`węglowodany ${formatDecimal(product.carbs)} g`);
  }
  return parts.join(' · ');
}

function detailsText(product: Product): string {
  const parts: string[] = [];
  if (product.ingredientNames.length > 0) {
    parts.push(`w przepisach: ${product.ingredientNames.join(', ')}`);
  }
  for (const { unit, label } of COUNT_UNITS) {
    const amount = product.unitAmounts[unit];
    if (amount !== undefined) {
      parts.push(`${label} = ${formatDecimal(amount)} ${product.basis}`);
    }
  }
  if (product.store !== undefined) {
    parts.push(product.store);
  }
  return parts.join(' · ');
}

export function renderProductsPanel(
  container: HTMLElement,
  initialProducts: Product[],
  handlers: ProductsPanelHandlers,
): ProductsPanelHandle {
  let products = initialProducts;

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'panel-add-trigger products-add';
  addButton.textContent = 'Dodaj produkt';
  addButton.addEventListener('click', handlers.onAdd);

  const status = document.createElement('p');
  status.className = 'form-status products-status';
  status.setAttribute('role', 'status');
  status.hidden = true;

  const error = document.createElement('p');
  error.className = 'form-error products-error';
  error.setAttribute('role', 'alert');
  error.hidden = true;

  const search = document.createElement('div');
  search.className = 'form-field';
  const searchLabel = document.createElement('label');
  searchLabel.className = 'form-label';
  searchLabel.htmlFor = 'products-search';
  searchLabel.textContent = 'Szukaj produktu';
  const searchInput = document.createElement('input');
  searchInput.className = 'form-input';
  searchInput.id = 'products-search';
  searchInput.type = 'search';
  searchInput.autocomplete = 'off';
  search.append(searchLabel, searchInput);

  const results = document.createElement('div');
  results.className = 'products-results';

  const setMessage = (element: HTMLElement, message: string): void => {
    element.textContent = message;
    element.hidden = message.length === 0;
  };

  const createActionButton = (
    text: string,
    product: Product,
    action: string,
    onClick: (id: string) => void,
  ): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className =
      action === 'remove'
        ? 'dish-action-button dish-action-delete'
        : 'dish-action-button';
    button.textContent = text;
    button.dataset.action = action;
    button.dataset.productId = product.id;
    button.setAttribute('aria-label', `${text}: ${product.name}`);
    button.addEventListener('click', () => onClick(product.id));
    return button;
  };

  const renderResults = (): void => {
    search.hidden = products.length === 0;
    if (products.length === 0) {
      searchInput.value = '';
    }

    const visible = searchProducts(products, searchInput.value);
    if (visible.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'products-empty';
      empty.textContent =
        products.length === 0 ? EMPTY_MESSAGE : NO_RESULTS_MESSAGE;
      results.replaceChildren(empty);
      return;
    }

    const list = document.createElement('ul');
    list.className = 'products-list';
    for (const product of visible) {
      const item = document.createElement('li');
      item.className = 'products-item';

      const text = document.createElement('div');
      text.className = 'products-item-text';
      const name = document.createElement('p');
      name.className = 'products-item-name';
      name.textContent = product.name;
      const nutrition = document.createElement('p');
      nutrition.className = 'products-item-nutrition';
      nutrition.textContent = nutritionText(product);
      text.append(name, nutrition);

      const details = detailsText(product);
      if (details.length > 0) {
        const detailsLine = document.createElement('p');
        detailsLine.className = 'products-item-details';
        detailsLine.textContent = details;
        text.append(detailsLine);
      }

      const actions = document.createElement('div');
      actions.className = 'dish-actions';
      actions.append(
        createActionButton('Edytuj', product, 'edit', handlers.onEdit),
        createActionButton('Usuń', product, 'remove', handlers.onRemove),
      );

      item.append(text, actions);
      list.append(item);
    }
    results.replaceChildren(list);
  };

  searchInput.addEventListener('input', renderResults);

  renderResults();
  container.replaceChildren(addButton, status, error, search, results);

  return {
    update: (nextProducts) => {
      products = nextProducts;
      renderResults();
    },
    showStatus: (message) => {
      setMessage(error, '');
      setMessage(status, message);
    },
    showError: (message) => {
      setMessage(status, '');
      setMessage(error, message);
    },
    clearMessages: () => {
      setMessage(status, '');
      setMessage(error, '');
    },
    focusProduct: (id) => {
      const editButton = Array.from(
        results.querySelectorAll<HTMLButtonElement>('[data-action="edit"]'),
      ).find((button) => button.dataset.productId === id);
      (editButton ?? addButton).focus();
    },
    focusAdd: () => addButton.focus(),
  };
}
