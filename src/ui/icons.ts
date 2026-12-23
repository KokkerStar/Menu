const SVG_NS = 'http://www.w3.org/2000/svg';

const GEAR_PATH =
  'M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z';

function createIconSvg(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  return svg;
}

function createLine(
  x1: string,
  y1: string,
  x2: string,
  y2: string,
): SVGLineElement {
  const line = document.createElementNS(SVG_NS, 'line');
  line.setAttribute('x1', x1);
  line.setAttribute('y1', y1);
  line.setAttribute('x2', x2);
  line.setAttribute('y2', y2);
  return line;
}

function createPath(d: string): SVGPathElement {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  return path;
}

export function createGearIcon(): SVGSVGElement {
  const svg = createIconSvg();

  const center = document.createElementNS(SVG_NS, 'circle');
  center.setAttribute('cx', '12');
  center.setAttribute('cy', '12');
  center.setAttribute('r', '3');

  const teeth = createPath(GEAR_PATH);

  svg.append(center, teeth);
  return svg;
}

export function createPlusIcon(): SVGSVGElement {
  const svg = createIconSvg();

  svg.append(
    createLine('12', '5', '12', '19'),
    createLine('5', '12', '19', '12'),
  );
  return svg;
}

export function createListIcon(): SVGSVGElement {
  const svg = createIconSvg();

  svg.append(
    createPath('M3.5 7l2 2 3.5-3.5'),
    createPath('M3.5 17l2 2 3.5-3.5'),
    createLine('12', '7', '20.5', '7'),
    createLine('12', '12', '20.5', '12'),
    createLine('12', '17', '20.5', '17'),
  );
  return svg;
}

export function createFridgeIcon(): SVGSVGElement {
  const svg = createIconSvg();

  const body = document.createElementNS(SVG_NS, 'rect');
  body.setAttribute('x', '5');
  body.setAttribute('y', '2.5');
  body.setAttribute('width', '14');
  body.setAttribute('height', '19');
  body.setAttribute('rx', '2.5');

  svg.append(
    body,
    createLine('5', '9.5', '19', '9.5'),
    createLine('8.5', '5.5', '8.5', '7'),
    createLine('8.5', '12.5', '8.5', '16'),
  );
  return svg;
}

export function createCalendarIcon(): SVGSVGElement {
  const svg = createIconSvg();

  const frame = document.createElementNS(SVG_NS, 'rect');
  frame.setAttribute('x', '3');
  frame.setAttribute('y', '4.5');
  frame.setAttribute('width', '18');
  frame.setAttribute('height', '16.5');
  frame.setAttribute('rx', '2.5');

  svg.append(
    frame,
    createLine('8', '2.5', '8', '6.5'),
    createLine('16', '2.5', '16', '6.5'),
    createLine('3', '9.5', '21', '9.5'),
    createLine('7.5', '13.5', '10', '13.5'),
    createLine('14', '13.5', '16.5', '13.5'),
    createLine('7.5', '17', '10', '17'),
    createLine('14', '17', '16.5', '17'),
  );
  return svg;
}
