import React, { useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import type { Task } from '@/shared/types';
import {
  getTasksForDate,
  groupTasksByTime,
  formatHour,
} from '@/features/calendar/utils/calendarUtils';

const HOUR_START = 6;
const HOUR_END = 23;
const HOUR_HEIGHT = 60;

interface DayViewProps {
  selectedDate: Date;
  tasks: Task[];
  categoryColorMap: Map<string, string>;
  onCreateTaskAtTime?: (hour: number) => void;
}

export default function DayView({
  selectedDate,
  tasks,
  categoryColorMap,
  onCreateTaskAtTime,
}: DayViewProps) {
  const dayTasks = useMemo(
    () => getTasksForDate(tasks, selectedDate),
    [tasks, selectedDate],
  );

  const { allDay, timed } = useMemo(
    () => groupTasksByTime(dayTasks),
    [dayTasks],
  );

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = HOUR_START; h <= HOUR_END; h++) arr.push(h);
    return arr;
  }, []);

  return (
    <View style={styles.container}>
      {/* All-day tasks */}
      {allDay.length > 0 && (
        <View style={styles.allDaySection}>
          <Text style={styles.allDayLabel}>All Day</Text>
          {allDay.map((task) => {
            const color = task.categoryId
              ? categoryColorMap.get(task.categoryId) ?? Colors.textTertiary
              : Colors.textTertiary;
            return (
              <View
                key={task.id}
                style={[styles.allDayBlock, { backgroundColor: color + '30' }]}
              >
                <Text style={[styles.allDayBlockText, { color }]} numberOfLines={1}>
                  {task.title}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Time grid */}
      <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <View style={styles.timeGrid}>
          {hours.map((hour) => (
            <TouchableOpacity
              key={hour}
              style={[styles.hourRow, { height: HOUR_HEIGHT }]}
              onPress={() => onCreateTaskAtTime?.(hour)}
              activeOpacity={0.5}
            >
              <View style={styles.timeGutter}>
                <Text style={styles.hourLabel}>{formatHour(hour)}</Text>
              </View>
              <View style={styles.hourContent}>
                <View style={styles.hourLine} />
              </View>
            </TouchableOpacity>
          ))}

          {/* Task blocks overlay */}
          <View style={styles.taskOverlay}>
            <View style={styles.timeGutter} />
            <View style={styles.taskColumn}>
              {timed.map((task) => {
                if (!task.dueDate) return null;
                const d = new Date(task.dueDate);
                const hour = d.getHours();
                const minute = d.getMinutes();
                if (hour < HOUR_START || hour > HOUR_END) return null;

                const top =
                  (hour - HOUR_START) * HOUR_HEIGHT +
                  (minute / 60) * HOUR_HEIGHT;
                const color = task.categoryId
                  ? categoryColorMap.get(task.categoryId) ?? Colors.textTertiary
                  : PriorityColors[task.priority] ?? Colors.textTertiary;

                return (
                  <View
                    key={task.id}
                    style={[
                      styles.taskBlock,
                      {
                        top,
                        backgroundColor: color + '25',
                        borderLeftColor: color,
                      },
                    ]}
                  >
                    <Text
                      style={[styles.taskBlockTitle, { color }]}
                      numberOfLines={2}
                    >
                      {task.title}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  allDaySection: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  allDayLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textTertiary,
    marginBottom: 4,
  },
  allDayBlock: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 2,
  },
  allDayBlockText: {
    fontSize: 13,
    fontWeight: '500',
  },
  scrollBody: {
    flex: 1,
  },
  timeGrid: {
    position: 'relative',
  },
  hourRow: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderLight,
  },
  timeGutter: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  hourLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  hourContent: {
    flex: 1,
  },
  hourLine: {
    flex: 1,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderLight,
  },
  taskOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  taskColumn: {
    flex: 1,
    position: 'relative',
  },
  taskBlock: {
    position: 'absolute',
    left: 4,
    right: 4,
    height: 54,
    borderRadius: 6,
    borderLeftWidth: 3,
    paddingHorizontal: 6,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  taskBlockTitle: {
    fontSize: 13,
    fontWeight: '500',
  },
});
