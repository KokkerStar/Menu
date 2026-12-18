import { type Dish, isDish } from './dish';

const BACKUP_APP = 'menu';
const BACKUP_VERSION = 1;
const INVALID_BACKUP_ERROR = 'To nie jest poprawny plik kopii Menu.';

type BackupPayload = {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  dishes: Dish[];
};

export function createBackup(dishes: Dish[]): string {
  const payload: BackupPayload = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    dishes: dishes.map((dish) => ({
      id: dish.id,
      name: dish.name,
      ingredients: [...dish.ingredients],
    })),
  };

  return JSON.stringify(payload, null, 2);
}

export function parseBackup(text: string): Dish[] | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: INVALID_BACKUP_ERROR };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const candidate = parsed as Record<string, unknown>;
  if (
    candidate.app !== BACKUP_APP ||
    candidate.version !== BACKUP_VERSION ||
    !Array.isArray(candidate.dishes)
  ) {
    return { error: INVALID_BACKUP_ERROR };
  }

  const seenIds = new Set<string>();
  const dishes: Dish[] = [];

  for (const item of candidate.dishes) {
    if (!isDish(item) || item.name.trim().length === 0 || seenIds.has(item.id)) {
      return { error: INVALID_BACKUP_ERROR };
    }

    seenIds.add(item.id);
    dishes.push({
      id: item.id,
      name: item.name,
      ingredients: [...item.ingredients],
    });
  }

  return dishes;
}

export function backupFileName(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `menu-kopia-${year}-${month}-${day}.json`;
}
