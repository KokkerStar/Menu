import { describe, expect, it } from 'vitest';

async function readStyleCss(): Promise<string> {
  const fsModule = 'node:fs/promises';
  const { readFile } = (await import(/* @vite-ignore */ fsModule)) as {
    readFile: (path: URL, encoding: 'utf8') => Promise<string>;
  };
  return readFile(new URL('./style.css', import.meta.url), 'utf8');
}

const styleCss = await readStyleCss();

function block(css: string, header: string): string {
  const start = css.indexOf(header);
  expect(start, `Brak reguły: ${header}`).toBeGreaterThanOrEqual(0);
  const bodyStart = css.indexOf('{', start) + 1;
  let depth = 1;
  let index = bodyStart;
  while (index < css.length && depth > 0) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') depth -= 1;
    index += 1;
  }
  return css.slice(bodyStart, index - 1);
}

function token(css: string, name: string): string {
  const match = new RegExp(`${name}:\\s*(#[0-9a-f]{6});`, 'i').exec(css);
  expect(match, `Brak zmiennej ${name}`).not.toBeNull();
  return match![1];
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16));
}

function luminance(rgb: number[]): number {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

describe('ruch i materiały w style.css', () => {
  it('ogranicza ruch, gdy system o to prosi', () => {
    const reduced = block(styleCss, '@media (prefers-reduced-motion: reduce)');
    expect(block(reduced, 'button:active')).toContain('scale: none');
    expect(block(reduced, '.app-dialog,')).toContain('transform: none');
  });

  it('daje pełne tło nagłówka przy ograniczonej przezroczystości i większym kontraście', () => {
    const solid = block(
      styleCss,
      '@media (prefers-reduced-transparency: reduce), (prefers-contrast: more)',
    );
    const header = block(solid, '.menu-header');
    expect(header).toContain('background-color: var(--bg-card)');
    expect(header).toContain('backdrop-filter: none');
  });

  it('nie blokuje kliknięć, gdy okno znika', () => {
    expect(block(styleCss, '.app-dialog:not([open])')).toContain(
      'pointer-events: none',
    );
  });

  it.each([
    ['jasny', ':root {'],
    ['ciemny', ":root[data-theme='dark'] {"],
  ])(
    'ikony nagłówka są czytelne nad przewijanym tekstem, motyw %s',
    (_name, selector) => {
      const vars = block(styleCss, selector);
      const mix = /color-mix\(in srgb, var\(--bg-card\) (\d+)%/.exec(
        block(styleCss, '.menu-header {'),
      );
      expect(mix).not.toBeNull();
      const share = Number(mix![1]) / 100;
      const card = channels(token(vars, '--bg-card'));
      // Najgorszy przypadek: pod całym nagłówkiem jest kolor tekstu.
      const under = channels(token(vars, '--text-primary'));
      const background = card.map(
        (value, index) => value * share + under[index] * (1 - share),
      );
      const text = channels(token(vars, '--text-secondary'));
      expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
