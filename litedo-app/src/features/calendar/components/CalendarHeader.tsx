import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

export type ViewMode = 'month' | 'week' | 'day';

interface CalendarHeaderProps {
  currentDate: Date;
  viewMode: ViewMode;
  onDateChange: (date: Date) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onPressTitle: () => void;
}

const VIEW_MODES: { key: ViewMode; label: string }[] = [
  { key: 'month', label: '月' },
  { key: 'week', label: '周' },
  { key: 'day', label: '日' },
];

export default function CalendarHeader({
  currentDate,
  viewMode,
  onDateChange,
  onViewModeChange,
  onPressTitle,
}: CalendarHeaderProps) {
  const handlePrev = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') {
      d.setMonth(d.getMonth() - 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() - 7);
    } else {
      d.setDate(d.getDate() - 1);
    }
    onDateChange(d);
  };

  const handleNext = () => {
    const d = new Date(currentDate);
    if (viewMode === 'month') {
      d.setMonth(d.getMonth() + 1);
    } else if (viewMode === 'week') {
      d.setDate(d.getDate() + 7);
    } else {
      d.setDate(d.getDate() + 1);
    }
    onDateChange(d);
  };

  const titleText = getTitleText(currentDate, viewMode);

  return (
    <View style={styles.container}>
      {/* Navigation row */}
      <View style={styles.navRow}>
        <TouchableOpacity
          onPress={handlePrev}
          style={styles.arrowBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="chevron-left" size={22} color={Colors.text} />
        </TouchableOpacity>

        <TouchableOpacity onPress={onPressTitle} activeOpacity={0.6}>
          <Text style={styles.title}>{titleText}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={handleNext}
          style={styles.arrowBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="chevron-right" size={22} color={Colors.text} />
        </TouchableOpacity>
      </View>

      {/* View mode switcher */}
      <View style={styles.switcherRow}>
        {VIEW_MODES.map((vm) => (
          <TouchableOpacity
            key={vm.key}
            style={[
              styles.switcherBtn,
              viewMode === vm.key && styles.switcherBtnActive,
            ]}
            onPress={() => onViewModeChange(vm.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.switcherLabel,
                viewMode === vm.key && styles.switcherLabelActive,
              ]}
            >
              {vm.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

function getTitleText(date: Date, mode: ViewMode): string {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  if (mode === 'month') {
    return `${year}年${month}月`;
  }
  if (mode === 'week') {
    // Show the week range
    const dow = date.getDay();
    const start = new Date(date);
    start.setDate(date.getDate() - dow);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const sm = start.getMonth() + 1;
    const sd = start.getDate();
    const em = end.getMonth() + 1;
    const ed = end.getDate();
    if (sm === em) {
      return `${year}年${sm}月${sd}-${ed}日`;
    }
    return `${sm}月${sd}日 - ${em}月${ed}日`;
  }
  // Day mode
  return `${year}年${month}月${date.getDate()}日`;
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  arrowBtn: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
  switcherRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 8,
    padding: 2,
  },
  switcherBtn: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 6,
  },
  switcherBtnActive: {
    backgroundColor: Colors.primary,
  },
  switcherLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  switcherLabelActive: {
    color: Colors.textInverse,
  },
});
