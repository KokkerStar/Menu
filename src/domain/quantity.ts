export type Unit =
  | 'g'
  | 'ml'
  | 'szt'
  | 'lyzka'
  | 'lyzeczka'
  | 'szklanka'
  | 'zabek'
  | 'puszka'
  | 'opak';

export type Quantity = {
  value: number;
  unit: Unit;
};

export type ParsedIngredient = {
  name: string;
  quantity: Quantity | null;
};

type UnitSpec = {
  unit: Unit;
  factor: number;
};

type InflectedUnit = 'lyzka' | 'lyzeczka' | 'szklanka' | 'zabek' | 'puszka';

type InflectionForms = {
  one: string;
  few: string;
  many: string;
  fraction: string;
};

type Token = {
  text: string;
  start: number;
  end: number;
};

const UNIT_ENTRIES: ReadonlyArray<readonly [string, UnitSpec]> = [
  ['g', { unit: 'g', factor: 1 }],
  ['gram', { unit: 'g', factor: 1 }],
  ['gramy', { unit: 'g', factor: 1 }],
  ['gramów', { unit: 'g', factor: 1 }],
  ['dag', { unit: 'g', factor: 10 }],
  ['deko', { unit: 'g', factor: 10 }],
  ['kg', { unit: 'g', factor: 1000 }],
  ['kilo', { unit: 'g', factor: 1000 }],
  ['ml', { unit: 'ml', factor: 1 }],
  ['l', { unit: 'ml', factor: 1000 }],
  ['litr', { unit: 'ml', factor: 1000 }],
  ['litry', { unit: 'ml', factor: 1000 }],
  ['litrów', { unit: 'ml', factor: 1000 }],
  ['litra', { unit: 'ml', factor: 1000 }],
  ['szt', { unit: 'szt', factor: 1 }],
  ['szt.', { unit: 'szt', factor: 1 }],
  ['sztuka', { unit: 'szt', factor: 1 }],
  ['sztuki', { unit: 'szt', factor: 1 }],
  ['sztuk', { unit: 'szt', factor: 1 }],
  ['łyżka', { unit: 'lyzka', factor: 1 }],
  ['łyżki', { unit: 'lyzka', factor: 1 }],
  ['łyżek', { unit: 'lyzka', factor: 1 }],
  ['łyżeczka', { unit: 'lyzeczka', factor: 1 }],
  ['łyżeczki', { unit: 'lyzeczka', factor: 1 }],
  ['łyżeczek', { unit: 'lyzeczka', factor: 1 }],
  ['szklanka', { unit: 'szklanka', factor: 1 }],
  ['szklanki', { unit: 'szklanka', factor: 1 }],
  ['szklanek', { unit: 'szklanka', factor: 1 }],
  ['ząbek', { unit: 'zabek', factor: 1 }],
  ['ząbki', { unit: 'zabek', factor: 1 }],
  ['ząbków', { unit: 'zabek', factor: 1 }],
  ['ząbka', { unit: 'zabek', factor: 1 }],
  ['puszka', { unit: 'puszka', factor: 1 }],
  ['puszki', { unit: 'puszka', factor: 1 }],
  ['puszek', { unit: 'puszka', factor: 1 }],
  ['opak', { unit: 'opak', factor: 1 }],
  ['opak.', { unit: 'opak', factor: 1 }],
  ['opakowanie', { unit: 'opak', factor: 1 }],
  ['opakowania', { unit: 'opak', factor: 1 }],
  ['opakowań', { unit: 'opak', factor: 1 }],
];

const UNIT_MAP = new Map<string, UnitSpec>(UNIT_ENTRIES);

const INFLECTIONS: Record<InflectedUnit, InflectionForms> = {
  lyzka: {
    one: 'łyżka',
    few: 'łyżki',
    many: 'łyżek',
    fraction: 'łyżki',
  },
  lyzeczka: {
    one: 'łyżeczka',
    few: 'łyżeczki',
    many: 'łyżeczek',
    fraction: 'łyżeczki',
  },
  szklanka: {
    one: 'szklanka',
    few: 'szklanki',
    many: 'szklanek',
    fraction: 'szklanki',
  },
  zabek: {
    one: 'ząbek',
    few: 'ząbki',
    many: 'ząbków',
    fraction: 'ząbka',
  },
  puszka: {
    one: 'puszka',
    few: 'puszki',
    many: 'puszek',
    fraction: 'puszki',
  },
};

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) {
      i += 1;
    }
    if (i >= text.length) {
      break;
    }

    const start = i;
    while (i < text.length && !/\s/.test(text[i])) {
      i += 1;
    }
    tokens.push({ text: text.slice(start, i), start, end: i });
  }

  return tokens;
}

function parseNumber(raw: string): number | null {
  let value: number;

  if (/^\d+$/.test(raw)) {
    value = Number(raw);
  } else if (/^\d+[.,]\d+$/.test(raw)) {
    value = Number(raw.replace(',', '.'));
  } else {
    const fractionMatch = /^(\d+)\/(\d+)$/.exec(raw);
    if (!fractionMatch) {
      return null;
    }

    const numerator = Number(fractionMatch[1]);
    const denominator = Number(fractionMatch[2]);
    if (denominator === 0) {
      return null;
    }
    value = numerator / denominator;
  }

  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }

  return value;
}

function parseUnit(raw: string): UnitSpec | null {
  return UNIT_MAP.get(raw.toLocaleLowerCase('pl')) ?? null;
}

function scaleQuantity(value: number, spec: UnitSpec): Quantity {
  const scaled =
    spec.factor === 1 ? value : Number((value * spec.factor).toPrecision(12));
  return {
    value: scaled,
    unit: spec.unit,
  };
}

function parseCombinedToken(token: string): Quantity | null {
  const match = /^(\d+(?:[.,]\d+|\/\d+)?)(.+)$/.exec(token);
  if (!match) {
    return null;
  }

  const value = parseNumber(match[1]);
  if (value === null) {
    return null;
  }

  const unitSpec = parseUnit(match[2]);
  if (unitSpec === null) {
    return null;
  }

  return scaleQuantity(value, unitSpec);
}

export function parseIngredient(text: string): ParsedIngredient {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { name: '', quantity: null };
  }

  const tokens = tokenize(trimmed);
  const count = tokens.length;

  // Check end first
  if (count >= 3) {
    const endNum = parseNumber(tokens[count - 2].text);
    const endUnit = parseUnit(tokens[count - 1].text);
    if (endNum !== null && endUnit !== null) {
      return {
        name: trimmed.slice(0, tokens[count - 2].start).trim(),
        quantity: scaleQuantity(endNum, endUnit),
      };
    }
  }

  if (count >= 2) {
    const endCombined = parseCombinedToken(tokens[count - 1].text);
    if (endCombined !== null) {
      return {
        name: trimmed.slice(0, tokens[count - 1].start).trim(),
        quantity: endCombined,
      };
    }

    const endNum = parseNumber(tokens[count - 1].text);
    if (
      endNum !== null &&
      tokens[count - 2].text.toLocaleLowerCase('pl') !== 'typ'
    ) {
      return {
        name: trimmed.slice(0, tokens[count - 1].start).trim(),
        quantity: { value: endNum, unit: 'szt' },
      };
    }
  }

  // Check start
  if (count >= 2) {
    const startNum = parseNumber(tokens[0].text);
    const startUnit = parseUnit(tokens[1].text);

    if (startNum !== null && startUnit !== null) {
      if (count >= 3) {
        return {
          name: trimmed.slice(tokens[2].start).trim(),
          quantity: scaleQuantity(startNum, startUnit),
        };
      }
      // Entire text is "<number> <unit>" with empty name
      return { name: trimmed, quantity: null };
    }

    const startCombined = parseCombinedToken(tokens[0].text);
    if (startCombined !== null) {
      return {
        name: trimmed.slice(tokens[1].start).trim(),
        quantity: startCombined,
      };
    }

    if (startNum !== null) {
      return {
        name: trimmed.slice(tokens[1].start).trim(),
        quantity: { value: startNum, unit: 'szt' },
      };
    }
  }

  return { name: trimmed, quantity: null };
}

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function cleanNumber(value: number): number {
  if (value === 0) {
    return 0;
  }
  return Number(value.toPrecision(12));
}

function roundTo3(value: number): number {
  const rounded = Math.round(cleanNumber(value) * 1000) / 1000;
  return rounded === 0 ? 0 : rounded;
}

function comparableValue(quantity: Quantity): number {
  const rounded = roundTo3(quantity.value);
  if ((quantity.unit === 'g' || quantity.unit === 'ml') && rounded >= 1000) {
    return Math.round(roundTo3(quantity.value / 1000) * 1000);
  }
  return rounded;
}

function formatNumber(value: number): string {
  const rounded = roundTo3(value);
  return rounded
    .toFixed(3)
    .replace(/(\.\d*?[1-9])0+$/, '$1')
    .replace(/\.0+$/, '')
    .replace('.', ',');
}

function inflectUnit(unit: InflectedUnit, value: number): string {
  const forms = INFLECTIONS[unit];
  if (!Number.isInteger(value)) {
    return forms.fraction;
  }
  if (value === 1) {
    return forms.one;
  }

  const mod10 = value % 10;
  const mod100 = value % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return forms.few;
  }

  return forms.many;
}

function formatSingleQuantity(unit: Unit, total: number): string {
  if (unit === 'g') {
    if (roundTo3(total) >= 1000) {
      return `${formatNumber(total / 1000)} kg`;
    }
    return `${formatNumber(total)} g`;
  }

  if (unit === 'ml') {
    if (roundTo3(total) >= 1000) {
      return `${formatNumber(total / 1000)} l`;
    }
    return `${formatNumber(total)} ml`;
  }

  if (unit === 'szt') {
    return `${formatNumber(total)} szt.`;
  }

  if (unit === 'opak') {
    return `${formatNumber(total)} opak.`;
  }

  const rounded = roundTo3(total);
  return `${formatNumber(rounded)} ${inflectUnit(unit, rounded)}`;
}

export function sumQuantities(quantities: Quantity[]): Quantity[] {
  const totals = new Map<Unit, number>();

  for (const { value, unit } of quantities) {
    if (!isPositiveFinite(value)) {
      continue;
    }
    const existing = totals.get(unit);
    totals.set(
      unit,
      existing === undefined ? value : cleanNumber(existing + value),
    );
  }

  const result: Quantity[] = [];
  for (const [unit, value] of totals) {
    result.push({ value, unit });
  }

  return result;
}

export function compareQuantities(
  a: Quantity,
  b: Quantity,
): -1 | 0 | 1 | null {
  if (
    a.unit !== b.unit ||
    !isPositiveFinite(a.value) ||
    !isPositiveFinite(b.value)
  ) {
    return null;
  }

  if (roundTo3(a.value - b.value) === 0) {
    return 0;
  }

  const left = comparableValue(a);
  const right = comparableValue(b);
  if (left < right) {
    return -1;
  }
  if (left > right) {
    return 1;
  }
  return 0;
}

export function subtractQuantity(
  needed: Quantity,
  available: Quantity,
): Quantity | null {
  if (compareQuantities(needed, available) !== 1) {
    return null;
  }

  return {
    value: cleanNumber(needed.value - available.value),
    unit: needed.unit,
  };
}

export function addQuantity(
  base: Quantity,
  added: Quantity,
): Quantity | null {
  if (
    base.unit !== added.unit ||
    !isPositiveFinite(base.value) ||
    !isPositiveFinite(added.value)
  ) {
    return null;
  }

  return {
    value: cleanNumber(base.value + added.value),
    unit: base.unit,
  };
}

export function formatQuantities(quantities: Quantity[]): string {
  return sumQuantities(quantities)
    .map(({ unit, value }) => formatSingleQuantity(unit, value))
    .join(' + ');
}
