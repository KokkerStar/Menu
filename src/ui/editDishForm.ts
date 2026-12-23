import { ingredientsToText, type Dish } from '../domain/dish';

export type EditDishDraft = {
  name: string;
  ingredientsText: string;
};

export type EditDishSaveError =
  | string
  | {
      kind: 'name' | 'save';
      message: string;
    };

export type EditDishFormOptions = {
  draft?: EditDishDraft;
  onDraftChange?: (name: string, ingredientsText: string) => void;
};

export function renderEditDishForm(
  container: HTMLElement,
  dish: Dish,
  onSave: (name: string, ingredientsText: string) => EditDishSaveError | null,
  onCancel: () => void,
  options?: EditDishFormOptions,
): void {
  const form = document.createElement('form');
  form.className = 'edit-dish-form';
  form.noValidate = true;

  const nameField = document.createElement('div');
  nameField.className = 'form-field';

  const nameLabel = document.createElement('label');
  nameLabel.className = 'form-label';
  nameLabel.htmlFor = 'edit-dish-name-input';
  nameLabel.textContent = 'Nazwa dania';

  const nameInput = document.createElement('input');
  nameInput.className = 'form-input';
  nameInput.id = 'edit-dish-name-input';
  nameInput.name = 'name';
  nameInput.type = 'text';
  nameInput.autocomplete = 'off';
  nameInput.value = options?.draft ? options.draft.name : dish.name;

  nameField.append(nameLabel, nameInput);

  const ingredientsField = document.createElement('div');
  ingredientsField.className = 'form-field';

  const ingredientsLabel = document.createElement('label');
  ingredientsLabel.className = 'form-label';
  ingredientsLabel.htmlFor = 'edit-dish-ingredients-input';
  ingredientsLabel.textContent = 'Składniki (oddziel przecinkami)';

  const ingredientsInput = document.createElement('textarea');
  ingredientsInput.className = 'form-textarea';
  ingredientsInput.id = 'edit-dish-ingredients-input';
  ingredientsInput.name = 'ingredients';
  ingredientsInput.rows = 3;
  ingredientsInput.value = options?.draft
    ? options.draft.ingredientsText
    : ingredientsToText(dish.ingredients);

  const ingredientsHint = document.createElement('p');
  ingredientsHint.className = 'form-hint';
  ingredientsHint.id = 'edit-dish-ingredients-hint';
  ingredientsHint.textContent =
    'Ilość jest opcjonalna, np. mąka 500 g, mleko 0,5 l, jajka 3';

  ingredientsInput.setAttribute('aria-describedby', ingredientsHint.id);

  if (options?.onDraftChange) {
    const onDraftChange = options.onDraftChange;
    const handleDraftChange = () => {
      onDraftChange(nameInput.value, ingredientsInput.value);
    };
    nameInput.addEventListener('input', handleDraftChange);
    ingredientsInput.addEventListener('input', handleDraftChange);
  }

  ingredientsField.append(ingredientsLabel, ingredientsInput, ingredientsHint);

  const actions = document.createElement('div');
  actions.className = 'edit-dish-actions';

  const saveButton = document.createElement('button');
  saveButton.className = 'edit-dish-save';
  saveButton.type = 'submit';
  saveButton.textContent = 'Zapisz';

  const cancelButton = document.createElement('button');
  cancelButton.className = 'edit-dish-cancel';
  cancelButton.type = 'button';
  cancelButton.textContent = 'Anuluj';
  cancelButton.addEventListener('click', () => {
    onCancel();
  });

  actions.append(saveButton, cancelButton);
  form.append(nameField, ingredientsField, actions);

  const errorMessage = document.createElement('p');
  errorMessage.className = 'form-error';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.hidden = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const error = onSave(nameInput.value, ingredientsInput.value);
    if (error !== null) {
      const message = typeof error === 'string' ? error : error.message;
      const isNameError = typeof error === 'string' || error.kind === 'name';
      errorMessage.textContent = message;
      errorMessage.hidden = false;
      if (isNameError) {
        nameInput.setAttribute('aria-invalid', 'true');
      } else {
        nameInput.removeAttribute('aria-invalid');
      }
      return;
    }

    errorMessage.textContent = '';
    errorMessage.hidden = true;
    nameInput.removeAttribute('aria-invalid');
  });

  container.replaceChildren(form, errorMessage);
}
