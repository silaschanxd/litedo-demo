import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '@/shared/constants/colors';
import type { Task } from '@/shared/types';
import {
  getMonthDays,
  getWeekLabels,
  getTasksForDate,
  type DayInfo,
} from '@/features/calendar/utils/calendarUtils';

interface MonthViewProps {
  currentDate: Date;
  tasks: Task[];
  selectedDate: Date;
  onDayPress: (date: Date) => void;
  weekStartDay: 0 | 1;
  categoryColorMap: Map<string, string>;
}

export default function MonthView({
  currentDate,
  tasks,
  selectedDate,
  onDayPress,
  weekStartDay,
  categoryColorMap,
}: MonthViewProps) {
  const days = useMemo(
    () => getMonthDays(currentDate.getFullYear(), currentDate.getMonth(), weekStartDay),
    [currentDate.getFullYear(), currentDate.getMonth(), weekStartDay],
  );

  const labels = useMemo(() => getWeekLabels(weekStartDay), [weekStartDay]);

  return (
    <View style={styles.container}>
      {/* Weekday header */}
      <View style={styles.weekRow}>
        {labels.map((label) => (
          <View key={label} style={styles.weekCell}>
            <Text style={styles.weekLabel}>{label}</Text>
          </View>
        ))}
      </View>

      {/* Day grid */}
      <View style={styles.grid}>
        {days.map((day, idx) => (
          <DayCell
            key={idx}
            day={day}
            tasks={tasks}
            selectedDate={selectedDate}
            onPress={onDayPress}
            categoryColorMap={categoryColorMap}
          />
        ))}
      </View>
    </View>
  );
}

interface DayCellProps {
  day: DayInfo;
  tasks: Task[];
  selectedDate: Date;
  onPress: (date: Date) => void;
  categoryColorMap: Map<string, string>;
}

function DayCell({ day, tasks, selectedDate, onPress, categoryColorMap }: DayCellProps) {
  const isSelected =
    day.date.getFullYear() === selectedDate.getFullYear() &&
    day.date.getMonth() === selectedDate.getMonth() &&
    day.date.getDate() === selectedDate.getDate();

  const dayTasks = useMemo(
    () => getTasksForDate(tasks, day.date),
    [tasks, day.date],
  );

  const dotColors = useMemo(() => {
    const colors: string[] = [];
    for (const task of dayTasks) {
      if (colors.length >= 3) break;
      const catColor = task.categoryId
        ? categoryColorMap.get(task.categoryId)
        : undefined;
      colors.push(catColor ?? '#9ca3af');
    }
    return colors;
  }, [dayTasks, categoryColorMap]);

  return (
    <TouchableOpacity
      style={styles.cell}
      onPress={() => onPress(day.date)}
      activeOpacity={0.6}
    >
      {/* Day number */}
      <View
        style={[
          styles.dayCircle,
          day.isToday && !isSelected && styles.todayCircle,
          isSelected && styles.selectedCircle,
        ]}
      >
        <Text
          style={[
            styles.dayText,
            !day.isCurrentMonth && styles.dayTextOutside,
            day.isToday && !isSelected && styles.todayText,
            isSelected && styles.selectedText,
          ]}
        >
          {day.dayOfMonth}
        </Text>
      </View>

      {/* Task dots */}
      {dotColors.length > 0 && (
        <View style={styles.dotsRow}>
          {dotColors.map((color, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: color }]} />
          ))}
        </View>
      )}
    </TouchableOpacity>
  );
}

const CELL_SIZE = 40;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textTertiary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${100 / 7}%`,
    height: CELL_SIZE + 12,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  dayCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCircle: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  selectedCircle: {
    backgroundColor: Colors.primary,
  },
  dayText: {
    fontSize: 14,
    color: Colors.text,
  },
  dayTextOutside: {
    color: Colors.textTertiary,
  },
  todayText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  selectedText: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
  dotsRow: {
    flexDirection: 'row',
    marginTop: 2,
    justifyContent: 'center',
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginHorizontal: 1,
  },
});
