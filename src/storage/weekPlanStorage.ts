import { ALL_SLOT_KEYS, type WeekPlan } from '../domain/weekPlan';

export const WEEK_PLAN_STORAGE_KEY = 'menu.weekPlan.v1';

export function loadWeekPlan(storage: Storage): WeekPlan {
  try {
    const raw = storage.getItem(WEEK_PLAN_STORAGE_KEY);
    if (raw === null) {
      return {};
    }

    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }

    if (!Object.prototype.hasOwnProperty.call(parsed, 'slots')) {
      return {};
    }

    const rawSlots = (parsed as Record<string, unknown>).slots;
    if (
      typeof rawSlots !== 'object' ||
      rawSlots === null ||
      Array.isArray(rawSlots)
    ) {
      return {};
    }

    const slotsRecord = rawSlots as Record<string, unknown>;
    const result: WeekPlan = {};

    for (const key of ALL_SLOT_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(slotsRecord, key)) {
        continue;
      }
      const value = slotsRecord[key];
      if (typeof value === 'string' && value.length > 0) {
        result[key] = value;
      }
    }

    return result;
  } catch {
    return {};
  }
}

export function saveWeekPlan(storage: Storage, plan: WeekPlan): void {
  const slots: WeekPlan = {};
  for (const key of ALL_SLOT_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(plan, key)) {
      continue;
    }
    const value = plan[key];
    if (typeof value === 'string' && value.length > 0) {
      slots[key] = value;
    }
  }
  storage.setItem(WEEK_PLAN_STORAGE_KEY, JSON.stringify({ slots }));
}
