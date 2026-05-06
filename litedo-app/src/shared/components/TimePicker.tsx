import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  TextInput,
} from 'react-native';
import { Colors } from '@/shared/constants/colors';

interface TimePickerProps {
  value: Date | null;
  onChange: (date: Date) => void;
  visible: boolean;
  onClose?: () => void;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

export default function TimePicker({ value, onChange, visible, onClose }: TimePickerProps) {
  const initialHour = value ? value.getHours() : 9;
  const initialMinute = value ? value.getMinutes() : 0;

  const [hourText, setHourText] = useState(pad(initialHour));
  const [minuteText, setMinuteText] = useState(pad(initialMinute));

  const handleConfirm = useCallback(() => {
    const h = Math.max(0, Math.min(23, parseInt(hourText, 10) || 0));
    const m = Math.max(0, Math.min(59, parseInt(minuteText, 10) || 0));
    const date = value ? new Date(value) : new Date();
    date.setHours(h, m, 0, 0);
    onChange(date);
    onClose?.();
  }, [hourText, minuteText, value, onChange, onClose]);

  const handleHourChange = useCallback((text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
    setHourText(cleaned);
  }, []);

  const handleMinuteChange = useCallback((text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 2);
    setMinuteText(cleaned);
  }, []);

  const quickOptions = [
    { label: '09:00', h: 9, m: 0 },
    { label: '12:00', h: 12, m: 0 },
    { label: '18:00', h: 18, m: 0 },
    { label: '21:00', h: 21, m: 0 },
  ];

  const handleQuick = useCallback(
    (h: number, m: number) => {
      const date = value ? new Date(value) : new Date();
      date.setHours(h, m, 0, 0);
      onChange(date);
      onClose?.();
    },
    [value, onChange, onClose],
  );

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.title}>选择时间</Text>

          {/* Quick options */}
          <View style={styles.quickRow}>
            {quickOptions.map((opt) => (
              <TouchableOpacity
                key={opt.label}
                style={styles.quickButton}
                onPress={() => handleQuick(opt.h, opt.m)}
              >
                <Text style={styles.quickButtonText}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Manual input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.timeInput}
              value={hourText}
              onChangeText={handleHourChange}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
            <Text style={styles.separator}>:</Text>
            <TextInput
              style={styles.timeInput}
              value={minuteText}
              onChangeText={handleMinuteChange}
              keyboardType="number-pad"
              maxLength={2}
              selectTextOnFocus
            />
          </View>

          {/* Confirm button */}
          <TouchableOpacity style={styles.confirmButton} onPress={handleConfirm}>
            <Text style={styles.confirmText}>确定</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: 280,
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 16,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  quickButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  quickButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.primary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  timeInput: {
    width: 64,
    height: 56,
    fontSize: 28,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  separator: {
    fontSize: 28,
    fontWeight: '600',
    color: Colors.text,
    marginHorizontal: 8,
  },
  confirmButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  confirmText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textInverse,
  },
});
