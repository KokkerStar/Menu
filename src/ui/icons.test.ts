// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  createCalendarIcon,
  createFridgeIcon,
  createGearIcon,
  createListIcon,
  createPlusIcon,
} from './icons';

const SVG_NS = 'http://www.w3.org/2000/svg';

function expectSharedIconAttributes(icon: SVGSVGElement): void {
  expect(icon.namespaceURI).toBe(SVG_NS);
  expect(icon.tagName.toLowerCase()).toBe('svg');
  expect(icon.getAttribute('viewBox')).toBe('0 0 24 24');
  expect(icon.getAttribute('width')).toBe('22');
  expect(icon.getAttribute('height')).toBe('22');
  expect(icon.getAttribute('stroke')).toBe('currentColor');
  expect(icon.getAttribute('stroke-width')).toBe('1.8');
  expect(icon.getAttribute('fill')).toBe('none');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.getAttribute('focusable')).toBe('false');
}

describe('createGearIcon', () => {
  it('creates an accessible hidden SVG gear icon using currentColor', () => {
    const icon = createGearIcon();
    expectSharedIconAttributes(icon);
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

describe('createPlusIcon', () => {
  it('creates an accessible hidden SVG plus icon with two perpendicular lines', () => {
    const icon = createPlusIcon();
    expectSharedIconAttributes(icon);

    const lines = icon.querySelectorAll('line');
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      expect(line.namespaceURI).toBe(SVG_NS);
    }
  });
});

describe('createListIcon', () => {
  it('creates an accessible hidden SVG checklist icon in the SVG namespace', () => {
    const icon = createListIcon();
    expectSharedIconAttributes(icon);

    const paths = icon.querySelectorAll('path');
    const lines = icon.querySelectorAll('line');
    expect(paths.length).toBeGreaterThanOrEqual(2);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const child of icon.children) {
      expect(child.namespaceURI).toBe(SVG_NS);
    }
  });
});

describe('createFridgeIcon', () => {
  it('creates an accessible hidden SVG fridge icon in the SVG namespace', () => {
    const icon = createFridgeIcon();
    expectSharedIconAttributes(icon);

    const rect = icon.querySelector('rect');
    const lines = icon.querySelectorAll('line');
    expect(rect).not.toBeNull();
    expect(rect?.namespaceURI).toBe(SVG_NS);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const child of icon.children) {
      expect(child.namespaceURI).toBe(SVG_NS);
    }
  });
});

describe('createCalendarIcon', () => {
  it('creates an accessible hidden SVG calendar icon in the SVG namespace', () => {
    const icon = createCalendarIcon();
    expectSharedIconAttributes(icon);

    const rect = icon.querySelector('rect');
    const lines = icon.querySelectorAll('line');
    expect(rect).not.toBeNull();
    expect(rect?.namespaceURI).toBe(SVG_NS);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    for (const child of icon.children) {
      expect(child.namespaceURI).toBe(SVG_NS);
    }
  });
});
