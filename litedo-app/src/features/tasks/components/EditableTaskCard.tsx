import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import type { Task, Priority } from '@/shared/types';

interface EditableTaskCardProps {
  task: Task;
  selected: boolean;
  onToggleSelect?: (taskId: string) => void;
  categoryColor?: string;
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

export default function EditableTaskCard({
  task,
  selected,
  onToggleSelect,
  categoryColor,
}: EditableTaskCardProps) {
  const dueDateDisplay = useMemo(() => {
    if (!task.dueDate) return null;
    const date = new Date(task.dueDate);
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}月${day}日`;
  }, [task.dueDate]);

  return (
    <TouchableOpacity
      style={[styles.container, selected && styles.containerSelected]}
      onPress={() => onToggleSelect?.(task.id)}
      activeOpacity={0.7}
    >
      {/* Selection checkbox */}
      <View style={styles.checkboxArea}>
        <View
          style={[
            styles.checkbox,
            selected && styles.checkboxSelected,
          ]}
        >
          {selected && (
            <Feather name="check" size={14} color={Colors.textInverse} />
          )}
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text
          style={[
            styles.title,
            task.isCompleted && styles.titleCompleted,
          ]}
          numberOfLines={1}
        >
          {task.title}
        </Text>

        {task.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {task.note}
          </Text>
        ) : null}

        {/* Metadata */}
        <View style={styles.metadata}>
          {dueDateDisplay ? (
            <View style={styles.metaItem}>
              <Feather
                name="calendar"
                size={12}
                color={Colors.textTertiary}
                style={styles.metaIcon}
              />
              <Text style={styles.metaText}>{dueDateDisplay}</Text>
            </View>
          ) : null}

          <View style={styles.metaSpacer} />

          {categoryColor ? (
            <View
              style={[styles.categoryDot, { backgroundColor: categoryColor }]}
            />
          ) : null}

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
  containerSelected: {
    backgroundColor: Colors.primary + '10',
    borderWidth: 1,
    borderColor: Colors.primary + '30',
  },
  checkboxArea: {
    paddingRight: 12,
    paddingTop: 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
