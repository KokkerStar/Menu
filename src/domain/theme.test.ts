import { describe, expect, it } from 'vitest';
import {
  ACCENT_IDS,
  ACCENTS,
  DEFAULT_THEME,
  normalizeTheme,
  resolveMode,
  THEME_COLOR_BY_MODE,
  THEME_MODE_LABELS,
  THEME_MODES,
  type ResolvedThemeMode,
} from './theme';

async function readStyleCss(): Promise<string> {
  const fsModule = 'node:fs/promises';
  const { readFile } = (await import(/* @vite-ignore */ fsModule)) as {
    readFile: (path: URL, encoding: 'utf8') => Promise<string>;
  };
  return readFile(new URL('../style.css', import.meta.url), 'utf8');
}

const styleCss = await readStyleCss();

function parseCssBlock(css: string, headerPattern: RegExp): string {
  const match = headerPattern.exec(css);
  expect(match, `Missing CSS block matching ${headerPattern}`).not.toBeNull();
  const start = match!.index + match![0].length;
  let depth = 1;
  let index = start;
  while (index < css.length && depth > 0) {
    if (css[index] === '{') {
      depth += 1;
    } else if (css[index] === '}') {
      depth -= 1;
    }
    index += 1;
  }
  expect(depth).toBe(0);
  return css.slice(start, index - 1);
}

function extractCssVariables(blockBody: string): Record<string, string> {
  const vars: Record<string, string> = {};
  const regex = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
  let match: RegExpExecArray | null = regex.exec(blockBody);
  while (match !== null) {
    vars[match[1]] = match[2].trim();
    match = regex.exec(blockBody);
  }
  return vars;
}

function stripCssBlock(css: string, headerPattern: RegExp): string {
  const match = headerPattern.exec(css);
  if (!match) {
    return css;
  }
  const start = match.index;
  let index = match.index + match[0].length;
  let depth = 1;
  while (index < css.length && depth > 0) {
    if (css[index] === '{') {
      depth += 1;
    } else if (css[index] === '}') {
      depth -= 1;
    }
    index += 1;
  }
  return css.slice(0, start) + css.slice(index);
}

function hexToRgb(hex: string): [number, number, number] {
  const normalized = hex.trim().replace(/^#/, '');
  expect(normalized).toMatch(/^[0-9a-fA-F]{6}$/);
  return [
    parseInt(normalized.slice(0, 2), 16),
    parseInt(normalized.slice(2, 4), 16),
    parseInt(normalized.slice(4, 6), 16),
  ];
}

function relativeLuminanceFromRgb(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((channel) => {
    const sRgb = channel / 255;
    return sRgb <= 0.04045 ? sRgb / 12.92 : ((sRgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatioRgb(
  foregroundRgb: [number, number, number],
  backgroundRgb: [number, number, number],
): number {
  const l1 = relativeLuminanceFromRgb(foregroundRgb);
  const l2 = relativeLuminanceFromRgb(backgroundRgb);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  return contrastRatioRgb(hexToRgb(foregroundHex), hexToRgb(backgroundHex));
}

function blendOverBackground(
  foregroundHex: string,
  backgroundHex: string,
  opacity: number,
): [number, number, number] {
  const fg = hexToRgb(foregroundHex);
  const bg = hexToRgb(backgroundHex);
  return [
    fg[0] * opacity + bg[0] * (1 - opacity),
    fg[1] * opacity + bg[1] * (1 - opacity),
    fg[2] * opacity + bg[2] * (1 - opacity),
  ];
}

function resolveOpacity(
  ruleBlock: string,
  vars: Record<string, string>,
): number {
  const match = /\bopacity\s*:\s*([^;]+);/.exec(ruleBlock);
  if (!match) {
    return 1;
  }
  const raw = match[1].trim();
  const varMatch = /^var\(\s*(--[a-z0-9-]+)\s*\)$/i.exec(raw);
  const resolved = varMatch ? vars[varMatch[1]] : raw;
  const value = Number(resolved);
  expect(Number.isFinite(value), `Invalid opacity value: ${raw}`).toBe(true);
  return value;
}

describe('theme domain', () => {
  it('defines default theme as system + brown and lists all modes and accents', () => {
    expect(DEFAULT_THEME).toEqual({ mode: 'system', accent: 'brown' });
    expect(THEME_MODES).toEqual(['system', 'light', 'dark']);
    expect(THEME_MODE_LABELS).toEqual({
      system: 'Systemowy',
      light: 'Jasny',
      dark: 'Ciemny',
    });
    expect(ACCENT_IDS).toEqual([
      'brown',
      'green',
      'blue',
      'burgundy',
      'terracotta',
    ]);
    expect(ACCENT_IDS.map((id) => ACCENTS[id].name)).toEqual([
      'Brązowy',
      'Zielony',
      'Niebieski',
      'Bordowy',
      'Ceglasty',
    ]);
  });

  it('validates all mode and accent combinations in normalizeTheme', () => {
    for (const mode of THEME_MODES) {
      for (const accent of ACCENT_IDS) {
        expect(normalizeTheme({ mode, accent })).toEqual({ mode, accent });
      }
    }
  });

  it('normalizes each field independently when the other field is invalid or missing', () => {
    expect(normalizeTheme({ mode: 'dark', accent: 'purple' })).toEqual({
      mode: 'dark',
      accent: 'brown',
    });
    expect(normalizeTheme({ mode: 'midnight', accent: 'green' })).toEqual({
      mode: 'system',
      accent: 'green',
    });
    expect(normalizeTheme({ mode: 'light' })).toEqual({
      mode: 'light',
      accent: 'brown',
    });
    expect(normalizeTheme({ accent: 'burgundy' })).toEqual({
      mode: 'system',
      accent: 'burgundy',
    });
    expect(
      normalizeTheme({ mode: 'dark', accent: 'terracotta', extra: 42 }),
    ).toEqual({
      mode: 'dark',
      accent: 'terracotta',
    });
  });

  it('falls back to default for non-objects and ignores prototype property names', () => {
    expect(normalizeTheme(undefined)).toEqual(DEFAULT_THEME);
    expect(normalizeTheme(null)).toEqual(DEFAULT_THEME);
    expect(normalizeTheme('dark')).toEqual(DEFAULT_THEME);
    expect(normalizeTheme(123)).toEqual(DEFAULT_THEME);
    expect(normalizeTheme(['dark', 'green'])).toEqual(DEFAULT_THEME);

    expect(
      normalizeTheme({ mode: 'toString', accent: '__proto__' }),
    ).toEqual(DEFAULT_THEME);
    expect(
      normalizeTheme({ mode: 'constructor', accent: 'valueOf' }),
    ).toEqual(DEFAULT_THEME);
    expect(
      normalizeTheme({ mode: 'hasOwnProperty', accent: 'toLocaleString' }),
    ).toEqual(DEFAULT_THEME);

    const inherited = Object.create({ mode: 'dark', accent: 'blue' });
    expect(normalizeTheme(inherited)).toEqual(DEFAULT_THEME);

    const nullProto = Object.assign(Object.create(null), {
      mode: 'dark',
      accent: 'blue',
    });
    expect(normalizeTheme(nullProto)).toEqual({ mode: 'dark', accent: 'blue' });
  });

  it('resolves theme mode based on system preference only in system mode', () => {
    expect(resolveMode('light', false)).toBe('light');
    expect(resolveMode('light', true)).toBe('light');
    expect(resolveMode('dark', false)).toBe('dark');
    expect(resolveMode('dark', true)).toBe('dark');
    expect(resolveMode('system', false)).toBe('light');
    expect(resolveMode('system', true)).toBe('dark');
  });
});

describe('style.css tokens, color literals, and WCAG contrast', () => {
  const lightBlock = parseCssBlock(styleCss, /:root\s*\{/);
  const darkBlock = parseCssBlock(
    styleCss,
    /:root\[data-theme='dark'\]\s*\{/,
  );
  const preScriptMediaBlock = parseCssBlock(
    styleCss,
    /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/,
  );
  const lightVars = extractCssVariables(lightBlock);
  const darkVars = extractCssVariables(darkBlock);

  it('preserves exact light theme palette and brown accent values', () => {
    expect(lightVars['--bg-page']).toBe('#f5f1e8');
    expect(lightVars['--bg-card']).toBe('#fffdf9');
    expect(lightVars['--border-card']).toBe('#e3dbcc');
    expect(lightVars['--border-divider']).toBe('#ece6d9');
    expect(lightVars['--text-primary']).toBe('#1f1d1a');
    expect(lightVars['--text-muted']).toBe('#666058');
    expect(lightVars['--bg-input']).toBe('#ffffff');
    expect(lightVars['--border-input']).toBe('#d5cbb8');
    expect(lightVars['--border-focus']).toBe('#5c5247');
    expect(lightVars['--accent']).toBe(ACCENTS.brown.light.accent);
    expect(lightVars['--accent-hover']).toBe(ACCENTS.brown.light.hover);
    expect(lightVars['--text-on-accent']).toBe(ACCENTS.brown.light.onAccent);
    expect(lightVars['--text-error']).toBe('#a62b2b');
    expect(lightVars['--ready-text']).toBe('#1f5132');
    expect(lightVars['--ready-bg']).toBe('#ecf5ee');
    expect(lightVars['--ready-border']).toBe('#bfd9c6');
    expect(THEME_COLOR_BY_MODE.light).toBe(lightVars['--bg-page']);
    expect(THEME_COLOR_BY_MODE.dark).toBe(darkVars['--bg-page']);
  });

  it('defines exact dark theme variables from specification', () => {
    expect(darkBlock).toContain('color-scheme: dark');
    expect(darkVars['--bg-page']).toBe('#17140f');
    expect(darkVars['--bg-card']).toBe('#211d17');
    expect(darkVars['--border-card']).toBe('#3a332a');
    expect(darkVars['--border-divider']).toBe('#302a22');
    expect(darkVars['--text-primary']).toBe('#f1eadf');
    expect(darkVars['--text-muted']).toBe('#b3a897');
    expect(darkVars['--bg-input']).toBe('#2a251e');
    expect(darkVars['--border-input']).toBe('#7d705f');
    expect(darkVars['--border-focus']).toBe('#d9c7a8');
    expect(darkVars['--text-error']).toBe('#f2a09a');
    expect(darkVars['--ready-text']).toBe('#a5dcb4');
    expect(darkVars['--ready-bg']).toBe('#1c3324');
    expect(darkVars['--ready-border']).toBe('#37593f');
  });

  it('includes anti-flash dark rule for :root:not([data-theme])', () => {
    expect(preScriptMediaBlock).toContain(':root:not([data-theme])');
    expect(preScriptMediaBlock).toContain('color-scheme: dark');
    expect(preScriptMediaBlock).toContain(`--bg-page: ${darkVars['--bg-page']}`);
  });

  it('contains no color literals outside :root, :root[data-theme="dark"], and dark prefers-color-scheme rule', () => {
    let remainder = stripCssBlock(styleCss, /:root\s*\{/);
    remainder = stripCssBlock(remainder, /:root\[data-theme='dark'\]\s*\{/);
    remainder = stripCssBlock(
      remainder,
      /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{/,
    );
    remainder = remainder.replace(/\/\*[\s\S]*?\*\//g, '');

    expect(remainder).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(remainder).not.toMatch(/\brgba?\s*\(/i);
    expect(remainder).not.toMatch(/\bhsla?\s*\(/i);
    expect(remainder).not.toMatch(
      /:\s*(?:white|black|red|green|blue|gray|grey|brown)\b/i,
    );
  });

  it('meets WCAG AA contrast ratios for all text and background combinations in both themes', () => {
    const themes: Array<[ResolvedThemeMode, Record<string, string>]> = [
      ['light', lightVars],
      ['dark', darkVars],
    ];

    for (const [mode, vars] of themes) {
      const textOnBackgroundPairs: Array<[string, string, string]> = [
        ['--text-primary on --bg-card', vars['--text-primary'], vars['--bg-card']],
        ['--text-primary on --bg-page', vars['--text-primary'], vars['--bg-page']],
        ['--text-primary on --bg-input', vars['--text-primary'], vars['--bg-input']],
        ['--text-secondary on --bg-card', vars['--text-secondary'], vars['--bg-card']],
        ['--text-muted on --bg-card', vars['--text-muted'], vars['--bg-card']],
        ['--text-muted on --bg-page', vars['--text-muted'], vars['--bg-page']],
        ['--text-error on --bg-card', vars['--text-error'], vars['--bg-card']],
        ['--text-error on --bg-page', vars['--text-error'], vars['--bg-page']],
        [
          '--text-error on --bg-error-hover',
          vars['--text-error'],
          vars['--bg-error-hover'],
        ],
        ['--ready-text on --ready-bg', vars['--ready-text'], vars['--ready-bg']],
        ['--ready-text on --bg-card', vars['--ready-text'], vars['--bg-card']],
      ];

      for (const [label, fg, bg] of textOnBackgroundPairs) {
        const ratio = contrastRatio(fg, bg);
        expect(
          ratio,
          `${mode}: ${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(4.5);
      }

      const boughtRuleBlock = parseCssBlock(
        styleCss,
        /\.shopping-list-item--bought\s+\.shopping-list-item-content\s*\{/,
      );
      const boughtOpacity = resolveOpacity(boughtRuleBlock, vars);
      const boughtBlendedRgb = blendOverBackground(
        vars['--text-muted'],
        vars['--bg-card'],
        boughtOpacity,
      );
      const boughtRatio = contrastRatioRgb(
        boughtBlendedRgb,
        hexToRgb(vars['--bg-card']),
      );
      expect(
        boughtRatio,
        `${mode}: bought item text (${vars['--text-muted']} @ opacity ${boughtOpacity} on ${vars['--bg-card']}) = ${boughtRatio.toFixed(2)}`,
      ).toBeGreaterThanOrEqual(4.5);

      const atHomeRuleBlock = parseCssBlock(
        styleCss,
        /\.shopping-list-at-home-item\s*\{/,
      );
      const atHomeOpacity = resolveOpacity(atHomeRuleBlock, vars);
      const atHomeBlendedRgb = blendOverBackground(
        vars['--text-muted'],
        vars['--bg-card'],
        atHomeOpacity,
      );
      const atHomeRatio = contrastRatioRgb(
        atHomeBlendedRgb,
        hexToRgb(vars['--bg-card']),
      );
      expect(
        atHomeRatio,
        `${mode}: at-home item text (${vars['--text-muted']} @ opacity ${atHomeOpacity} on ${vars['--bg-card']}) = ${atHomeRatio.toFixed(2)}`,
      ).toBeGreaterThanOrEqual(4.5);

      for (const accentId of ACCENT_IDS) {
        const palette = ACCENTS[accentId][mode];
        const onAccentRatio = contrastRatio(palette.onAccent, palette.accent);
        const onHoverRatio = contrastRatio(palette.onAccent, palette.hover);
        const accentOnCardRatio = contrastRatio(
          palette.accent,
          vars['--bg-card'],
        );

        expect(
          onAccentRatio,
          `${mode}/${accentId}: onAccent on accent = ${onAccentRatio.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          onHoverRatio,
          `${mode}/${accentId}: onAccent on hover = ${onHoverRatio.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(4.5);
        expect(
          accentOnCardRatio,
          `${mode}/${accentId}: accent on card = ${accentOnCardRatio.toFixed(2)}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }
  });
});
