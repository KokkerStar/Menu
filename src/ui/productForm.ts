import {
  COUNT_UNITS,
  formatDecimal,
  type CountUnit,
  type Product,
  type ProductBasis,
  type ProductErrors,
  type ProductField,
  type ProductInput,
} from '../domain/product';

export type ProductFormOptions = {
  product: Product | null;
  /** Nazwa składnika, z którą zaczyna się nowy produkt. */
  initialName?: string;
  stores: string[];
  /** Zwraca błędy pól, tekst błędu zapisu albo null, gdy zapis się udał. */
  onSave: (input: ProductInput) => ProductErrors | string | null;
  onCancel: () => void;
};

const BASIS_OPTIONS: ReadonlyArray<{ value: ProductBasis; label: string }> = [
  { value: 'g', label: '100 g' },
  { value: 'ml', label: '100 ml' },
];

function optionalNumber(value: number | undefined): string {
  return value === undefined ? '' : formatDecimal(value);
}

export function renderProductForm(
  container: HTMLElement,
  options: ProductFormOptions,
): void {
  const { product, initialName = '' } = options;
  const fields = new Map<
    ProductField,
    { input: HTMLInputElement; error: HTMLParagraphElement }
  >();

  const form = document.createElement('form');
  form.className = 'product-form';
  form.noValidate = true;

  const createField = (
    id: string,
    labelText: string,
    value: string,
    settings: { hint?: string; placeholder?: string; decimal?: boolean } = {},
  ) => {
    const field = document.createElement('div');
    field.className = 'form-field';

    const label = document.createElement('label');
    label.className = 'form-label';
    label.htmlFor = `product-${id}`;
    label.textContent = labelText;

    const input = document.createElement('input');
    input.className = 'form-input';
    input.id = `product-${id}`;
    input.type = 'text';
    input.autocomplete = 'off';
    input.value = value;
    if (settings.placeholder) {
      input.placeholder = settings.placeholder;
    }
    if (settings.decimal) {
      input.inputMode = 'decimal';
    }
    field.append(label, input);

    const describedBy: string[] = [];
    if (settings.hint) {
      const hint = document.createElement('p');
      hint.className = 'form-hint';
      hint.id = `product-${id}-hint`;
      hint.textContent = settings.hint;
      describedBy.push(hint.id);
      field.append(hint);
    }

    const error = document.createElement('p');
    error.className = 'form-error product-field-error';
    error.id = `product-${id}-error`;
    error.hidden = true;
    describedBy.push(error.id);
    input.setAttribute('aria-describedby', describedBy.join(' '));
    field.append(error);

    return { field, input, error };
  };

  const addField = (
    key: ProductField,
    ...args: [
      label: string,
      value: string,
      settings?: { hint?: string; placeholder?: string; decimal?: boolean },
    ]
  ): HTMLElement => {
    const { field, input, error } = createField(key, ...args);
    fields.set(key, { input, error });
    return field;
  };

  const createGroup = (
    legendText: string,
    hintText: string | null,
  ): { fieldset: HTMLFieldSetElement; grid: HTMLDivElement } => {
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'product-fieldset';
    const legend = document.createElement('legend');
    legend.className = 'form-label product-legend';
    legend.textContent = legendText;
    const grid = document.createElement('div');
    grid.className = 'product-grid';
    fieldset.append(legend);
    if (hintText !== null) {
      const hint = document.createElement('p');
      hint.className = 'form-hint';
      hint.textContent = hintText;
      fieldset.append(hint);
    }
    fieldset.append(grid);
    return { fieldset, grid };
  };

  const nameField = addField('name', 'Nazwa produktu', product?.name ?? initialName, {
    placeholder: 'np. Makaron penne Lidl',
  });
  const ingredientNamesField = addField(
    'ingredientNames',
    'Nazwy w przepisach (oddziel przecinkami)',
    product?.ingredientNames.join(', ') ?? initialName,
    {
      placeholder: 'np. makaron, makaron penne',
      hint: 'Tak jak wpisujesz ten składnik w daniach. Po tej nazwie strona znajdzie produkt.',
    },
  );

  const nutrition = createGroup('Wartości z etykiety', null);
  const basisGroup = document.createElement('div');
  basisGroup.className = 'product-basis';
  basisGroup.setAttribute('role', 'radiogroup');
  basisGroup.setAttribute('aria-label', 'Wartości podane na');
  const basisInputs = BASIS_OPTIONS.map(({ value, label: text }) => {
    const label = document.createElement('label');
    label.className = 'product-basis-option';
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'product-basis';
    input.value = value;
    input.checked = (product?.basis ?? 'g') === value;
    label.append(input, `na ${text}`);
    basisGroup.append(label);
    return input;
  });
  nutrition.fieldset.insertBefore(basisGroup, nutrition.grid);
  nutrition.grid.append(
    addField('kcal', 'Kalorie (kcal)', optionalNumber(product?.kcal), {
      decimal: true,
    }),
    addField('protein', 'Białko (g)', optionalNumber(product?.protein), {
      decimal: true,
    }),
    addField('fat', 'Tłuszcz (g)', optionalNumber(product?.fat), {
      decimal: true,
    }),
    addField('carbs', 'Węglowodany (g)', optionalNumber(product?.carbs), {
      decimal: true,
    }),
  );

  const units = createGroup(
    'Przeliczniki (opcjonalnie)',
    'Ile waży 1 sztuka, opakowanie lub łyżka. Wpisz tylko te, których używasz.',
  );
  const unitLabels: Array<{ label: HTMLLabelElement; text: string }> = [];
  for (const { unit, label: text } of COUNT_UNITS) {
    const field = addField(
      unit,
      text,
      optionalNumber(product?.unitAmounts[unit]),
      { decimal: true },
    );
    const label = field.querySelector('label');
    if (label) {
      unitLabels.push({ label, text });
    }
    units.grid.append(field);
  }

  const store = createField(
    'store',
    'Sklep (opcjonalnie)',
    product?.store ?? '',
    { placeholder: 'np. Lidl' },
  );
  store.input.maxLength = 40;
  const storeList = document.createElement('datalist');
  storeList.id = 'product-store-suggestions';
  storeList.append(
    ...options.stores.map((name) => {
      const option = document.createElement('option');
      option.value = name;
      return option;
    }),
  );
  store.input.setAttribute('list', storeList.id);
  store.field.append(storeList);

  const formError = document.createElement('p');
  formError.className = 'form-error product-form-error';
  formError.setAttribute('role', 'alert');
  formError.hidden = true;

  const actions = document.createElement('div');
  actions.className = 'edit-dish-actions';
  const saveButton = document.createElement('button');
  saveButton.type = 'submit';
  saveButton.className = 'edit-dish-save';
  saveButton.textContent = 'Zapisz';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'edit-dish-cancel';
  cancelButton.textContent = 'Anuluj';
  cancelButton.addEventListener('click', options.onCancel);
  actions.append(saveButton, cancelButton);

  form.append(
    nameField,
    ingredientNamesField,
    nutrition.fieldset,
    units.fieldset,
    store.field,
    formError,
    actions,
  );

  const selectedBasis = (): ProductBasis =>
    basisInputs.find((input) => input.checked)?.value === 'ml' ? 'ml' : 'g';

  const updateUnitLabels = (): void => {
    const basis = selectedBasis();
    for (const { label, text } of unitLabels) {
      label.textContent = `${text} (${basis})`;
    }
  };
  updateUnitLabels();
  basisGroup.addEventListener('change', updateUnitLabels);

  const fieldValue = (key: ProductField): string =>
    fields.get(key)?.input.value ?? '';

  const showErrors = (errors: ProductErrors): void => {
    let firstInvalid: HTMLInputElement | null = null;
    for (const [key, { input, error }] of fields) {
      const message = errors[key];
      error.textContent = message ?? '';
      error.hidden = message === undefined;
      if (message === undefined) {
        input.removeAttribute('aria-invalid');
      } else {
        input.setAttribute('aria-invalid', 'true');
        firstInvalid ??= input;
      }
    }
    firstInvalid?.focus();
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const unitAmounts = Object.fromEntries(
      COUNT_UNITS.map(({ unit }) => [unit, fieldValue(unit)]),
    ) as Record<CountUnit, string>;

    const result = options.onSave({
      name: fieldValue('name'),
      ingredientNames: fieldValue('ingredientNames'),
      basis: selectedBasis(),
      kcal: fieldValue('kcal'),
      protein: fieldValue('protein'),
      fat: fieldValue('fat'),
      carbs: fieldValue('carbs'),
      unitAmounts,
      store: store.input.value,
    });

    const saveError = typeof result === 'string' ? result : null;
    formError.textContent = saveError ?? '';
    formError.hidden = saveError === null;
    showErrors(typeof result === 'string' || result === null ? {} : result);
  });

  container.replaceChildren(form);
}
