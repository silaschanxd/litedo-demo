import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import { db, settings as settingsTable } from '@/shared/database';
import type { Priority } from '@/shared/types';

export type ThemeMode = 'system' | 'light' | 'dark';
export type WeekStartDay = 'sunday' | 'monday';
export type Language = 'system' | 'zh-CN' | 'en';

const SETTING_KEYS = [
  'themeMode',
  'accentColor',
  'defaultCategoryId',
  'defaultPriority',
  'weekStartDay',
  'language',
  'badgeCountEnabled',
] as const;

type SettingKey = (typeof SETTING_KEYS)[number];

interface SettingsState {
  // Appearance
  themeMode: ThemeMode;
  accentColor: string;

  // Defaults
  defaultCategoryId: string | null;
  defaultPriority: Priority;

  // Calendar
  weekStartDay: WeekStartDay;

  // Other
  language: Language;
  badgeCountEnabled: boolean;

  // Actions
  loadSettings: () => Promise<void>;
  updateSetting: <K extends SettingKey>(key: K, value: SettingsState[K]) => Promise<void>;
  resetSettings: () => Promise<void>;

  // Convenience setters (backward-compatible)
  setThemeMode: (mode: ThemeMode) => void;
  setAccentColor: (color: string) => void;
  setDefaultCategoryId: (id: string | null) => void;
  setDefaultPriority: (priority: Priority) => void;
  setWeekStartDay: (day: WeekStartDay) => void;
  setLanguage: (lang: Language) => void;
  setBadgeCountEnabled: (enabled: boolean) => void;
}

const defaults: Omit<
  SettingsState,
  | 'loadSettings'
  | 'updateSetting'
  | 'resetSettings'
  | 'setThemeMode'
  | 'setAccentColor'
  | 'setDefaultCategoryId'
  | 'setDefaultPriority'
  | 'setWeekStartDay'
  | 'setLanguage'
  | 'setBadgeCountEnabled'
> = {
  themeMode: 'system',
  accentColor: '#6366F1',
  defaultCategoryId: null,
  defaultPriority: 'none',
  weekStartDay: 'sunday',
  language: 'system',
  badgeCountEnabled: true,
};

/** Parse a raw DB value string into the correct TypeScript type for a setting. */
function parseSettingValue(key: SettingKey, raw: string | null): unknown {
  if (raw === null || raw === undefined) return null;
  switch (key) {
    case 'themeMode':
    case 'accentColor':
    case 'defaultCategoryId':
    case 'defaultPriority':
    case 'weekStartDay':
    case 'language':
      return raw;
    case 'badgeCountEnabled':
      return raw === 'true';
    default:
      return raw;
  }
}

/** Serialize a setting value for storage in the DB. */
function serializeSettingValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return String(value);
}

/** Upsert a single setting row in the DB. */
async function upsertSetting(key: string, value: string | null): Promise<void> {
  const existing = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, key));

  if (existing.length > 0) {
    await db
      .update(settingsTable)
      .set({ value })
      .where(eq(settingsTable.key, key));
  } else {
    await db
      .insert(settingsTable)
      .values({ key, value });
  }
}

export const useSettingsStore = create<SettingsState>()((set, get) => ({
  ...defaults,

  loadSettings: async () => {
    try {
      const allRows = await db.select().from(settingsTable);
      const settingsMap = new Map(allRows.map((r) => [r.key, r.value]));

      const loaded: Partial<Record<SettingKey, unknown>> = {};
      for (const key of SETTING_KEYS) {
        const raw = settingsMap.get(key);
        if (raw !== undefined) {
          loaded[key] = parseSettingValue(key, raw);
        }
      }

      set({
        themeMode: (loaded.themeMode as ThemeMode) ?? defaults.themeMode,
        accentColor: (loaded.accentColor as string) ?? defaults.accentColor,
        defaultCategoryId: (loaded.defaultCategoryId as string | null) ?? defaults.defaultCategoryId,
        defaultPriority: (loaded.defaultPriority as Priority) ?? defaults.defaultPriority,
        weekStartDay: (loaded.weekStartDay as WeekStartDay) ?? defaults.weekStartDay,
        language: (loaded.language as Language) ?? defaults.language,
        badgeCountEnabled: (loaded.badgeCountEnabled as boolean) ?? defaults.badgeCountEnabled,
      });
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  },

  updateSetting: async (key, value) => {
    try {
      const serialized = serializeSettingValue(value);
      await upsertSetting(key, serialized);
    } catch (e) {
      console.error('Failed to update setting:', e);
      throw e;
    }
    set({ [key]: value } as Partial<SettingsState>);
  },

  resetSettings: async () => {
    try {
      for (const key of SETTING_KEYS) {
        await db.delete(settingsTable).where(eq(settingsTable.key, key));
      }
    } catch (e) {
      console.error('Failed to reset settings:', e);
      throw e;
    }
    set({ ...defaults });
  },

  // Convenience setters — each delegates to updateSetting
  setThemeMode: (mode) => {
    get().updateSetting('themeMode', mode);
  },
  setAccentColor: (color) => {
    get().updateSetting('accentColor', color);
  },
  setDefaultCategoryId: (id) => {
    get().updateSetting('defaultCategoryId', id);
  },
  setDefaultPriority: (priority) => {
    get().updateSetting('defaultPriority', priority);
  },
  setWeekStartDay: (day) => {
    get().updateSetting('weekStartDay', day);
  },
  setLanguage: (lang) => {
    get().updateSetting('language', lang);
  },
  setBadgeCountEnabled: (enabled) => {
    get().updateSetting('badgeCountEnabled', enabled);
  },
}));
