import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Colors, PresetAccentColors } from '@/shared/constants/colors';
import { useSettingsStore, type ThemeMode, type WeekStartDay, type Language } from '@/shared/stores/settingsStore';
import { useCategoryStore } from '@/shared/stores/categoryStore';
import { useTaskStore } from '@/shared/stores/taskStore';
import {
  exportToJSON,
  exportToCSV,
  importFromJSON,
  shareExportFile,
  pickImportFile,
} from '@/shared/utils/backup';
import type { Priority } from '@/shared/types';
import PrioritySelector from '@/shared/components/PrioritySelector';
import ColorPicker from '@/shared/components/ColorPicker';

// -- Reusable building blocks --

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

function SettingRow({
  label,
  children,
  onPress,
}: {
  label: string;
  children?: React.ReactNode;
  onPress?: () => void;
}) {
  const Container = onPress ? TouchableOpacity : View;
  return (
    <Container
      style={styles.settingRow}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
    >
      <Text style={styles.settingLabel}>{label}</Text>
      {children}
    </Container>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmentedContainer}>
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <TouchableOpacity
            key={opt.value}
            style={[styles.segment, isActive && styles.segmentActive]}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.segmentText,
                isActive && styles.segmentTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function Chevron() {
  return (
    <Feather name="chevron-right" size={18} color={Colors.textTertiary} />
  );
}

// -- Main Settings Page --

export default function SettingsPage() {
  const router = useRouter();

  // Settings store
  const {
    themeMode,
    accentColor,
    defaultCategoryId,
    defaultPriority,
    weekStartDay,
    language,
    badgeCountEnabled,
    setThemeMode,
    setAccentColor,
    setDefaultCategoryId,
    setDefaultPriority,
    setWeekStartDay,
    setLanguage,
    setBadgeCountEnabled,
  } = useSettingsStore();

  // Category store for default category dropdown
  const categories = useCategoryStore((s) => s.categories);

  // Task store for clear completed
  const { tasks, updateTask } = useTaskStore();

  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleOpenNotificationSettings = useCallback(() => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  }, []);

  const handleClearCompleted = useCallback(() => {
    const completedCount = tasks.filter((t) => t.isCompleted).length;
    if (completedCount === 0) {
      Alert.alert('提示', '没有已完成的任务');
      return;
    }
    Alert.alert(
      '清除已完成任务',
      `确定要将 ${completedCount} 个已完成任务标记为未完成吗？`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '确定',
          style: 'destructive',
          onPress: async () => {
            const completed = tasks.filter((t) => t.isCompleted);
            for (const task of completed) {
              await updateTask(task.id, { isCompleted: false });
            }
          },
        },
      ],
    );
  }, [tasks, updateTask]);

  const handleExportJSON = useCallback(async () => {
    try {
      const json = await exportToJSON();
      await shareExportFile(json, 'litedo-backup.json');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '导出失败';
      Alert.alert('导出失败', msg);
    }
  }, []);

  const handleExportCSV = useCallback(async () => {
    try {
      const csv = await exportToCSV();
      await shareExportFile(csv, 'litedo-tasks.csv');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : '导出失败';
      Alert.alert('导出失败', msg);
    }
  }, []);

  const handleImport = useCallback(async () => {
    try {
      const content = await pickImportFile();
      const result = await importFromJSON(content);
      Alert.alert(
        '导入成功',
        `已导入 ${result.tasks} 个任务和 ${result.categories} 个分类`,
      );
    } catch (e: unknown) {
      if (e instanceof Error && e.message === 'File selection cancelled') return;
      const msg = e instanceof Error ? e.message : '导入失败';
      Alert.alert('导入失败', msg);
    }
  }, []);

  const defaultCategoryName = defaultCategoryId
    ? categories.find((c) => c.id === defaultCategoryId)?.name ?? '全部'
    : '全部';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>设置</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Appearance */}
        <SectionHeader title="外观" />
        <View style={styles.section}>
          <SettingRow label="主题">
            <SegmentedControl
              options={[
                { label: '跟随系统', value: 'system' as ThemeMode },
                { label: '浅色', value: 'light' as ThemeMode },
                { label: '深色', value: 'dark' as ThemeMode },
              ]}
              value={themeMode}
              onChange={setThemeMode}
            />
          </SettingRow>
          <View style={styles.rowDivider} />
          <View style={styles.colorRow}>
            <Text style={styles.settingLabel}>主题色</Text>
            <ColorPicker
              value={accentColor}
              onChange={setAccentColor}
              presets={PresetAccentColors}
            />
          </View>
        </View>

        {/* Defaults */}
        <SectionHeader title="默认值" />
        <View style={styles.section}>
          <SettingRow
            label="默认分类"
            onPress={() => setCategoryPickerVisible(!categoryPickerVisible)}
          >
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>{defaultCategoryName}</Text>
              <Chevron />
            </View>
          </SettingRow>
          {categoryPickerVisible && (
            <View style={styles.pickerContainer}>
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  defaultCategoryId === null && styles.pickerItemActive,
                ]}
                onPress={() => {
                  setDefaultCategoryId(null);
                  setCategoryPickerVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerItemText,
                    defaultCategoryId === null && styles.pickerItemTextActive,
                  ]}
                >
                  全部
                </Text>
                {defaultCategoryId === null && (
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </TouchableOpacity>
              {categories
                .filter((c) => c.id !== 'all')
                .map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.pickerItem,
                      defaultCategoryId === cat.id && styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      setDefaultCategoryId(cat.id);
                      setCategoryPickerVisible(false);
                    }}
                  >
                    <View style={styles.pickerItemRow}>
                      <View
                        style={[
                          styles.pickerColorDot,
                          { backgroundColor: cat.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.pickerItemText,
                          defaultCategoryId === cat.id &&
                            styles.pickerItemTextActive,
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </View>
                    {defaultCategoryId === cat.id && (
                      <Feather name="check" size={16} color={Colors.primary} />
                    )}
                  </TouchableOpacity>
                ))}
            </View>
          )}
          <View style={styles.rowDivider} />
          <View style={styles.colorRow}>
            <Text style={styles.settingLabel}>默认优先级</Text>
            <PrioritySelector
              value={defaultPriority}
              onChange={setDefaultPriority}
            />
          </View>
        </View>

        {/* Calendar */}
        <SectionHeader title="日历" />
        <View style={styles.section}>
          <SettingRow label="周起始日">
            <SegmentedControl
              options={[
                { label: '周日', value: 'sunday' as WeekStartDay },
                { label: '周一', value: 'monday' as WeekStartDay },
              ]}
              value={weekStartDay}
              onChange={setWeekStartDay}
            />
          </SettingRow>
        </View>

        {/* Notifications */}
        <SectionHeader title="通知" />
        <View style={styles.section}>
          <SettingRow
            label="通知权限"
            onPress={handleOpenNotificationSettings}
          >
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>管理</Text>
              <Chevron />
            </View>
          </SettingRow>
        </View>

        {/* Data */}
        <SectionHeader title="数据" />
        <View style={styles.section}>
          <SettingRow label="数据备份" onPress={handleExportJSON}>
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>导出 JSON</Text>
              <Chevron />
            </View>
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow label="数据备份" onPress={handleExportCSV}>
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>导出 CSV</Text>
              <Chevron />
            </View>
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow label="数据恢复" onPress={handleImport}>
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>导入</Text>
              <Chevron />
            </View>
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow label="清除已完成" onPress={handleClearCompleted}>
            <Chevron />
          </SettingRow>
        </View>

        {/* Other */}
        <SectionHeader title="其他" />
        <View style={styles.section}>
          <SettingRow label="语言">
            <SegmentedControl
              options={[
                { label: '跟随系统', value: 'system' as Language },
                { label: '中文', value: 'zh-CN' as Language },
                { label: 'EN', value: 'en' as Language },
              ]}
              value={language}
              onChange={setLanguage}
            />
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow label="徽章数量">
            <Switch
              value={badgeCountEnabled}
              onValueChange={setBadgeCountEnabled}
              trackColor={{ false: Colors.border, true: Colors.primary + '80' }}
              thumbColor={badgeCountEnabled ? Colors.primary : Colors.textTertiary}
            />
          </SettingRow>
          <View style={styles.rowDivider} />
          <SettingRow
            label="关于"
            onPress={() => router.push('/settings/about')}
          >
            <View style={styles.valueRow}>
              <Text style={styles.valueText}>Litedo v1.0.0</Text>
              <Chevron />
            </View>
          </SettingRow>
        </View>

        {/* Bottom spacer */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: 8,
    minWidth: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  headerSpacer: {
    minWidth: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
  },
  section: {
    backgroundColor: Colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  settingLabel: {
    fontSize: 16,
    color: Colors.text,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  valueText: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginLeft: 16,
  },
  colorRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 8,
    padding: 2,
  },
  segment: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  segmentActive: {
    backgroundColor: Colors.background,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  pickerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  pickerItemActive: {
    backgroundColor: Colors.primary + '10',
  },
  pickerItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pickerColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  pickerItemText: {
    fontSize: 15,
    color: Colors.text,
  },
  pickerItemTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
