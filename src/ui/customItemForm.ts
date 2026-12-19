export function renderCustomItemForm(
  container: HTMLElement,
  onAdd: (text: string) => string | null,
): void {
  const form = document.createElement('form');
  form.className = 'custom-item-form';
  form.noValidate = true;

  const label = document.createElement('label');
  label.className = 'form-label custom-item-label';
  label.htmlFor = 'custom-item-input';
  label.textContent = 'Dopisz do listy';

  const row = document.createElement('div');
  row.className = 'custom-item-row';

  const input = document.createElement('input');
  input.className = 'form-input custom-item-input';
  input.id = 'custom-item-input';
  input.name = 'customItem';
  input.type = 'text';
  input.autocomplete = 'off';
  input.placeholder = 'np. kawa, woda 6 szt.';

  const submitButton = document.createElement('button');
  submitButton.className = 'custom-item-submit';
  submitButton.type = 'submit';
  submitButton.textContent = 'Dopisz';

  row.append(input, submitButton);
  form.append(label, row);

  const errorMessage = document.createElement('p');
  errorMessage.className = 'form-error custom-item-error';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.hidden = true;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const error = onAdd(input.value);
    if (error !== null) {
      errorMessage.textContent = error;
      errorMessage.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      return;
    }

    errorMessage.textContent = '';
    errorMessage.hidden = true;
    input.removeAttribute('aria-invalid');
    input.value = '';
    input.focus();
  });

  container.replaceChildren(form, errorMessage);
}
