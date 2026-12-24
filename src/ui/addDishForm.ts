import { appendIngredient, createDish, type Dish } from '../domain/dish';
import { newId } from '../domain/newId';

export type ProductSuggestion = {
  /** Nazwa produktu pokazywana w podpowiedziach. */
  name: string;
  /** Nazwa dopisywana do składników. */
  ingredient: string;
};

export type AddDishFormOptions = {
  getProducts?: () => ProductSuggestion[];
};

export type AddDishFormHandle = {
  refreshProducts: () => void;
};

const UNKNOWN_PRODUCT_ERROR =
  'Nie ma takiego produktu w słowniku. Wybierz nazwę z podpowiedzi.';

function createFieldError(id: string): HTMLParagraphElement {
  const error = document.createElement('p');
  error.className = 'dish-field-error';
  error.id = id;
  error.setAttribute('role', 'alert');
  error.hidden = true;
  return error;
}

function setFieldError(
  input: HTMLInputElement,
  error: HTMLParagraphElement,
  message: string | null,
): void {
  error.textContent = message ?? '';
  error.hidden = message === null;
  if (message === null) {
    input.removeAttribute('aria-invalid');
  } else {
    input.setAttribute('aria-invalid', 'true');
  }
}

export function createServingsField(
  idPrefix: string,
  value: string,
): {
  field: HTMLElement;
  input: HTMLInputElement;
  setError: (message: string | null) => void;
} {
  const field = document.createElement('div');
  field.className = 'form-field';

  const input = document.createElement('input');
  input.className = 'form-input dish-servings-input';
  input.id = `${idPrefix}-servings-input`;
  input.name = 'servings';
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.value = value;

  const label = document.createElement('label');
  label.className = 'form-label';
  label.htmlFor = input.id;
  label.textContent = 'Liczba porcji (opcjonalnie)';

  const error = createFieldError(`${idPrefix}-servings-error`);
  input.setAttribute('aria-describedby', error.id);
  field.append(label, input, error);

  return {
    field,
    input,
    setError: (message) => setFieldError(input, error, message),
  };
}

export function createProductPicker(
  idPrefix: string,
  ingredientsInput: HTMLTextAreaElement,
  getProducts: () => ProductSuggestion[],
): { field: HTMLElement; refresh: () => void } {
  const field = document.createElement('div');
  field.className = 'form-field dish-product-field';

  const input = document.createElement('input');
  input.className = 'form-input dish-product-input';
  input.id = `${idPrefix}-product-input`;
  input.type = 'text';
  input.autocomplete = 'off';

  const label = document.createElement('label');
  label.className = 'form-label';
  label.htmlFor = input.id;
  label.textContent = 'Dodaj ze słownika';

  const datalist = document.createElement('datalist');
  datalist.id = `${idPrefix}-product-suggestions`;
  input.setAttribute('list', datalist.id);

  const addButton = document.createElement('button');
  addButton.type = 'button';
  addButton.className = 'dish-product-add';
  addButton.textContent = 'Dopisz';
  addButton.setAttribute('aria-label', 'Dopisz produkt do składników');

  const row = document.createElement('div');
  row.className = 'dish-product-row';
  row.append(input, addButton);

  const error = createFieldError(`${idPrefix}-product-error`);
  input.setAttribute('aria-describedby', error.id);
  field.append(label, row, datalist, error);

  const addTyped = (): boolean => {
    const typed = input.value.trim().toLocaleLowerCase('pl');
    const product = getProducts().find((item) =>
      [item.name, item.ingredient].some(
        (text) => text.toLocaleLowerCase('pl') === typed,
      ),
    );
    if (!product) {
      return false;
    }

    ingredientsInput.value = appendIngredient(
      ingredientsInput.value,
      product.ingredient,
    );
    ingredientsInput.dispatchEvent(new Event('input', { bubbles: true }));
    input.value = '';
    setFieldError(input, error, null);
    // Kursor na końcu, żeby od razu dopisać ilość
    ingredientsInput.focus();
    ingredientsInput.setSelectionRange(
      ingredientsInput.value.length,
      ingredientsInput.value.length,
    );
    return true;
  };

  const addOrShowError = (): void => {
    if (!addTyped()) {
      setFieldError(input, error, UNKNOWN_PRODUCT_ERROR);
    }
  };

  addButton.addEventListener('click', addOrShowError);
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addOrShowError();
    }
  });
  input.addEventListener('input', (event) => {
    setFieldError(input, error, null);
    // Tak przeglądarka zgłasza wybór z listy podpowiedzi
    if (
      event instanceof InputEvent &&
      event.inputType === 'insertReplacementText'
    ) {
      addTyped();
    }
  });

  const refresh = (): void => {
    const products = getProducts();
    field.hidden = products.length === 0;
    datalist.replaceChildren(
      ...products.map(({ name }) => {
        const option = document.createElement('option');
        option.value = name;
        return option;
      }),
    );
  };
  refresh();

  return { field, refresh };
}

export function renderAddDishForm(
  container: HTMLElement,
  onAdd: (dish: Dish) => string | null,
  options?: AddDishFormOptions,
): AddDishFormHandle {
  const form = document.createElement('form');
  form.className = 'add-dish-form';
  form.noValidate = true;

  const nameField = document.createElement('div');
  nameField.className = 'form-field';

  const nameLabel = document.createElement('label');
  nameLabel.className = 'form-label';
  nameLabel.htmlFor = 'dish-name-input';
  nameLabel.textContent = 'Nazwa dania';

  const nameInput = document.createElement('input');
  nameInput.className = 'form-input';
  nameInput.id = 'dish-name-input';
  nameInput.name = 'name';
  nameInput.type = 'text';
  nameInput.autocomplete = 'off';

  nameField.append(nameLabel, nameInput);

  const ingredientsField = document.createElement('div');
  ingredientsField.className = 'form-field';

  const ingredientsLabel = document.createElement('label');
  ingredientsLabel.className = 'form-label';
  ingredientsLabel.htmlFor = 'dish-ingredients-input';
  ingredientsLabel.textContent = 'Składniki (oddziel przecinkami)';

  const ingredientsInput = document.createElement('textarea');
  ingredientsInput.className = 'form-textarea';
  ingredientsInput.id = 'dish-ingredients-input';
  ingredientsInput.name = 'ingredients';
  ingredientsInput.rows = 3;

  const ingredientsHint = document.createElement('p');
  ingredientsHint.className = 'form-hint';
  ingredientsHint.id = 'dish-ingredients-hint';
  ingredientsHint.textContent =
    'Ilość jest opcjonalna, np. mąka 500 g, mleko 0,5 l, jajka 3';

  ingredientsInput.setAttribute('aria-describedby', ingredientsHint.id);

  ingredientsField.append(ingredientsLabel, ingredientsInput, ingredientsHint);

  const productPicker = createProductPicker(
    'dish',
    ingredientsInput,
    options?.getProducts ?? (() => []),
  );
  const servings = createServingsField('dish', '');

  const submitButton = document.createElement('button');
  submitButton.className = 'add-dish-submit';
  submitButton.type = 'submit';
  submitButton.textContent = 'Dodaj';

  form.append(
    nameField,
    ingredientsField,
    productPicker.field,
    servings.field,
    submitButton,
  );

  const errorMessage = document.createElement('p');
  errorMessage.className = 'form-error';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.hidden = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const result = createDish(
      nameInput.value,
      ingredientsInput.value,
      newId(),
      servings.input.value,
    );
    servings.setError(null);
    if ('error' in result) {
      if (result.field === 'servings') {
        servings.setError(result.error);
        errorMessage.textContent = '';
        errorMessage.hidden = true;
        nameInput.removeAttribute('aria-invalid');
        servings.input.focus();
        return;
      }
      errorMessage.textContent = result.error;
      errorMessage.hidden = false;
      nameInput.setAttribute('aria-invalid', 'true');
      return;
    }

    const saveError = onAdd(result);
    if (saveError !== null) {
      errorMessage.textContent = saveError;
      errorMessage.hidden = false;
      nameInput.removeAttribute('aria-invalid');
      return;
    }

    errorMessage.textContent = '';
    errorMessage.hidden = true;
    nameInput.removeAttribute('aria-invalid');
    nameInput.value = '';
    ingredientsInput.value = '';
    servings.input.value = '';
  });

  container.replaceChildren(form, errorMessage);

  return { refreshProducts: productPicker.refresh };
}
