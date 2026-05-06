import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import SettingsPage from '../SettingsPage';
import { useSettingsStore } from '@/shared/stores/settingsStore';
import { useCategoryStore } from '@/shared/stores/categoryStore';
import { useTaskStore } from '@/shared/stores/taskStore';

// Mock stores
jest.mock('@/shared/stores/settingsStore', () => ({
  useSettingsStore: jest.fn(),
}));

jest.mock('@/shared/stores/categoryStore', () => ({
  useCategoryStore: jest.fn(),
}));

jest.mock('@/shared/stores/taskStore', () => ({
  useTaskStore: jest.fn(),
}));

jest.mock('@/shared/utils/backup', () => ({
  exportToJSON: jest.fn(() => Promise.resolve('{}')),
  exportToCSV: jest.fn(() => Promise.resolve('')),
  importFromJSON: jest.fn(() => Promise.resolve({ tasks: 0, categories: 0 })),
  shareExportFile: jest.fn(() => Promise.resolve()),
  pickImportFile: jest.fn(() => Promise.resolve('')),
}));

const mockSetThemeMode = jest.fn();
const mockSetWeekStartDay = jest.fn();
const mockSetAccentColor = jest.fn();
const mockSetDefaultPriority = jest.fn();
const mockSetDefaultCategoryId = jest.fn();
const mockSetLanguage = jest.fn();
const mockSetBadgeCountEnabled = jest.fn();

function setupStores() {
  (useSettingsStore as unknown as jest.Mock).mockReturnValue({
    themeMode: 'system',
    accentColor: '#6366F1',
    defaultCategoryId: null,
    defaultPriority: 'none',
    weekStartDay: 'sunday',
    language: 'system',
    badgeCountEnabled: true,
    setThemeMode: mockSetThemeMode,
    setAccentColor: mockSetAccentColor,
    setDefaultCategoryId: mockSetDefaultCategoryId,
    setDefaultPriority: mockSetDefaultPriority,
    setWeekStartDay: mockSetWeekStartDay,
    setLanguage: mockSetLanguage,
    setBadgeCountEnabled: mockSetBadgeCountEnabled,
  });

  (useCategoryStore as unknown as jest.Mock).mockReturnValue({
    categories: [],
  });

  (useTaskStore as unknown as jest.Mock).mockReturnValue({
    tasks: [],
    updateTask: jest.fn(),
  });
}

describe('SettingsPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupStores();
  });

  it('renders all setting sections', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('外观')).toBeTruthy();
    expect(getByText('默认值')).toBeTruthy();
    expect(getByText('日历')).toBeTruthy();
    expect(getByText('通知')).toBeTruthy();
    expect(getByText('数据')).toBeTruthy();
    expect(getByText('其他')).toBeTruthy();
  });

  it('renders theme selector with 3 options', () => {
    const { getAllByText, getByText } = render(<SettingsPage />);
    // '跟随系统' appears in both theme and language selectors
    expect(getAllByText('跟随系统').length).toBeGreaterThanOrEqual(2);
    expect(getByText('浅色')).toBeTruthy();
    expect(getByText('深色')).toBeTruthy();
  });

  it('renders week start day selector with 2 options', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('周日')).toBeTruthy();
    expect(getByText('周一')).toBeTruthy();
  });

  it('renders header with back button and title', () => {
    const { getByText, getByTestId } = render(<SettingsPage />);
    expect(getByText('设置')).toBeTruthy();
    expect(getByTestId('icon-arrow-left')).toBeTruthy();
  });

  it('renders theme color picker section', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('主题色')).toBeTruthy();
  });

  it('renders default category setting', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('默认分类')).toBeTruthy();
  });

  it('renders default priority setting', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('默认优先级')).toBeTruthy();
  });

  it('renders notification settings', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('通知权限')).toBeTruthy();
    expect(getByText('管理')).toBeTruthy();
  });

  it('renders data backup options', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('导出 JSON')).toBeTruthy();
    expect(getByText('导出 CSV')).toBeTruthy();
    expect(getByText('导入')).toBeTruthy();
    expect(getByText('清除已完成')).toBeTruthy();
  });

  it('renders language selector with 3 options', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('语言')).toBeTruthy();
    expect(getByText('中文')).toBeTruthy();
    expect(getByText('EN')).toBeTruthy();
  });

  it('renders badge count toggle', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('徽章数量')).toBeTruthy();
  });

  it('renders about section', () => {
    const { getByText } = render(<SettingsPage />);
    expect(getByText('关于')).toBeTruthy();
    expect(getByText('Litedo v1.0.0')).toBeTruthy();
  });
});
