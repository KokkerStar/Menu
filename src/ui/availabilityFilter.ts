const FILTER_LABEL_TEXT = 'Tylko dania, do których mam wszystko';

export type AvailabilityFilterState = {
  visible: boolean;
  checked: boolean;
};

export type AvailabilityFilterController = {
  update: (state: AvailabilityFilterState) => void;
};

export function renderAvailabilityFilter(
  container: HTMLElement,
  onChange: (checked: boolean) => void,
  initialState: AvailabilityFilterState = { visible: false, checked: false },
): AvailabilityFilterController {
  const label = document.createElement('label');
  label.className = 'availability-filter';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'availability-filter-checkbox';
  checkbox.id = 'availability-filter-checkbox';

  const text = document.createElement('span');
  text.className = 'availability-filter-text';
  text.textContent = FILTER_LABEL_TEXT;

  checkbox.addEventListener('change', () => {
    onChange(checkbox.checked);
  });

  label.append(checkbox, text);
  container.replaceChildren(label);

  const update = (state: AvailabilityFilterState) => {
    container.hidden = !state.visible;
    checkbox.checked = state.visible ? state.checked : false;
  };

  update(initialState);

  return { update };
}
