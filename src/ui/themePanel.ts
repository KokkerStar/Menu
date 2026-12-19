import {
  ACCENT_IDS,
  ACCENTS,
  THEME_MODE_LABELS,
  THEME_MODES,
  type AccentId,
  type ResolvedThemeMode,
  type ThemeMode,
  type ThemeSettings,
} from '../domain/theme';

export type ThemePanelState = {
  settings: ThemeSettings;
  resolvedMode: ResolvedThemeMode;
  errorMessage?: string | null;
};

export type ThemePanelHandle = {
  update: (state: ThemePanelState) => void;
};

type ModeOptionElements = {
  label: HTMLLabelElement;
  input: HTMLInputElement;
};

type AccentOptionElements = {
  label: HTMLLabelElement;
  input: HTMLInputElement;
  swatch: HTMLSpanElement;
};

export function renderThemePanel(
  container: HTMLElement,
  initialState: ThemePanelState,
  onChange: (next: ThemeSettings) => void,
): ThemePanelHandle {
  let currentSettings: ThemeSettings = { ...initialState.settings };

  const heading = document.createElement('h3');
  heading.className = 'theme-heading';
  heading.textContent = 'Wygląd';

  const modeFieldset = document.createElement('fieldset');
  modeFieldset.className = 'theme-fieldset';

  const modeLegend = document.createElement('legend');
  modeLegend.className = 'theme-legend';
  modeLegend.textContent = 'Motyw';

  const modeOptions = document.createElement('div');
  modeOptions.className = 'theme-options theme-options--mode';

  const modeRefs = new Map<ThemeMode, ModeOptionElements>();

  for (const mode of THEME_MODES) {
    const label = document.createElement('label');
    label.className = 'theme-option theme-option--mode';

    const input = document.createElement('input');
    input.type = 'radio';
    input.className = 'theme-radio';
    input.name = 'theme-mode';
    input.value = mode;
    input.addEventListener('change', () => {
      if (input.checked) {
        onChange({ ...currentSettings, mode });
      }
    });

    const text = document.createElement('span');
    text.className = 'theme-option-label';
    text.textContent = THEME_MODE_LABELS[mode];

    label.append(input, text);
    modeOptions.append(label);
    modeRefs.set(mode, { label, input });
  }

  modeFieldset.append(modeLegend, modeOptions);

  const accentFieldset = document.createElement('fieldset');
  accentFieldset.className = 'theme-fieldset';

  const accentLegend = document.createElement('legend');
  accentLegend.className = 'theme-legend';
  accentLegend.textContent = 'Kolor akcentu';

  const accentOptions = document.createElement('div');
  accentOptions.className = 'theme-options theme-options--accent';

  const accentRefs = new Map<AccentId, AccentOptionElements>();

  for (const accentId of ACCENT_IDS) {
    const label = document.createElement('label');
    label.className = 'theme-option theme-option--accent';

    const input = document.createElement('input');
    input.type = 'radio';
    input.className = 'theme-radio';
    input.name = 'theme-accent';
    input.value = accentId;
    input.addEventListener('change', () => {
      if (input.checked) {
        onChange({ ...currentSettings, accent: accentId });
      }
    });

    const swatch = document.createElement('span');
    swatch.className = 'theme-swatch';
    swatch.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.className = 'theme-option-label';
    text.textContent = ACCENTS[accentId].name;

    label.append(input, swatch, text);
    accentOptions.append(label);
    accentRefs.set(accentId, { label, input, swatch });
  }

  accentFieldset.append(accentLegend, accentOptions);

  const error = document.createElement('p');
  error.className = 'form-error theme-error';
  error.setAttribute('role', 'alert');
  error.hidden = true;

  const update = (state: ThemePanelState): void => {
    currentSettings = { ...state.settings };

    for (const [mode, refs] of modeRefs) {
      const selected = state.settings.mode === mode;
      refs.input.checked = selected;
      refs.label.classList.toggle('theme-option--selected', selected);
    }

    for (const [accentId, refs] of accentRefs) {
      const selected = state.settings.accent === accentId;
      refs.input.checked = selected;
      refs.label.classList.toggle('theme-option--selected', selected);
      refs.swatch.style.backgroundColor =
        ACCENTS[accentId][state.resolvedMode].accent;
    }

    const message = state.errorMessage ?? null;
    if (message === null || message.length === 0) {
      error.textContent = '';
      error.hidden = true;
    } else {
      error.textContent = message;
      error.hidden = false;
    }
  };

  update(initialState);

  container.replaceChildren(heading, modeFieldset, accentFieldset, error);

  return { update };
}
