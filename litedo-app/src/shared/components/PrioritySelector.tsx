import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import type { Priority } from '@/shared/types';

interface PrioritySelectorProps {
  value: Priority;
  onChange: (priority: Priority) => void;
}

const PRIORITY_OPTIONS: { value: Priority; label: string }[] = [
  { value: 'high', label: '高' },
  { value: 'medium', label: '中' },
  { value: 'low', label: '低' },
  { value: 'none', label: '无' },
];

export default function PrioritySelector({ value, onChange }: PrioritySelectorProps) {
  return (
    <View style={styles.container}>
      {PRIORITY_OPTIONS.map((opt) => {
        const isSelected = value === opt.value;
        const color = PriorityColors[opt.value];

        return (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.chip,
              isSelected ? { backgroundColor: color, borderColor: color } : styles.chipUnselected,
            ]}
            onPress={() => onChange(opt.value)}
            activeOpacity={0.7}
          >
            {opt.value !== 'none' && (
              <View
                style={[
                  styles.dot,
                  { backgroundColor: isSelected ? Colors.textInverse : color },
                ]}
              />
            )}
            <Text
              style={[
                styles.chipText,
                isSelected ? styles.chipTextSelected : { color },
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

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
  },
  chipUnselected: {
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  chipTextSelected: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
});
