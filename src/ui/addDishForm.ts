import { createDish, type Dish } from '../domain/dish';
import { newId } from '../domain/newId';

export function renderAddDishForm(
  container: HTMLElement,
  onAdd: (dish: Dish) => string | null,
): void {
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

  const submitButton = document.createElement('button');
  submitButton.className = 'add-dish-submit';
  submitButton.type = 'submit';
  submitButton.textContent = 'Dodaj';

  form.append(nameField, ingredientsField, submitButton);

  const errorMessage = document.createElement('p');
  errorMessage.className = 'form-error';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.hidden = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const result = createDish(nameInput.value, ingredientsInput.value, newId());
    if ('error' in result) {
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
  });

  container.replaceChildren(form, errorMessage);
}
