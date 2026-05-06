import { useColorScheme } from 'react-native';
import { useSettingsStore } from '@/shared/stores/settingsStore';
import { lightTheme, darkTheme, type ThemeColors } from '@/shared/constants/colors';

/**
 * Returns the current theme colors based on the user's theme setting
 * and the system color scheme. Also returns the accent color override.
 */
export function useTheme(): ThemeColors & { accentColor: string } {
  const systemScheme = useColorScheme();
  const themeMode = useSettingsStore((s) => s.themeMode);
  const accentColor = useSettingsStore((s) => s.accentColor);

  const isDark =
    themeMode === 'dark' || (themeMode === 'system' && systemScheme === 'dark');

  const base = isDark ? darkTheme : lightTheme;

  return {
    ...base,
    primary: accentColor || base.primary,
    accentColor,
  };
}
