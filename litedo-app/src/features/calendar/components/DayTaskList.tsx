import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import type { Task } from '@/shared/types';
import TaskCard from '@/features/tasks/components/TaskCard';

interface DayTaskListProps {
  tasks: Task[];
  date: Date;
  categoryColorMap: Map<string, string>;
  onTaskPress: (taskId: string) => void;
  onToggleComplete: (taskId: string) => void;
  onCreateTask: () => void;
}

export default function DayTaskList({
  tasks,
  date,
  categoryColorMap,
  onTaskPress,
  onToggleComplete,
  onCreateTask,
}: DayTaskListProps) {
  const dateLabel = `${date.getMonth() + 1}月${date.getDate()}日`;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.dateLabel}>
          {dateLabel} 的任务
        </Text>
        <Text style={styles.count}>{tasks.length}</Text>
      </View>

      {/* Task list */}
      {tasks.length > 0 ? (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TaskCard
              task={item}
              categoryColor={
                item.categoryId
                  ? categoryColorMap.get(item.categoryId)
                  : undefined
              }
              onPress={onTaskPress}
              onToggleComplete={onToggleComplete}
            />
          )}
          scrollEnabled={false}
          contentContainerStyle={styles.listContent}
        />
      ) : (
        <View style={styles.empty}>
          <Feather name="calendar" size={28} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>No tasks for this day</Text>
        </View>
      )}

      {/* Create button */}
      <TouchableOpacity
        style={styles.createBtn}
        onPress={onCreateTask}
        activeOpacity={0.7}
      >
        <Feather name="plus" size={16} color={Colors.primary} />
        <Text style={styles.createBtnText}>{'创建任务'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 8,
    paddingBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 4,
  },
  dateLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  count: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  listContent: {
    paddingBottom: 4,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textTertiary,
    marginTop: 6,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
  },
  createBtnText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.primary,
    marginLeft: 6,
  },
});
