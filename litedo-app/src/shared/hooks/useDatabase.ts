import { useEffect, useState } from 'react';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from '@/shared/database';
import migrations from '../../../drizzle/migrations';
import { useCategoryStore } from '@/shared/stores/categoryStore';
import { useTaskStore } from '@/shared/stores/taskStore';
import { useSettingsStore } from '@/shared/stores/settingsStore';

export function useDatabase() {
  const [isReady, setIsReady] = useState(false);
  const { success, error: migrationError } = useMigrations(db, migrations);
  const loadCategories = useCategoryStore((s) => s.loadCategories);
  const loadTasks = useTaskStore((s) => s.loadTasks);
  const loadSettings = useSettingsStore((s) => s.loadSettings);

  useEffect(() => {
    if (!success) return;

    const init = async () => {
      try {
        await Promise.all([loadCategories(), loadTasks(), loadSettings()]);
      } catch (e) {
        console.error('Failed to load initial data:', e);
      } finally {
        setIsReady(true);
      }
    };

    init();
  }, [success, loadCategories, loadTasks, loadSettings]);

  return {
    isLoading: !isReady,
    error: migrationError ?? null,
  };
}
