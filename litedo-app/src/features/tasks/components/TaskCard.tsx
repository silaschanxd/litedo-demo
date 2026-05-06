import React, { useMemo, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import { isPast, formatDate, formatDateTime } from '@/shared/utils/date';
import type { Task, Priority } from '@/shared/types';

interface TaskCardProps {
  task: Task;
  categoryColor?: string;
  subTaskTotal?: number;
  subTaskCompleted?: number;
  hasAlarm?: boolean;
  onToggleComplete?: (taskId: string) => void;
  onPress?: (taskId: string) => void;
}

function PriorityDot({ priority }: { priority: Priority }) {
  if (priority === 'none') return null;
  return (
    <View
      style={[
        styles.priorityDot,
        { backgroundColor: PriorityColors[priority] },
      ]}
    />
  );
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function TaskCard({
  task,
  categoryColor,
  subTaskTotal,
  subTaskCompleted,
  hasAlarm = false,
  onToggleComplete,
  onPress,
}: TaskCardProps) {
  // Animation values
  const checkboxScale = useSharedValue(task.isCompleted ? 1 : 1);
  const checkboxFill = useSharedValue(task.isCompleted ? 1 : 0);
  const titleOpacity = useSharedValue(task.isCompleted ? 0.6 : 1);
  const checkOpacity = useSharedValue(task.isCompleted ? 1 : 0);

  // Animate on completion state change
  useEffect(() => {
    if (task.isCompleted) {
      checkboxScale.value = withSequence(
        withTiming(1.25, { duration: 100, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 120, easing: Easing.inOut(Easing.ease) }),
      );
      checkboxFill.value = withTiming(1, {
        duration: 250,
        easing: Easing.out(Easing.ease),
      });
      checkOpacity.value = withTiming(1, {
        duration: 200,
        easing: Easing.out(Easing.ease),
      });
      titleOpacity.value = withTiming(0.6, { duration: 250 });
    } else {
      checkboxScale.value = withTiming(1, { duration: 150 });
      checkboxFill.value = withTiming(0, { duration: 200 });
      checkOpacity.value = withTiming(0, { duration: 150 });
      titleOpacity.value = withTiming(1, { duration: 200 });
    }
  }, [task.isCompleted]);

  const checkboxStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkboxScale.value }],
    borderColor:
      checkboxFill.value > 0.5
        ? Colors.success
        : task.priority !== 'none'
          ? PriorityColors[task.priority]
          : Colors.border,
    backgroundColor:
      checkboxFill.value > 0.5 ? Colors.success : 'transparent',
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: checkOpacity.value,
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
  }));

  const isOverdue = useMemo(() => {
    if (task.isCompleted || !task.dueDate) return false;
    return isPast(task.dueDate);
  }, [task.isCompleted, task.dueDate]);

  const dueDateDisplay = useMemo(() => {
    if (!task.dueDate) return null;
    const date = new Date(task.dueDate);
    const hasTime = date.getHours() !== 0 || date.getMinutes() !== 0;
    return hasTime ? formatDateTime(task.dueDate) : formatDate(task.dueDate);
  }, [task.dueDate]);

  const subTaskProgress = useMemo(() => {
    if (subTaskTotal === undefined || subTaskTotal === 0) return null;
    return `${subTaskCompleted ?? 0}/${subTaskTotal}`;
  }, [subTaskTotal, subTaskCompleted]);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress?.(task.id)}
      activeOpacity={0.7}
    >
      {/* Animated Checkbox */}
      <TouchableOpacity
        style={styles.checkboxArea}
        onPress={() => onToggleComplete?.(task.id)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Animated.View style={[styles.checkbox, checkboxStyle]}>
          <Animated.View style={checkStyle}>
            <Feather name="check" size={14} color={Colors.textInverse} />
          </Animated.View>
        </Animated.View>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        {/* Title with animated opacity + strikethrough */}
        <Animated.Text
          style={[
            styles.title,
            task.isCompleted && styles.titleCompleted,
            titleStyle,
          ]}
          numberOfLines={1}
        >
          {task.title}
        </Animated.Text>

        {/* Note Preview */}
        {task.note ? (
          <Text style={styles.note} numberOfLines={2}>
            {task.note}
          </Text>
        ) : null}

        {/* Metadata Row */}
        <View style={styles.metadata}>
          {/* Due Date */}
          {dueDateDisplay ? (
            <View style={styles.metaItem}>
              <Feather
                name="calendar"
                size={12}
                color={isOverdue ? Colors.error : Colors.textTertiary}
                style={styles.metaIcon}
              />
              <Text
                style={[
                  styles.metaText,
                  isOverdue && styles.metaTextOverdue,
                ]}
              >
                {dueDateDisplay}
              </Text>
            </View>
          ) : null}

          {/* Alarm Icon */}
          {hasAlarm ? (
            <View style={styles.metaItem}>
              <Feather
                name="bell"
                size={12}
                color={Colors.textTertiary}
                style={styles.metaIcon}
              />
            </View>
          ) : null}

          {/* Subtask Progress */}
          {subTaskProgress ? (
            <View style={styles.metaItem}>
              <Feather
                name="check-square"
                size={12}
                color={Colors.textTertiary}
                style={styles.metaIcon}
              />
              <Text style={styles.metaText}>{subTaskProgress}</Text>
            </View>
          ) : null}

          {/* Spacer */}
          <View style={styles.metaSpacer} />

          {/* Category Color Dot */}
          {categoryColor ? (
            <View
              style={[styles.categoryDot, { backgroundColor: categoryColor }]}
            />
          ) : null}

          {/* Priority Dot */}
          <PriorityDot priority={task.priority} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  checkboxArea: {
    paddingRight: 12,
    paddingTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: 22,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textTertiary,
  },
  note: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: 4,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    flexWrap: 'wrap',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  metaIcon: {
    marginRight: 4,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  metaTextOverdue: {
    color: Colors.error,
    fontWeight: '500',
  },
  metaSpacer: {
    flex: 1,
  },
  categoryDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
});
