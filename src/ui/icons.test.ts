// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { createGearIcon } from './icons';

const SVG_NS = 'http://www.w3.org/2000/svg';

describe('createGearIcon', () => {
  it('creates an accessible hidden SVG gear icon using currentColor', () => {
    const icon = createGearIcon();

    expect(icon.namespaceURI).toBe(SVG_NS);
    expect(icon.tagName.toLowerCase()).toBe('svg');
    expect(icon.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(icon.getAttribute('stroke')).toBe('currentColor');
    expect(icon.getAttribute('fill')).toBe('none');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('focusable')).toBe('false');
  });

  it('contains gear circle and teeth path in the SVG namespace', () => {
    const icon = createGearIcon();
    const circle = icon.querySelector('circle');
    const path = icon.querySelector('path');

    expect(circle).not.toBeNull();
    expect(circle?.namespaceURI).toBe(SVG_NS);
    expect(circle?.getAttribute('cx')).toBe('12');
    expect(circle?.getAttribute('cy')).toBe('12');
    expect(circle?.getAttribute('r')).toBe('3');

    expect(path).not.toBeNull();
    expect(path?.namespaceURI).toBe(SVG_NS);
    expect(path?.getAttribute('d')?.length).toBeGreaterThan(20);
  });
});
