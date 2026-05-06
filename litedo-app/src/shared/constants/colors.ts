/**
 * Application theme colors.
 */
export const Colors = {
  primary: '#6366f1',       // Indigo
  primaryLight: '#818cf8',
  primaryDark: '#4f46e5',

  background: '#ffffff',
  surface: '#f9fafb',
  surfaceVariant: '#f3f4f6',

  text: '#111827',
  textSecondary: '#6b7280',
  textTertiary: '#9ca3af',
  textInverse: '#ffffff',

  border: '#e5e7eb',
  borderLight: '#f3f4f6',

  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',
} as const;

/**
 * Priority-level colors.
 */
export const PriorityColors = {
  high: '#ef4444',    // Red
  medium: '#f59e0b',  // Amber
  low: '#3b82f6',     // Blue
  none: '#9ca3af',    // Gray
} as const;

/**
 * Default category color palette.
 */
export const CategoryColorPalette = [
  '#6366f1', // Indigo
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#ef4444', // Red
  '#f97316', // Orange
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#14b8a6', // Teal
  '#3b82f6', // Blue
  '#6b7280', // Gray
] as const;

/**
 * Light theme color palette.
 */
export const lightTheme = {
  background: '#FFFFFF',
  surface: '#F9FAFB',
  surfaceVariant: '#F3F4F6',
  text: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  primary: '#6366F1',
  primaryLight: '#818CF8',
  primaryDark: '#4F46E5',
  error: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',
  info: '#3B82F6',
} as const;

/**
 * Dark theme color palette.
 */
export const darkTheme = {
  background: '#111827',
  surface: '#1F2937',
  surfaceVariant: '#374151',
  text: '#F9FAFB',
  textSecondary: '#9CA3AF',
  textTertiary: '#6B7280',
  textInverse: '#111827',
  border: '#374151',
  borderLight: '#1F2937',
  primary: '#818CF8',
  primaryLight: '#A5B4FC',
  primaryDark: '#6366F1',
  error: '#F87171',
  success: '#4ADE80',
  warning: '#FBBF24',
  info: '#60A5FA',
} as const;

export type ThemeColors = {
  [K in keyof typeof lightTheme]: string;
};

/**
 * Preset accent colors for theme color selection.
 */
export const PresetAccentColors = [
  '#6366F1', // Indigo (default)
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#EF4444', // Red
  '#F97316', // Orange
  '#10B981', // Emerald
  '#3B82F6', // Blue
  '#6B7280', // Gray
] as const;
