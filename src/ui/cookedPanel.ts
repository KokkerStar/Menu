export type CookedPanelItem = {
  key: string;
  label: string;
};

export type CookedPanelOptions = {
  dishName: string;
  items: CookedPanelItem[];
  checkedKeys: string[];
  errorMessage: string | null;
  clearedSlotLabel?: string | null;
  onToggle: (key: string, checked: boolean) => void;
  onSave: () => void;
  onCancel: () => void;
};

export function renderCookedPanel(
  container: HTMLElement,
  options: CookedPanelOptions,
): void {
  const panel = document.createElement('div');
  panel.className = 'cooked-panel';
  panel.setAttribute('role', 'group');
  panel.setAttribute('aria-label', `Co się skończyło: ${options.dishName}`);

  const heading = document.createElement('h3');
  heading.className = 'cooked-panel-heading';
  heading.textContent = 'Co się skończyło?';

  const list = document.createElement('ul');
  list.className = 'cooked-panel-items';

  const checkedSet = new Set(options.checkedKeys);

  for (const item of options.items) {
    const li = document.createElement('li');
    li.className = 'cooked-panel-item';

    const label = document.createElement('label');
    label.className = 'cooked-panel-label';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'cooked-panel-checkbox';
    checkbox.checked = checkedSet.has(item.key);
    checkbox.dataset.itemKey = item.key;
    checkbox.addEventListener('change', () => {
      options.onToggle(item.key, checkbox.checked);
    });

    const text = document.createElement('span');
    text.className = 'cooked-panel-item-text';
    text.textContent = item.label;

    label.append(checkbox, text);
    li.append(label);
    list.append(li);
  }

  const actions = document.createElement('div');
  actions.className = 'cooked-panel-actions';

  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'cooked-panel-save';
  saveButton.textContent = 'Zapisz';
  saveButton.addEventListener('click', () => {
    options.onSave();
  });

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'cooked-panel-cancel';
  cancelButton.textContent = 'Anuluj';
  cancelButton.addEventListener('click', () => {
    options.onCancel();
  });

  actions.append(saveButton, cancelButton);
  panel.append(heading, list);

  if (
    options.clearedSlotLabel !== undefined &&
    options.clearedSlotLabel !== null &&
    options.clearedSlotLabel.length > 0
  ) {
    const planNote = document.createElement('p');
    planNote.className = 'cooked-panel-plan-note';
    planNote.textContent = `W planie zostanie wyczyszczone: ${options.clearedSlotLabel}.`;
    panel.append(planNote);
  }

  panel.append(actions);

  if (options.errorMessage !== null && options.errorMessage.length > 0) {
    const error = document.createElement('p');
    error.className = 'form-error cooked-panel-error';
    error.setAttribute('role', 'alert');
    error.textContent = options.errorMessage;
    panel.append(error);
  }

  container.replaceChildren(panel);
}
