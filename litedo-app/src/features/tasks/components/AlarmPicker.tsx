import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import DatePicker from '@/shared/components/DatePicker';
import TimePicker from '@/shared/components/TimePicker';

interface Alarm {
  id: string;
  offsetMinutes: number; // negative = before due date, 0 = at due date
  customDate?: string;   // ISO string for custom alarm
}

interface AlarmPickerProps {
  taskId: string;
  dueDate: string | null;
  alarms: Alarm[];
  onChange: (alarms: Alarm[]) => void;
}

const QUICK_OPTIONS: { label: string; minutes: number }[] = [
  { label: '准时', minutes: 0 },
  { label: '5分钟前', minutes: -5 },
  { label: '15分钟前', minutes: -15 },
  { label: '30分钟前', minutes: -30 },
  { label: '1小时前', minutes: -60 },
  { label: '1天前', minutes: -1440 },
];

const MAX_ALARMS = 3;

function formatAlarmLabel(alarm: Alarm): string {
  if (alarm.customDate) {
    const d = new Date(alarm.customDate);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const hour = d.getHours().toString().padStart(2, '0');
    const minute = d.getMinutes().toString().padStart(2, '0');
    return `${month}月${day}日 ${hour}:${minute}`;
  }
  const option = QUICK_OPTIONS.find((o) => o.minutes === alarm.offsetMinutes);
  return option ? option.label : `${Math.abs(alarm.offsetMinutes)}分钟前`;
}

export default function AlarmPicker({
  taskId,
  dueDate,
  alarms,
  onChange,
}: AlarmPickerProps) {
  const [pickerVisible, setPickerVisible] = useState(false);
  const [customDatePickerVisible, setCustomDatePickerVisible] = useState(false);
  const [customTimePickerVisible, setCustomTimePickerVisible] = useState(false);
  const [customDate, setCustomDate] = useState<Date | null>(null);

  const canAddMore = alarms.length < MAX_ALARMS;
  const hasDueDate = !!dueDate;

  const handleQuickAdd = useCallback(
    (minutes: number) => {
      if (!canAddMore) return;
      const newAlarm: Alarm = {
        id: `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        offsetMinutes: minutes,
      };
      onChange([...alarms, newAlarm]);
      setPickerVisible(false);
    },
    [alarms, onChange, canAddMore],
  );

  const handleCustomDateConfirm = useCallback((date: Date) => {
    setCustomDate(date);
    setCustomDatePickerVisible(false);
    setCustomTimePickerVisible(true);
  }, []);

  const handleCustomTimeConfirm = useCallback(
    (timeDate: Date) => {
      if (!customDate) return;
      const combined = new Date(customDate);
      combined.setHours(timeDate.getHours(), timeDate.getMinutes(), 0, 0);

      const newAlarm: Alarm = {
        id: `alarm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        offsetMinutes: 0,
        customDate: combined.toISOString(),
      };
      onChange([...alarms, newAlarm]);
      setCustomTimePickerVisible(false);
      setPickerVisible(false);
    },
    [customDate, alarms, onChange],
  );

  const handleRemove = useCallback(
    (alarmId: string) => {
      onChange(alarms.filter((a) => a.id !== alarmId));
    },
    [alarms, onChange],
  );

  return (
    <View style={styles.container}>
      {/* Existing alarms */}
      {alarms.map((alarm) => (
        <View key={alarm.id} style={styles.alarmItem}>
          <Feather name="bell" size={16} color={Colors.textSecondary} />
          <Text style={styles.alarmLabel}>{formatAlarmLabel(alarm)}</Text>
          <TouchableOpacity
            onPress={() => handleRemove(alarm.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={16} color={Colors.textTertiary} />
          </TouchableOpacity>
        </View>
      ))}

      {/* Add alarm button */}
      {canAddMore && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setPickerVisible(true)}
          activeOpacity={0.7}
        >
          <Feather name="bell" size={16} color={Colors.primary} />
          <Text style={styles.addText}>添加提醒</Text>
        </TouchableOpacity>
      )}

      {/* Picker modal */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setPickerVisible(false)}>
          <Pressable style={styles.modal} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>选择提醒时间</Text>

            {/* Quick options (only if due date exists) */}
            {hasDueDate && (
              <>
                <Text style={styles.sectionLabel}>相对提醒</Text>
                {QUICK_OPTIONS.map((opt) => (
                  <TouchableOpacity
                    key={opt.minutes}
                    style={styles.optionItem}
                    onPress={() => handleQuickAdd(opt.minutes)}
                  >
                    <Text style={styles.optionText}>{opt.label}</Text>
                    <Feather name="chevron-right" size={16} color={Colors.textTertiary} />
                  </TouchableOpacity>
                ))}
              </>
            )}

            {/* Custom option */}
            <Text style={[styles.sectionLabel, hasDueDate && { marginTop: 12 }]}>
              自定义时间
            </Text>
            <TouchableOpacity
              style={styles.optionItem}
              onPress={() => {
                setPickerVisible(false);
                setCustomDatePickerVisible(true);
              }}
            >
              <Text style={styles.optionText}>选择日期和时间</Text>
              <Feather name="calendar" size={16} color={Colors.textTertiary} />
            </TouchableOpacity>

            {!hasDueDate && (
              <Text style={styles.hint}>
                设置截止日期后可使用相对提醒选项
              </Text>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom date/time pickers */}
      <DatePicker
        visible={customDatePickerVisible}
        value={customDate}
        onChange={handleCustomDateConfirm}
        onClose={() => setCustomDatePickerVisible(false)}
      />
      <TimePicker
        visible={customTimePickerVisible}
        value={customDate}
        onChange={handleCustomTimeConfirm}
        onClose={() => setCustomTimePickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  alarmItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  alarmLabel: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  addText: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: 300,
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
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  optionText: {
    fontSize: 15,
    color: Colors.text,
  },
  hint: {
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'center',
    marginTop: 8,
  },
});
