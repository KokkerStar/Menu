export type CustomItemFormOptions = {
  inputId?: string;
  label?: string;
  placeholder?: string;
  buttonText?: string;
  suggestions?: () => string[];
};

export type CustomItemFormHandle = {
  clearStatus: () => void;
};

const DEFAULT_INPUT_ID = 'custom-item-input';
const DEFAULT_LABEL = 'Dopisz do listy';
const DEFAULT_PLACEHOLDER = 'np. kawa, woda 6 szt.';
const DEFAULT_BUTTON_TEXT = 'Dopisz';

export function renderCustomItemForm(
  container: HTMLElement,
  onAdd: (text: string) => string | null,
  options?: CustomItemFormOptions,
): CustomItemFormHandle {
  const inputId = options?.inputId ?? DEFAULT_INPUT_ID;
  const labelText = options?.label ?? DEFAULT_LABEL;
  const placeholder = options?.placeholder ?? DEFAULT_PLACEHOLDER;
  const buttonText = options?.buttonText ?? DEFAULT_BUTTON_TEXT;
  const getSuggestions = options?.suggestions;

  const form = document.createElement('form');
  form.className = 'custom-item-form';
  form.noValidate = true;

  const label = document.createElement('label');
  label.className = 'form-label custom-item-label';
  label.htmlFor = inputId;
  label.textContent = labelText;

  const row = document.createElement('div');
  row.className = 'custom-item-row';

  const input = document.createElement('input');
  input.className = 'form-input custom-item-input';
  input.id = inputId;
  input.name = 'customItem';
  input.type = 'text';
  input.autocomplete = 'off';
  input.placeholder = placeholder;

  const submitButton = document.createElement('button');
  submitButton.className = 'custom-item-submit';
  submitButton.type = 'submit';
  submitButton.textContent = buttonText;

  row.append(input, submitButton);
  form.append(label, row);

  if (getSuggestions) {
    const datalist = document.createElement('datalist');
    datalist.id = `${inputId}-suggestions`;
    input.setAttribute('list', datalist.id);

    const refreshSuggestions = () => {
      const optionElements = getSuggestions().map((suggestion) => {
        const option = document.createElement('option');
        option.value = suggestion;
        return option;
      });
      datalist.replaceChildren(...optionElements);
    };

    refreshSuggestions();
    input.addEventListener('focus', refreshSuggestions);
    form.append(datalist);
  }

  const errorMessage = document.createElement('p');
  errorMessage.className = 'form-error custom-item-error';
  errorMessage.setAttribute('role', 'alert');
  errorMessage.hidden = true;

  const statusMessage = document.createElement('p');
  statusMessage.className = 'form-status custom-item-status';
  statusMessage.setAttribute('role', 'status');
  statusMessage.hidden = true;

  const clearStatus = (): void => {
    statusMessage.textContent = '';
    statusMessage.hidden = true;
  };

  input.addEventListener('input', clearStatus);

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const rawValue = input.value;
    const trimmedValue = rawValue.trim();
    const error = onAdd(rawValue);
    if (error !== null) {
      clearStatus();
      errorMessage.textContent = error;
      errorMessage.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      return;
    }

    errorMessage.textContent = '';
    errorMessage.hidden = true;
    input.removeAttribute('aria-invalid');
    input.value = '';
    if (trimmedValue.length > 0) {
      statusMessage.textContent = `Dopisano: ${trimmedValue}.`;
      statusMessage.hidden = false;
    } else {
      clearStatus();
    }
    input.focus();
  });

  container.replaceChildren(form, errorMessage, statusMessage);

  return { clearStatus };
}
