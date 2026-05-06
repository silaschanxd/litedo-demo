import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import type { SubTask } from '@/shared/types';

interface SubtaskListProps {
  subtasks: SubTask[];
  onChange: (subtasks: SubTask[]) => void;
  editable?: boolean;
}

export default function SubtaskList({ subtasks, onChange, editable = true }: SubtaskListProps) {
  const [newTitle, setNewTitle] = useState('');

  const completedCount = subtasks.filter((s) => s.isCompleted).length;
  const totalCount = subtasks.length;
  const progress = totalCount > 0 ? completedCount / totalCount : 0;

  const handleToggle = useCallback(
    (id: string) => {
      onChange(
        subtasks.map((s) =>
          s.id === id ? { ...s, isCompleted: !s.isCompleted } : s,
        ),
      );
    },
    [subtasks, onChange],
  );

  const handleTitleChange = useCallback(
    (id: string, title: string) => {
      onChange(subtasks.map((s) => (s.id === id ? { ...s, title } : s)));
    },
    [subtasks, onChange],
  );

  const handleAdd = useCallback(() => {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    const newSubtask: SubTask = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      taskId: '',
      title: trimmed,
      isCompleted: false,
      sortOrder: subtasks.length,
    };
    onChange([...subtasks, newSubtask]);
    setNewTitle('');
  }, [newTitle, subtasks, onChange]);

  const handleDelete = useCallback(
    (id: string) => {
      onChange(subtasks.filter((s) => s.id !== id));
    },
    [subtasks, onChange],
  );

  const handleMoveUp = useCallback(
    (index: number) => {
      if (index <= 0) return;
      const updated = [...subtasks];
      [updated[index - 1], updated[index]] = [updated[index], updated[index - 1]];
      onChange(updated.map((s, i) => ({ ...s, sortOrder: i })));
    },
    [subtasks, onChange],
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      if (index >= subtasks.length - 1) return;
      const updated = [...subtasks];
      [updated[index], updated[index + 1]] = [updated[index + 1], updated[index]];
      onChange(updated.map((s, i) => ({ ...s, sortOrder: i })));
    },
    [subtasks, onChange],
  );

  return (
    <View style={styles.container}>
      {/* Progress */}
      {totalCount > 0 && (
        <View style={styles.progressRow}>
          <Text style={styles.progressText}>
            {completedCount}/{totalCount} 已完成
          </Text>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${progress * 100}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* Subtask items */}
      {subtasks.map((sub, index) => (
        <View key={sub.id} style={styles.item}>
          {/* Checkbox */}
          <TouchableOpacity
            style={styles.checkboxArea}
            onPress={() => handleToggle(sub.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <View
              style={[
                styles.checkbox,
                sub.isCompleted && styles.checkboxChecked,
              ]}
            >
              {sub.isCompleted && (
                <Feather name="check" size={12} color={Colors.textInverse} />
              )}
            </View>
          </TouchableOpacity>

          {/* Title */}
          {editable ? (
            <TextInput
              style={[
                styles.titleInput,
                sub.isCompleted && styles.titleCompleted,
              ]}
              value={sub.title}
              onChangeText={(text) => handleTitleChange(sub.id, text)}
              placeholder="子任务标题"
              placeholderTextColor={Colors.textTertiary}
            />
          ) : (
            <Text
              style={[
                styles.titleText,
                sub.isCompleted && styles.titleCompleted,
              ]}
              numberOfLines={1}
            >
              {sub.title}
            </Text>
          )}

          {/* Reorder buttons */}
          {editable && (
            <View style={styles.actions}>
              <TouchableOpacity
                onPress={() => handleMoveUp(index)}
                disabled={index === 0}
                style={styles.actionButton}
              >
                <Feather
                  name="chevron-up"
                  size={16}
                  color={index === 0 ? Colors.border : Colors.textTertiary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleMoveDown(index)}
                disabled={index === subtasks.length - 1}
                style={styles.actionButton}
              >
                <Feather
                  name="chevron-down"
                  size={16}
                  color={index === subtasks.length - 1 ? Colors.border : Colors.textTertiary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(sub.id)}
                style={styles.actionButton}
              >
                <Feather name="x" size={16} color={Colors.textTertiary} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      {/* Add subtask */}
      {editable && (
        <View style={styles.addRow}>
          <TextInput
            style={styles.addInput}
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="+ 添加子任务"
            placeholderTextColor={Colors.textTertiary}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 4,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  progressText: {
    fontSize: 12,
    color: Colors.textSecondary,
    minWidth: 60,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: Colors.surfaceVariant,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.success,
    borderRadius: 3,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  checkboxArea: {
    paddingRight: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.success,
    borderColor: Colors.success,
  },
  titleInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  titleText: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: Colors.textTertiary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
  },
  actionButton: {
    padding: 4,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  addInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text,
    paddingVertical: 6,
    paddingHorizontal: 0,
  },
});
