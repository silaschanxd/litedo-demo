import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import SwipeableTaskCard from './SwipeableTaskCard';
import EmptyState from '@/shared/components/EmptyState';
import type { Task, Category } from '@/shared/types';

interface TaskListProps {
  tasks: Task[];
  categories: Category[];
  subTaskMap?: Record<string, { total: number; completed: number }>;
  alarmTaskIds?: Set<string>;
  onToggleComplete?: (taskId: string) => void;
  onPressTask?: (taskId: string) => void;
  onDeleteTask?: (taskId: string) => void;
  onCompleteTask?: (taskId: string) => void;
}

export default function TaskList({
  tasks,
  categories,
  subTaskMap,
  alarmTaskIds,
  onToggleComplete,
  onPressTask,
  onDeleteTask,
  onCompleteTask,
}: TaskListProps) {
  const [completedExpanded, setCompletedExpanded] = useState(false);

  const categoryMap = useMemo(() => {
    const map: Record<string, Category> = {};
    for (const cat of categories) {
      map[cat.id] = cat;
    }
    return map;
  }, [categories]);

  // Split into active and completed
  const { activeTasks, completedTasks } = useMemo(() => {
    const active: Task[] = [];
    const completed: Task[] = [];
    for (const task of tasks) {
      if (task.isCompleted) {
        completed.push(task);
      } else {
        active.push(task);
      }
    }

    // Sort active: dueDate ascending, null dueDate at end
    active.sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      }
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    // Sort completed by completedAt descending
    completed.sort((a, b) => {
      if (a.completedAt && b.completedAt) {
        return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime();
      }
      return 0;
    });

    return { activeTasks: active, completedTasks: completed };
  }, [tasks]);

  const toggleCompletedExpanded = useCallback(() => {
    setCompletedExpanded((prev) => !prev);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Task }) => {
      const catColor = item.categoryId
        ? categoryMap[item.categoryId]?.color
        : undefined;
      const subTask = subTaskMap?.[item.id];
      const hasAlarm = alarmTaskIds?.has(item.id) ?? false;

      return (
        <SwipeableTaskCard
          task={item}
          categoryColor={catColor}
          subTaskTotal={subTask?.total}
          subTaskCompleted={subTask?.completed}
          hasAlarm={hasAlarm}
          onToggleComplete={onToggleComplete}
          onPress={onPressTask}
          onDelete={onDeleteTask}
          onComplete={onCompleteTask}
        />
      );
    },
    [categoryMap, subTaskMap, alarmTaskIds, onToggleComplete, onPressTask, onDeleteTask, onCompleteTask],
  );

  const keyExtractor = useCallback((item: Task) => item.id, []);

  // Build sections data
  const sectionsData = useMemo(() => {
    const data: (Task | { type: 'completed-header' })[] = [...activeTasks];
    if (completedTasks.length > 0) {
      data.push({ type: 'completed-header' });
      if (completedExpanded) {
        data.push(...completedTasks);
      }
    }
    return data;
  }, [activeTasks, completedTasks, completedExpanded]);

  const renderListItem = useCallback(
    (item: Task | { type: 'completed-header' }) => {
      if ('type' in item && item.type === 'completed-header') {
        return (
          <TouchableOpacity
            style={styles.completedHeader}
            onPress={toggleCompletedExpanded}
            activeOpacity={0.7}
          >
            <Feather
              name={completedExpanded ? 'chevron-down' : 'chevron-right'}
              size={16}
              color={Colors.textSecondary}
            />
            <Text style={styles.completedHeaderText}>
              已完成（{completedTasks.length}）
            </Text>
          </TouchableOpacity>
        );
      }
      return renderItem({ item: item as Task });
    },
    [completedExpanded, completedTasks.length, toggleCompletedExpanded, renderItem],
  );

  const keyExtractorMixed = useCallback(
    (item: Task | { type: 'completed-header' }) => {
      if ('type' in item) return 'completed-header';
      return item.id;
    },
    [],
  );

  if (tasks.length === 0) {
    return <EmptyState />;
  }

  return (
    <FlatList
      data={sectionsData}
      renderItem={({ item }) => renderListItem(item)}
      keyExtractor={keyExtractorMixed}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 8,
    paddingBottom: 100, // space for BottomBar
  },
  completedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 12,
    marginTop: 8,
  },
  completedHeaderText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginLeft: 4,
  },
});
