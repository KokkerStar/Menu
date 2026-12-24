import { type Dish, isDish, readServings } from './dish';
import { readProducts, type Product } from './product';
import { ALL_SLOT_KEYS, type SlotKey, type WeekPlan } from './weekPlan';

const BACKUP_APP = 'menu';
const BACKUP_VERSION_1 = 1;
const BACKUP_VERSION_2 = 2;
const BACKUP_VERSION_3 = 3;
const BACKUP_VERSION_4 = 4;
const INVALID_BACKUP_ERROR = 'To nie jest poprawny plik kopii Menu.';

export type BackupShopping = {
  dishIds: string[];
  bought: string[];
  custom: string[];
};

export type BackupData = {
  dishes: Dish[];
  pantry: string[];
  shopping: BackupShopping;
  weekPlan: WeekPlan;
  products: Product[];
};

export type ParsedBackup =
  | { version: 1; dishes: Dish[] }
  | ({ version: 2 } & Omit<BackupData, 'weekPlan' | 'products'>)
  | ({ version: 3 } & Omit<BackupData, 'products'>)
  | ({ version: 4 } & BackupData)
  | { error: string };

type BackupPayloadV4 = {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION_4;
  dishes: Dish[];
  pantry: string[];
  shopping: BackupShopping;
  weekPlan: { slots: WeekPlan };
  products: Product[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
  );
}

function cleanStringList(items: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    if (item.trim().length === 0 || seen.has(item)) {
      continue;
    }

    seen.add(item);
    result.push(item);
  }

  return result;
}

function isSlotKey(value: string): value is SlotKey {
  return (ALL_SLOT_KEYS as readonly string[]).includes(value);
}

function copyFilledSlots(plan: WeekPlan): WeekPlan {
  const slots: WeekPlan = {};
  for (const key of ALL_SLOT_KEYS) {
    const dishId = plan[key];
    if (dishId !== undefined && dishId.length > 0) {
      slots[key] = dishId;
    }
  }
  return slots;
}

function parseProducts(value: unknown): Product[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  // Odczyt pomija błędne i powtórzone produkty, a w kopii każdy taki to błąd pliku
  const products = readProducts(value);
  return products.length === value.length ? products : null;
}

function parseWeekPlan(
  value: unknown,
  dishIds: ReadonlySet<string>,
): WeekPlan | null {
  if (!isRecord(value) || !isRecord(value.slots)) {
    return null;
  }

  const plan: WeekPlan = {};
  for (const [key, dishId] of Object.entries(value.slots)) {
    if (!isSlotKey(key) || typeof dishId !== 'string') {
      return null;
    }
    if (dishIds.has(dishId)) {
      plan[key] = dishId;
    }
  }
  return copyFilledSlots(plan);
}

export function createBackup(data: BackupData): string {
  const payload: BackupPayloadV4 = {
    app: BACKUP_APP,
    version: BACKUP_VERSION_4,
    dishes: data.dishes.map((dish) => ({
      id: dish.id,
      name: dish.name,
      ingredients: [...dish.ingredients],
      ...(dish.servings === undefined ? {} : { servings: dish.servings }),
    })),
    pantry: cleanStringList(data.pantry),
    shopping: {
      dishIds: cleanStringList(data.shopping.dishIds),
      bought: cleanStringList(data.shopping.bought),
      custom: cleanStringList(data.shopping.custom),
    },
    weekPlan: { slots: copyFilledSlots(data.weekPlan) },
    products: data.products,
  };

  return JSON.stringify(payload, null, 2);
}

export function parseBackup(text: string): ParsedBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: INVALID_BACKUP_ERROR };
  }

  if (!isRecord(parsed)) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const version = parsed.version;
  if (
    parsed.app !== BACKUP_APP ||
    (version !== BACKUP_VERSION_1 &&
      version !== BACKUP_VERSION_2 &&
      version !== BACKUP_VERSION_3 &&
      version !== BACKUP_VERSION_4) ||
    !Array.isArray(parsed.dishes)
  ) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const seenIds = new Set<string>();
  const dishes: Dish[] = [];

  for (const item of parsed.dishes) {
    if (!isDish(item) || item.name.trim().length === 0 || seenIds.has(item.id)) {
      return { error: INVALID_BACKUP_ERROR };
    }

    seenIds.add(item.id);
    const dish: Dish = {
      id: item.id,
      name: item.name,
      ingredients: [...item.ingredients],
    };
    if (version === BACKUP_VERSION_4 && item.servings !== undefined) {
      const servings = readServings(item.servings);
      if (servings === undefined) {
        return { error: INVALID_BACKUP_ERROR };
      }
      dish.servings = servings;
    }
    dishes.push(dish);
  }

  if (version === BACKUP_VERSION_1) {
    return { version: 1, dishes };
  }

  if (!isStringArray(parsed.pantry) || !isRecord(parsed.shopping)) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const shopping = parsed.shopping;
  if (
    !isStringArray(shopping.dishIds) ||
    !isStringArray(shopping.bought) ||
    !isStringArray(shopping.custom)
  ) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const contents = {
    dishes,
    pantry: cleanStringList(parsed.pantry),
    shopping: {
      dishIds: cleanStringList(shopping.dishIds),
      bought: cleanStringList(shopping.bought),
      custom: cleanStringList(shopping.custom),
    },
  };

  if (version === BACKUP_VERSION_2) {
    return { version: 2, ...contents };
  }

  const weekPlan = parseWeekPlan(parsed.weekPlan, seenIds);
  if (weekPlan === null) {
    return { error: INVALID_BACKUP_ERROR };
  }

  if (version === BACKUP_VERSION_3) {
    return { version: 3, ...contents, weekPlan };
  }

  const products = parseProducts(parsed.products);
  if (products === null) {
    return { error: INVALID_BACKUP_ERROR };
  }

  return { version: 4, ...contents, weekPlan, products };
}

export function backupFileName(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `menu-kopia-${year}-${month}-${day}.json`;
}
