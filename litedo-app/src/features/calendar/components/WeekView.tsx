import React, { useMemo, useCallback } from 'react';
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
  getWeekDays,
  getWeekLabels,
  getTasksForDate,
  isSameDay,
  groupTasksByTime,
  formatHour,
} from '@/features/calendar/utils/calendarUtils';

const HOUR_START = 6;
const HOUR_END = 23;
const HOUR_HEIGHT = 60;

interface WeekViewProps {
  currentDate: Date;
  tasks: Task[];
  selectedDate: Date;
  onDayPress: (date: Date) => void;
  weekStartDay: 0 | 1;
  categoryColorMap: Map<string, string>;
}

export default function WeekView({
  currentDate,
  tasks,
  selectedDate,
  onDayPress,
  weekStartDay,
  categoryColorMap,
}: WeekViewProps) {
  const weekDays = useMemo(
    () => getWeekDays(currentDate, weekStartDay),
    [currentDate, weekStartDay],
  );

  const labels = useMemo(() => getWeekLabels(weekStartDay), [weekStartDay]);

  const hours = useMemo(() => {
    const arr: number[] = [];
    for (let h = HOUR_START; h <= HOUR_END; h++) arr.push(h);
    return arr;
  }, []);

  return (
    <View style={styles.container}>
      {/* Day header row */}
      <View style={styles.headerRow}>
        <View style={styles.timeGutter} />
        {weekDays.map((day, idx) => {
          const today = isSameDay(day, new Date());
          const selected = isSameDay(day, selectedDate);
          return (
            <TouchableOpacity
              key={idx}
              style={styles.headerCell}
              onPress={() => onDayPress(day)}
              activeOpacity={0.6}
            >
              <Text style={[styles.headerLabel, !today && styles.headerLabelDim]}>
                {labels[idx]}
              </Text>
              <View
                style={[
                  styles.headerDayCircle,
                  today && !selected && styles.headerTodayCircle,
                  selected && styles.headerSelectedCircle,
                ]}
              >
                <Text
                  style={[
                    styles.headerDayNum,
                    today && !selected && styles.headerTodayText,
                    selected && styles.headerSelectedText,
                  ]}
                >
                  {day.getDate()}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* All-day tasks row */}
      <AllDayRow weekDays={weekDays} tasks={tasks} categoryColorMap={categoryColorMap} />

      {/* Time grid */}
      <ScrollView style={styles.scrollBody} showsVerticalScrollIndicator={false}>
        <View style={styles.timeGrid}>
          {/* Hour labels + grid lines */}
          {hours.map((hour) => (
            <View key={hour} style={[styles.hourRow, { height: HOUR_HEIGHT }]}>
              <View style={styles.timeGutter}>
                <Text style={styles.hourLabel}>{formatHour(hour)}</Text>
              </View>
              <View style={styles.hourLine} />
            </View>
          ))}

          {/* Task blocks overlay for each day */}
          <View style={styles.taskOverlay}>
            <View style={styles.timeGutter} />
            {weekDays.map((day, dayIdx) => (
              <DayColumn
                key={dayIdx}
                day={day}
                tasks={tasks}
                categoryColorMap={categoryColorMap}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

/** All-day tasks displayed above the time grid. */
function AllDayRow({
  weekDays,
  tasks,
  categoryColorMap,
}: {
  weekDays: Date[];
  tasks: Task[];
  categoryColorMap: Map<string, string>;
}) {
  const allDayTasks = useMemo(() => {
    const result: { dayIdx: number; task: Task }[] = [];
    weekDays.forEach((day, idx) => {
      const dayTasks = getTasksForDate(tasks, day);
      for (const t of dayTasks) {
        if (!t.dueDate) {
          result.push({ dayIdx: idx, task: t });
        } else {
          const d = new Date(t.dueDate);
          if (d.getHours() === 0 && d.getMinutes() === 0) {
            result.push({ dayIdx: idx, task: t });
          }
        }
      }
    });
    return result;
  }, [weekDays, tasks]);

  if (allDayTasks.length === 0) return null;

  return (
    <View style={styles.allDayContainer}>
      <View style={styles.timeGutter}>
        <Text style={styles.allDayLabel}>All</Text>
      </View>
      <View style={styles.allDayContent}>
        {weekDays.map((day, idx) => {
          const dayAllDay = allDayTasks.filter((t) => t.dayIdx === idx);
          return (
            <View key={idx} style={styles.allDayCell}>
              {dayAllDay.map(({ task }) => {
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
          );
        })}
      </View>
    </View>
  );
}

/** A single day column showing timed task blocks. */
function DayColumn({
  day,
  tasks,
  categoryColorMap,
}: {
  day: Date;
  tasks: Task[];
  categoryColorMap: Map<string, string>;
}) {
  const dayTasks = useMemo(() => {
    const all = getTasksForDate(tasks, day);
    const { timed } = groupTasksByTime(all);
    return timed;
  }, [tasks, day]);

  return (
    <View style={styles.dayColumn}>
      {dayTasks.map((task) => {
        if (!task.dueDate) return null;
        const d = new Date(task.dueDate);
        const hour = d.getHours();
        const minute = d.getMinutes();
        if (hour < HOUR_START || hour > HOUR_END) return null;

        const top = (hour - HOUR_START) * HOUR_HEIGHT + (minute / 60) * HOUR_HEIGHT;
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
            <Text style={[styles.taskBlockTitle, { color }]} numberOfLines={2}>
              {task.title}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingVertical: 6,
  },
  timeGutter: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCell: {
    flex: 1,
    alignItems: 'center',
  },
  headerLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 2,
  },
  headerLabelDim: {
    color: Colors.textTertiary,
  },
  headerDayCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTodayCircle: {
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  headerSelectedCircle: {
    backgroundColor: Colors.primary,
  },
  headerDayNum: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.text,
  },
  headerTodayText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  headerSelectedText: {
    color: Colors.textInverse,
    fontWeight: '600',
  },
  allDayContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingVertical: 4,
    minHeight: 28,
  },
  allDayLabel: {
    fontSize: 10,
    color: Colors.textTertiary,
  },
  allDayContent: {
    flex: 1,
    flexDirection: 'row',
  },
  allDayCell: {
    flex: 1,
    paddingHorizontal: 1,
  },
  allDayBlock: {
    borderRadius: 3,
    paddingHorizontal: 3,
    paddingVertical: 1,
    marginBottom: 1,
  },
  allDayBlockText: {
    fontSize: 10,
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
  hourLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
  },
  hourLine: {
    flex: 1,
  },
  taskOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  dayColumn: {
    flex: 1,
    position: 'relative',
  },
  taskBlock: {
    position: 'absolute',
    left: 1,
    right: 1,
    height: 52,
    borderRadius: 4,
    borderLeftWidth: 3,
    paddingHorizontal: 4,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  taskBlockTitle: {
    fontSize: 11,
    fontWeight: '500',
  },
});
