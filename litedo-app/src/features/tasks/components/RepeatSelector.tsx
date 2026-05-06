import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface RepeatSelectorProps {
  value: string | null;
  onChange: (rule: string | null) => void;
}

type RepeatPreset = {
  label: string;
  rule: string | null;
};

const PRESETS: RepeatPreset[] = [
  { label: '不重复', rule: null },
  { label: '每天', rule: 'RRULE:FREQ=DAILY' },
  { label: '工作日', rule: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR' },
  { label: '每周', rule: 'weekly' }, // needs day picker
  { label: '每月', rule: 'monthly' }, // needs date picker
  { label: '每年', rule: 'RRULE:FREQ=YEARLY' },
  { label: '自定义', rule: 'custom' },
];

const DAY_LABELS = [
  { key: 'MO', label: '一' },
  { key: 'TU', label: '二' },
  { key: 'WE', label: '三' },
  { key: 'TH', label: '四' },
  { key: 'FR', label: '五' },
  { key: 'SA', label: '六' },
  { key: 'SU', label: '日' },
];

const CUSTOM_UNITS = [
  { value: 'DAILY', label: '天' },
  { value: 'WEEKLY', label: '周' },
  { value: 'MONTHLY', label: '月' },
  { value: 'YEARLY', label: '年' },
];

function parseWeeklyDays(rule: string | null): string[] {
  if (!rule || !rule.includes('FREQ=WEEKLY') || !rule.includes('BYDAY=')) return [];
  const match = rule.match(/BYDAY=([A-Z,]+)/);
  if (!match) return [];
  return match[1].split(',');
}

function parseMonthlyDate(rule: string | null): number {
  if (!rule || !rule.includes('FREQ=MONTHLY') || !rule.includes('BYMONTHDAY=')) return 1;
  const match = rule.match(/BYMONTHDAY=(\d+)/);
  return match ? parseInt(match[1], 10) : 1;
}

function parseCustomInterval(rule: string | null): { interval: number; freq: string } {
  if (!rule || !rule.includes('FREQ=')) return { interval: 1, freq: 'DAILY' };
  const freqMatch = rule.match(/FREQ=(\w+)/);
  const intervalMatch = rule.match(/INTERVAL=(\d+)/);
  return {
    interval: intervalMatch ? parseInt(intervalMatch[1], 10) : 1,
    freq: freqMatch ? freqMatch[1] : 'DAILY',
  };
}

function detectPreset(rule: string | null): string {
  if (rule === null) return 'none';
  if (rule === 'RRULE:FREQ=DAILY') return 'daily';
  if (rule === 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR') return 'workday';
  if (rule === 'RRULE:FREQ=YEARLY') return 'yearly';
  if (rule.includes('FREQ=WEEKLY') && rule.includes('BYDAY=') && !rule.includes('INTERVAL=')) return 'weekly';
  if (rule.includes('FREQ=MONTHLY') && rule.includes('BYMONTHDAY=')) return 'monthly';
  return 'custom';
}

export default function RepeatSelector({ value, onChange }: RepeatSelectorProps) {
  const [modalVisible, setModalVisible] = useState(false);

  const currentPreset = useMemo(() => detectPreset(value), [value]);
  const weeklyDays = useMemo(() => parseWeeklyDays(value), [value]);
  const monthlyDate = useMemo(() => parseMonthlyDate(value), [value]);
  const custom = useMemo(() => parseCustomInterval(value), [value]);

  const [selectedDays, setSelectedDays] = useState<string[]>(weeklyDays);
  const [selectedMonthDate, setSelectedMonthDate] = useState(monthlyDate);
  const [customInterval, setCustomInterval] = useState(custom.interval);
  const [customFreq, setCustomFreq] = useState(custom.freq);

  const displayLabel = useMemo(() => {
    if (value === null) return '不重复';
    const preset = PRESETS.find(
      (p) => p.rule === value && p.rule !== 'weekly' && p.rule !== 'monthly' && p.rule !== 'custom',
    );
    if (preset) return preset.label;
    if (currentPreset === 'weekly') return `每周 (${weeklyDays.map((d) => DAY_LABELS.find((l) => l.key === d)?.label).join(', ')})`;
    if (currentPreset === 'monthly') return `每月 ${monthlyDate}日`;
    if (currentPreset === 'custom') return `每${custom.interval}${CUSTOM_UNITS.find((u) => u.value === custom.freq)?.label || ''}`;
    return '自定义';
  }, [value, currentPreset, weeklyDays, monthlyDate, custom]);

  const handlePresetSelect = useCallback(
    (preset: RepeatPreset) => {
      if (preset.rule === null) {
        onChange(null);
        setModalVisible(false);
      } else if (preset.rule === 'weekly') {
        setSelectedDays(weeklyDays);
      } else if (preset.rule === 'monthly') {
        setSelectedMonthDate(monthlyDate);
      } else if (preset.rule === 'custom') {
        setCustomInterval(custom.interval);
        setCustomFreq(custom.freq);
      } else {
        onChange(preset.rule);
        setModalVisible(false);
      }
    },
    [onChange, weeklyDays, monthlyDate, custom],
  );

  const handleToggleDay = useCallback((day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  }, []);

  const handleConfirmWeekly = useCallback(() => {
    if (selectedDays.length === 0) return;
    onChange(`RRULE:FREQ=WEEKLY;BYDAY=${selectedDays.join(',')}`);
    setModalVisible(false);
  }, [selectedDays, onChange]);

  const handleConfirmMonthly = useCallback(() => {
    onChange(`RRULE:FREQ=MONTHLY;BYMONTHDAY=${selectedMonthDate}`);
    setModalVisible(false);
  }, [selectedMonthDate, onChange]);

  const handleConfirmCustom = useCallback(() => {
    const interval = Math.max(1, customInterval);
    onChange(`RRULE:FREQ=${customFreq};INTERVAL=${interval}`);
    setModalVisible(false);
  }, [customInterval, customFreq, onChange]);

  return (
    <>
      <TouchableOpacity
        style={styles.selector}
        onPress={() => setModalVisible(true)}
        activeOpacity={0.7}
      >
        <Feather name="repeat" size={16} color={Colors.textSecondary} style={styles.selectorIcon} />
        <Text style={styles.selectorText}>{displayLabel}</Text>
        <Feather name="chevron-right" size={16} color={Colors.textTertiary} />
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setModalVisible(false)}>
          <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>重复规则</Text>

            <ScrollView style={styles.presetList} showsVerticalScrollIndicator={false}>
              {PRESETS.map((preset) => {
                const isActive =
                  (preset.rule === null && value === null) ||
                  (preset.rule !== null &&
                    preset.rule !== 'weekly' &&
                    preset.rule !== 'monthly' &&
                    preset.rule !== 'custom' &&
                    preset.rule === value) ||
                  (preset.rule === 'weekly' && currentPreset === 'weekly') ||
                  (preset.rule === 'monthly' && currentPreset === 'monthly') ||
                  (preset.rule === 'custom' && currentPreset === 'custom');

                return (
                  <View key={preset.label}>
                    <TouchableOpacity
                      style={[styles.presetItem, isActive && styles.presetItemActive]}
                      onPress={() => handlePresetSelect(preset)}
                    >
                      <Text
                        style={[styles.presetLabel, isActive && styles.presetLabelActive]}
                      >
                        {preset.label}
                      </Text>
                      {isActive && (
                        <Feather name="check" size={18} color={Colors.primary} />
                      )}
                    </TouchableOpacity>

                    {/* Weekly day picker */}
                    {preset.rule === 'weekly' && currentPreset === 'weekly' && (
                      <View style={styles.expandedSection}>
                        <View style={styles.dayRow}>
                          {DAY_LABELS.map((day) => (
                            <TouchableOpacity
                              key={day.key}
                              style={[
                                styles.dayChip,
                                selectedDays.includes(day.key) && styles.dayChipActive,
                              ]}
                              onPress={() => handleToggleDay(day.key)}
                            >
                              <Text
                                style={[
                                  styles.dayChipText,
                                  selectedDays.includes(day.key) && styles.dayChipTextActive,
                                ]}
                              >
                                {day.label}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                        <TouchableOpacity
                          style={styles.confirmMini}
                          onPress={handleConfirmWeekly}
                        >
                          <Text style={styles.confirmMiniText}>确认</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {/* Monthly date picker */}
                    {preset.rule === 'monthly' && currentPreset === 'monthly' && (
                      <View style={styles.expandedSection}>
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.dateChipRow}
                        >
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                            <TouchableOpacity
                              key={d}
                              style={[
                                styles.dateChip,
                                selectedMonthDate === d && styles.dateChipActive,
                              ]}
                              onPress={() => setSelectedMonthDate(d)}
                            >
                              <Text
                                style={[
                                  styles.dateChipText,
                                  selectedMonthDate === d && styles.dateChipTextActive,
                                ]}
                              >
                                {d}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </ScrollView>
                        <TouchableOpacity
                          style={styles.confirmMini}
                          onPress={handleConfirmMonthly}
                        >
                          <Text style={styles.confirmMiniText}>确认</Text>
                        </TouchableOpacity>
                      </View>
                    )}

                    {/* Custom interval picker */}
                    {preset.rule === 'custom' && currentPreset === 'custom' && (
                      <View style={styles.expandedSection}>
                        <View style={styles.customRow}>
                          <Text style={styles.customLabel}>每</Text>
                          <View style={styles.intervalPicker}>
                            {[1, 2, 3, 5, 7, 14].map((n) => (
                              <TouchableOpacity
                                key={n}
                                style={[
                                  styles.intervalChip,
                                  customInterval === n && styles.intervalChipActive,
                                ]}
                                onPress={() => setCustomInterval(n)}
                              >
                                <Text
                                  style={[
                                    styles.intervalChipText,
                                    customInterval === n && styles.intervalChipTextActive,
                                  ]}
                                >
                                  {n}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                        <View style={styles.customRow}>
                          <Text style={styles.customLabel}>单位</Text>
                          <View style={styles.intervalPicker}>
                            {CUSTOM_UNITS.map((unit) => (
                              <TouchableOpacity
                                key={unit.value}
                                style={[
                                  styles.intervalChip,
                                  customFreq === unit.value && styles.intervalChipActive,
                                ]}
                                onPress={() => setCustomFreq(unit.value)}
                              >
                                <Text
                                  style={[
                                    styles.intervalChipText,
                                    customFreq === unit.value && styles.intervalChipTextActive,
                                  ]}
                                >
                                  {unit.label}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                        <TouchableOpacity
                          style={styles.confirmMini}
                          onPress={handleConfirmCustom}
                        >
                          <Text style={styles.confirmMiniText}>确认</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectorIcon: {
    marginRight: 8,
  },
  selectorText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: 320,
    maxHeight: '70%',
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  presetList: {
    maxHeight: 400,
  },
  presetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  presetItemActive: {
    backgroundColor: Colors.primary + '12',
  },
  presetLabel: {
    fontSize: 15,
    color: Colors.text,
  },
  presetLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  expandedSection: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  dayRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  dayChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dayChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  dayChipTextActive: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
  confirmMini: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  confirmMiniText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textInverse,
  },
  dateChipRow: {
    gap: 6,
    marginBottom: 10,
  },
  dateChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dateChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  dateChipTextActive: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  customLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    minWidth: 30,
  },
  intervalPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  intervalChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  intervalChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  intervalChipText: {
    fontSize: 13,
    color: Colors.textSecondary,
  },
  intervalChipTextActive: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
});
