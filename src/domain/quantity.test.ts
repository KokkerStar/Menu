import { describe, expect, it } from 'vitest';
import {
  addQuantity,
  compareQuantities,
  formatQuantities,
  parseIngredient,
  subtractQuantity,
  sumQuantities,
  type Quantity,
} from './quantity';

describe('parseIngredient', () => {
  it('parses quantities at the end with and without space before unit', () => {
    expect(parseIngredient('mąka 500 g')).toEqual({
      name: 'mąka',
      quantity: { value: 500, unit: 'g' },
    });
    expect(parseIngredient('mąka 500g')).toEqual({
      name: 'mąka',
      quantity: { value: 500, unit: 'g' },
    });
    expect(parseIngredient('jajka 3')).toEqual({
      name: 'jajka',
      quantity: { value: 3, unit: 'szt' },
    });
  });

  it('parses quantities at the beginning when not present at the end', () => {
    expect(parseIngredient('500 g mąka')).toEqual({
      name: 'mąka',
      quantity: { value: 500, unit: 'g' },
    });
    expect(parseIngredient('500g mąka')).toEqual({
      name: 'mąka',
      quantity: { value: 500, unit: 'g' },
    });
    expect(parseIngredient('3 jajka')).toEqual({
      name: 'jajka',
      quantity: { value: 3, unit: 'szt' },
    });
  });

  it('checks the end before the beginning', () => {
    expect(parseIngredient('2 mąka 500 g')).toEqual({
      name: '2 mąka',
      quantity: { value: 500, unit: 'g' },
    });
  });

  it('parses integers, decimals with comma or dot, and fractions', () => {
    expect(parseIngredient('mleko 0,5 l')).toEqual({
      name: 'mleko',
      quantity: { value: 500, unit: 'ml' },
    });
    expect(parseIngredient('mleko 1.5 l')).toEqual({
      name: 'mleko',
      quantity: { value: 1500, unit: 'ml' },
    });
    expect(parseIngredient('masło 1/2 szklanki')).toEqual({
      name: 'masło',
      quantity: { value: 0.5, unit: 'szklanka' },
    });
    expect(parseIngredient('1/4 łyżeczki sól')).toEqual({
      name: 'sól',
      quantity: { value: 0.25, unit: 'lyzeczka' },
    });
    expect(parseIngredient('cytryna 1/2')).toEqual({
      name: 'cytryna',
      quantity: { value: 0.5, unit: 'szt' },
    });
  });

  it('recognizes all mass units and scales to grams regardless of case', () => {
    expect(parseIngredient('mąka 100 G').quantity).toEqual({ value: 100, unit: 'g' });
    expect(parseIngredient('mąka 1 gram').quantity).toEqual({ value: 1, unit: 'g' });
    expect(parseIngredient('mąka 2 GRAMY').quantity).toEqual({ value: 2, unit: 'g' });
    expect(parseIngredient('mąka 500 gramów').quantity).toEqual({ value: 500, unit: 'g' });
    expect(parseIngredient('mąka 500 GRAMÓW').quantity).toEqual({ value: 500, unit: 'g' });
    expect(parseIngredient('masło 20 dag').quantity).toEqual({ value: 200, unit: 'g' });
    expect(parseIngredient('masło 20 DEKO').quantity).toEqual({ value: 200, unit: 'g' });
    expect(parseIngredient('ziemniaki 1,5 kg').quantity).toEqual({ value: 1500, unit: 'g' });
    expect(parseIngredient('ziemniaki 2 KILO').quantity).toEqual({ value: 2000, unit: 'g' });
  });

  it('recognizes all volume units and scales to milliliters regardless of case', () => {
    expect(parseIngredient('mleko 250 ML').quantity).toEqual({ value: 250, unit: 'ml' });
    expect(parseIngredient('mleko 1 L').quantity).toEqual({ value: 1000, unit: 'ml' });
    expect(parseIngredient('mleko 1 litr').quantity).toEqual({ value: 1000, unit: 'ml' });
    expect(parseIngredient('mleko 2 LITRY').quantity).toEqual({ value: 2000, unit: 'ml' });
    expect(parseIngredient('mleko 5 LITRÓW').quantity).toEqual({ value: 5000, unit: 'ml' });
    expect(parseIngredient('mleko 0,5 litra').quantity).toEqual({ value: 500, unit: 'ml' });
  });

  it('recognizes pieces, spoons, cups, cloves, cans, and packages with Polish characters and case variations', () => {
    expect(parseIngredient('jajka 3 szt').quantity).toEqual({ value: 3, unit: 'szt' });
    expect(parseIngredient('jajka 3 SZT.').quantity).toEqual({ value: 3, unit: 'szt' });
    expect(parseIngredient('cebula 1 sztuka').quantity).toEqual({ value: 1, unit: 'szt' });
    expect(parseIngredient('cebula 2 sztuki').quantity).toEqual({ value: 2, unit: 'szt' });
    expect(parseIngredient('cebula 5 SZTUK').quantity).toEqual({ value: 5, unit: 'szt' });

    expect(parseIngredient('oliwa 1 łyżka').quantity).toEqual({ value: 1, unit: 'lyzka' });
    expect(parseIngredient('oliwa 2 ŁYŻKI').quantity).toEqual({ value: 2, unit: 'lyzka' });
    expect(parseIngredient('oliwa 5 ŁYŻEK').quantity).toEqual({ value: 5, unit: 'lyzka' });
    expect(parseIngredient('oliwa 2łyżki').quantity).toEqual({ value: 2, unit: 'lyzka' });

    expect(parseIngredient('sól 1 łyżeczka').quantity).toEqual({ value: 1, unit: 'lyzeczka' });
    expect(parseIngredient('sól 2 ŁYŻECZKI').quantity).toEqual({ value: 2, unit: 'lyzeczka' });
    expect(parseIngredient('sól 5 łyżeczek').quantity).toEqual({ value: 5, unit: 'lyzeczka' });

    expect(parseIngredient('mleko 1 szklanka').quantity).toEqual({ value: 1, unit: 'szklanka' });
    expect(parseIngredient('mleko 2 SZKLANKI').quantity).toEqual({ value: 2, unit: 'szklanka' });
    expect(parseIngredient('mleko 5 szklanek').quantity).toEqual({ value: 5, unit: 'szklanka' });

    expect(parseIngredient('czosnek 1 ząbek').quantity).toEqual({ value: 1, unit: 'zabek' });
    expect(parseIngredient('czosnek 2 ZĄBKI').quantity).toEqual({ value: 2, unit: 'zabek' });
    expect(parseIngredient('czosnek 5 ZĄBKÓW').quantity).toEqual({ value: 5, unit: 'zabek' });
    expect(parseIngredient('czosnek 0,5 ZĄBKA').quantity).toEqual({ value: 0.5, unit: 'zabek' });

    expect(parseIngredient('pomidory 1 puszka').quantity).toEqual({ value: 1, unit: 'puszka' });
    expect(parseIngredient('pomidory 2 PUSZKI').quantity).toEqual({ value: 2, unit: 'puszka' });
    expect(parseIngredient('pomidory 5 puszek').quantity).toEqual({ value: 5, unit: 'puszka' });

    expect(parseIngredient('makaron 1 opak').quantity).toEqual({ value: 1, unit: 'opak' });
    expect(parseIngredient('makaron 2 OPAK.').quantity).toEqual({ value: 2, unit: 'opak' });
    expect(parseIngredient('makaron 1 opakowanie').quantity).toEqual({ value: 1, unit: 'opak' });
    expect(parseIngredient('makaron 2 opakowania').quantity).toEqual({ value: 2, unit: 'opak' });
    expect(parseIngredient('makaron 5 OPAKOWAŃ').quantity).toEqual({ value: 5, unit: 'opak' });
    expect(parseIngredient('makaron 2opak.').quantity).toEqual({ value: 2, unit: 'opak' });
  });

  it('requires a space between bare number and ingredient name', () => {
    expect(parseIngredient('jajka3')).toEqual({ name: 'jajka3', quantity: null });
    expect(parseIngredient('3jajka')).toEqual({ name: '3jajka', quantity: null });
  });

  it('treats numbers with unknown suffixes as part of the name', () => {
    expect(parseIngredient('mleko 2%')).toEqual({ name: 'mleko 2%', quantity: null });
    expect(parseIngredient('7up')).toEqual({ name: '7up', quantity: null });
    expect(parseIngredient('Śmietana 18%')).toEqual({ name: 'Śmietana 18%', quantity: null });
    expect(parseIngredient('mleko 2% 1 l')).toEqual({
      name: 'mleko 2%',
      quantity: { value: 1000, unit: 'ml' },
    });
  });

  it('treats bare number right after "typ" as part of the name', () => {
    expect(parseIngredient('mąka typ 500')).toEqual({
      name: 'mąka typ 500',
      quantity: null,
    });
    expect(parseIngredient('Mąka TYP 500')).toEqual({
      name: 'Mąka TYP 500',
      quantity: null,
    });
    expect(parseIngredient('mąka typ 500 1 kg')).toEqual({
      name: 'mąka typ 500',
      quantity: { value: 1000, unit: 'g' },
    });
    expect(parseIngredient('500 g mąka typ 500')).toEqual({
      name: 'mąka typ 500',
      quantity: { value: 500, unit: 'g' },
    });
  });

  it('keeps entire text as name when removing quantity would leave an empty name', () => {
    expect(parseIngredient('500 g')).toEqual({ name: '500 g', quantity: null });
    expect(parseIngredient('500g')).toEqual({ name: '500g', quantity: null });
    expect(parseIngredient('3')).toEqual({ name: '3', quantity: null });
    expect(parseIngredient('2 łyżki')).toEqual({ name: '2 łyżki', quantity: null });
    expect(parseIngredient('1/2 szklanki')).toEqual({
      name: '1/2 szklanki',
      quantity: null,
    });
  });

  it('does not treat zero or division by zero as a quantity', () => {
    expect(parseIngredient('jajka 0')).toEqual({ name: 'jajka 0', quantity: null });
    expect(parseIngredient('0 jajka')).toEqual({ name: '0 jajka', quantity: null });
    expect(parseIngredient('mąka 0 g')).toEqual({ name: 'mąka 0 g', quantity: null });
    expect(parseIngredient('0 g mąka')).toEqual({ name: '0 g mąka', quantity: null });
    expect(parseIngredient('mleko 0,0 l')).toEqual({ name: 'mleko 0,0 l', quantity: null });
    expect(parseIngredient('mąka 0/2 kg')).toEqual({ name: 'mąka 0/2 kg', quantity: null });
    expect(parseIngredient('mąka 1/0 kg')).toEqual({ name: 'mąka 1/0 kg', quantity: null });
  });

  it('handles empty or whitespace-only strings and preserves internal whitespace in name', () => {
    expect(parseIngredient('')).toEqual({ name: '', quantity: null });
    expect(parseIngredient('   ')).toEqual({ name: '', quantity: null });
    expect(parseIngredient('  Śmietana  18% ')).toEqual({
      name: 'Śmietana  18%',
      quantity: null,
    });
  });
});

describe('formatQuantities', () => {
  it('returns empty string for an empty list', () => {
    expect(formatQuantities([])).toBe('');
  });

  it('formats grams below 1000 as g and from 1000 as kg', () => {
    expect(formatQuantities([{ value: 500, unit: 'g' }])).toBe('500 g');
    expect(formatQuantities([{ value: 999, unit: 'g' }])).toBe('999 g');
    expect(formatQuantities([{ value: 1000, unit: 'g' }])).toBe('1 kg');
    expect(
      formatQuantities([
        { value: 500, unit: 'g' },
        { value: 750, unit: 'g' },
      ]),
    ).toBe('1,25 kg');
  });

  it('formats milliliters below 1000 as ml and from 1000 as l', () => {
    expect(formatQuantities([{ value: 250, unit: 'ml' }])).toBe('250 ml');
    expect(formatQuantities([{ value: 999, unit: 'ml' }])).toBe('999 ml');
    expect(formatQuantities([{ value: 1000, unit: 'ml' }])).toBe('1 l');
    expect(
      formatQuantities([
        { value: 500, unit: 'ml' },
        { value: 1000, unit: 'ml' },
      ]),
    ).toBe('1,5 l');
  });

  it('formats szt and opak with fixed labels', () => {
    expect(formatQuantities([{ value: 1, unit: 'szt' }])).toBe('1 szt.');
    expect(formatQuantities([{ value: 3, unit: 'szt' }])).toBe('3 szt.');
    expect(formatQuantities([{ value: 0.5, unit: 'szt' }])).toBe('0,5 szt.');
    expect(formatQuantities([{ value: 1, unit: 'opak' }])).toBe('1 opak.');
    expect(formatQuantities([{ value: 2, unit: 'opak' }])).toBe('2 opak.');
  });

  it('inflects Polish units for integers and fractions', () => {
    expect(formatQuantities([{ value: 1, unit: 'lyzka' }])).toBe('1 łyżka');
    expect(formatQuantities([{ value: 2, unit: 'lyzka' }])).toBe('2 łyżki');
    expect(formatQuantities([{ value: 4, unit: 'lyzka' }])).toBe('4 łyżki');
    expect(formatQuantities([{ value: 5, unit: 'lyzka' }])).toBe('5 łyżek');
    expect(formatQuantities([{ value: 12, unit: 'lyzka' }])).toBe('12 łyżek');
    expect(formatQuantities([{ value: 13, unit: 'lyzka' }])).toBe('13 łyżek');
    expect(formatQuantities([{ value: 14, unit: 'lyzka' }])).toBe('14 łyżek');
    expect(formatQuantities([{ value: 21, unit: 'lyzka' }])).toBe('21 łyżek');
    expect(formatQuantities([{ value: 22, unit: 'lyzka' }])).toBe('22 łyżki');
    expect(formatQuantities([{ value: 25, unit: 'lyzka' }])).toBe('25 łyżek');
    expect(formatQuantities([{ value: 0.5, unit: 'lyzka' }])).toBe('0,5 łyżki');
    expect(formatQuantities([{ value: 1.5, unit: 'lyzka' }])).toBe('1,5 łyżki');

    expect(formatQuantities([{ value: 1, unit: 'lyzeczka' }])).toBe('1 łyżeczka');
    expect(formatQuantities([{ value: 2, unit: 'lyzeczka' }])).toBe('2 łyżeczki');
    expect(formatQuantities([{ value: 5, unit: 'lyzeczka' }])).toBe('5 łyżeczek');
    expect(formatQuantities([{ value: 0.5, unit: 'lyzeczka' }])).toBe('0,5 łyżeczki');

    expect(formatQuantities([{ value: 1, unit: 'szklanka' }])).toBe('1 szklanka');
    expect(formatQuantities([{ value: 2, unit: 'szklanka' }])).toBe('2 szklanki');
    expect(formatQuantities([{ value: 5, unit: 'szklanka' }])).toBe('5 szklanek');
    expect(formatQuantities([{ value: 0.5, unit: 'szklanka' }])).toBe('0,5 szklanki');

    expect(formatQuantities([{ value: 1, unit: 'zabek' }])).toBe('1 ząbek');
    expect(formatQuantities([{ value: 2, unit: 'zabek' }])).toBe('2 ząbki');
    expect(formatQuantities([{ value: 5, unit: 'zabek' }])).toBe('5 ząbków');
    expect(formatQuantities([{ value: 12, unit: 'zabek' }])).toBe('12 ząbków');
    expect(formatQuantities([{ value: 22, unit: 'zabek' }])).toBe('22 ząbki');
    expect(formatQuantities([{ value: 0.5, unit: 'zabek' }])).toBe('0,5 ząbka');
    expect(formatQuantities([{ value: 1.5, unit: 'zabek' }])).toBe('1,5 ząbka');

    expect(formatQuantities([{ value: 1, unit: 'puszka' }])).toBe('1 puszka');
    expect(formatQuantities([{ value: 2, unit: 'puszka' }])).toBe('2 puszki');
    expect(formatQuantities([{ value: 5, unit: 'puszka' }])).toBe('5 puszek');
    expect(formatQuantities([{ value: 0.5, unit: 'puszka' }])).toBe('0,5 puszki');
  });

  it('sums same units and joins different units in order of first appearance', () => {
    const quantities: Quantity[] = [
      { value: 250, unit: 'ml' },
      { value: 1, unit: 'szklanka' },
      { value: 500, unit: 'ml' },
      { value: 0.5, unit: 'szklanka' },
    ];

    expect(formatQuantities(quantities)).toBe('750 ml + 1,5 szklanki');
  });

  it('avoids floating-point artifacts and formats with at most 3 decimal places without trailing zeros', () => {
    expect(
      formatQuantities([
        { value: 0.1, unit: 'lyzka' },
        { value: 0.2, unit: 'lyzka' },
      ]),
    ).toBe('0,3 łyżki');
    expect(
      formatQuantities([
        { value: 0.1, unit: 'szt' },
        { value: 0.2, unit: 'szt' },
      ]),
    ).toBe('0,3 szt.');
    expect(formatQuantities([{ value: 1 / 3, unit: 'szklanka' }])).toBe(
      '0,333 szklanki',
    );
    expect(formatQuantities([{ value: 2 / 3, unit: 'szklanka' }])).toBe(
      '0,667 szklanki',
    );
    expect(
      formatQuantities([
        { value: 1 / 3, unit: 'szklanka' },
        { value: 1 / 3, unit: 'szklanka' },
        { value: 1 / 3, unit: 'szklanka' },
      ]),
    ).toBe('1 szklanka');
    expect(
      formatQuantities([
        { value: 1000 / 3, unit: 'g' },
        { value: 1000 / 3, unit: 'g' },
        { value: 1000 / 3, unit: 'g' },
      ]),
    ).toBe('1 kg');
  });
});

describe('sumQuantities', () => {
  it('sums quantities by unit preserving order of first appearance and skips invalid values', () => {
    const input: Quantity[] = [
      { value: 250, unit: 'ml' },
      { value: 1, unit: 'szklanka' },
      { value: 0, unit: 'g' },
      { value: -10, unit: 'ml' },
      { value: Number.NaN, unit: 'szt' },
      { value: 500, unit: 'ml' },
      { value: 0.5, unit: 'szklanka' },
    ];
    const snapshot = structuredClone(input);

    expect(sumQuantities(input)).toEqual([
      { value: 750, unit: 'ml' },
      { value: 1.5, unit: 'szklanka' },
    ]);
    expect(input).toEqual(snapshot);
  });

  it('cleans floating-point noise when summing fractions', () => {
    expect(
      sumQuantities([
        { value: 0.1, unit: 'lyzka' },
        { value: 0.2, unit: 'lyzka' },
      ]),
    ).toEqual([{ value: 0.3, unit: 'lyzka' }]);
    expect(
      sumQuantities([
        { value: 1 / 3, unit: 'szklanka' },
        { value: 1 / 3, unit: 'szklanka' },
        { value: 1 / 3, unit: 'szklanka' },
      ]),
    ).toEqual([{ value: 1, unit: 'szklanka' }]);
  });
});

describe('compareQuantities', () => {
  it('compares quantities in the same unit and returns null for different units or invalid values', () => {
    expect(
      compareQuantities({ value: 250, unit: 'g' }, { value: 500, unit: 'g' }),
    ).toBe(-1);
    expect(
      compareQuantities({ value: 500, unit: 'g' }, { value: 500, unit: 'g' }),
    ).toBe(0);
    expect(
      compareQuantities({ value: 750, unit: 'g' }, { value: 500, unit: 'g' }),
    ).toBe(1);
    expect(
      compareQuantities({ value: 500, unit: 'g' }, { value: 1, unit: 'opak' }),
    ).toBeNull();
    expect(
      compareQuantities({ value: 0, unit: 'g' }, { value: 100, unit: 'g' }),
    ).toBeNull();
  });

  it('treats values equal after rounding to 3 decimal places as equal', () => {
    expect(
      compareQuantities(
        { value: 0.1 + 0.2, unit: 'lyzka' },
        { value: 0.3, unit: 'lyzka' },
      ),
    ).toBe(0);
    expect(
      compareQuantities(
        { value: 1 / 3, unit: 'szklanka' },
        { value: 0.333, unit: 'szklanka' },
      ),
    ).toBe(0);
    expect(
      compareQuantities(
        { value: 2 / 3, unit: 'szklanka' },
        { value: 0.667, unit: 'szklanka' },
      ),
    ).toBe(0);
  });

  it('matches formatQuantities rounding precision for masses >= 1 kg and volumes >= 1 l', () => {
    expect(
      compareQuantities(
        { value: 4000 / 3, unit: 'g' },
        { value: 1333, unit: 'g' },
      ),
    ).toBe(0);
    expect(
      compareQuantities(
        { value: 1000.4, unit: 'g' },
        { value: 1000, unit: 'g' },
      ),
    ).toBe(0);
    expect(
      compareQuantities(
        { value: 1000.6, unit: 'g' },
        { value: 1000, unit: 'g' },
      ),
    ).toBe(1);
    expect(
      compareQuantities(
        { value: 1001, unit: 'g' },
        { value: 1000, unit: 'g' },
      ),
    ).toBe(1);
    expect(
      compareQuantities(
        { value: 4000 / 3, unit: 'ml' },
        { value: 1333, unit: 'ml' },
      ),
    ).toBe(0);
  });
});

describe('subtractQuantity', () => {
  it('returns remaining quantity when needed exceeds available in the same unit', () => {
    const needed: Quantity = { value: 1000, unit: 'g' };
    const available: Quantity = { value: 250, unit: 'g' };

    expect(subtractQuantity(needed, available)).toEqual({
      value: 750,
      unit: 'g',
    });
    expect(needed).toEqual({ value: 1000, unit: 'g' });
    expect(available).toEqual({ value: 250, unit: 'g' });
  });

  it('returns null when available covers needed or units differ', () => {
    expect(
      subtractQuantity({ value: 500, unit: 'g' }, { value: 500, unit: 'g' }),
    ).toBeNull();
    expect(
      subtractQuantity({ value: 500, unit: 'g' }, { value: 750, unit: 'g' }),
    ).toBeNull();
    expect(
      subtractQuantity({ value: 500, unit: 'g' }, { value: 1, unit: 'opak' }),
    ).toBeNull();
  });

  it('does not leave zero-like fractional residues and keeps exact difference for round-trip additions', () => {
    expect(
      subtractQuantity(
        { value: 0.1 + 0.2, unit: 'lyzka' },
        { value: 0.3, unit: 'lyzka' },
      ),
    ).toBeNull();
    expect(
      subtractQuantity(
        { value: 1 / 3, unit: 'szklanka' },
        { value: 0.333, unit: 'szklanka' },
      ),
    ).toBeNull();

    const diff = subtractQuantity(
      { value: 2 / 3, unit: 'szklanka' },
      { value: 1 / 3, unit: 'szklanka' },
    );
    expect(diff).not.toBeNull();
    if (diff) {
      expect(formatQuantities([diff])).toBe('0,333 szklanki');
      const total = addQuantity({ value: 1 / 3, unit: 'szklanka' }, diff);
      expect(total).not.toBeNull();
      if (total) {
        expect(formatQuantities([total])).toBe('0,667 szklanki');
      }
    }
  });
});

describe('addQuantity', () => {
  it('adds quantities in the same unit without mutating inputs and returns null on unit mismatch', () => {
    const base: Quantity = { value: 250, unit: 'g' };
    const added: Quantity = { value: 750, unit: 'g' };

    expect(addQuantity(base, added)).toEqual({ value: 1000, unit: 'g' });
    expect(base).toEqual({ value: 250, unit: 'g' });
    expect(added).toEqual({ value: 750, unit: 'g' });
    expect(
      addQuantity({ value: 250, unit: 'g' }, { value: 1, unit: 'opak' }),
    ).toBeNull();
    expect(
      addQuantity({ value: 0.1, unit: 'lyzka' }, { value: 0.2, unit: 'lyzka' }),
    ).toEqual({ value: 0.3, unit: 'lyzka' });
  });
});
