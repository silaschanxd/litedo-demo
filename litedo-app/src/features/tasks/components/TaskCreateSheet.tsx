import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import type { Priority, Category, CreateTaskInput } from '@/shared/types';

import PrioritySelector from '@/shared/components/PrioritySelector';
import DatePicker from '@/shared/components/DatePicker';
import RepeatSelector from './RepeatSelector';
import AlarmPicker from './AlarmPicker';

interface TaskCreateSheetProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => void;
  categories: Category[];
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const INITIAL_HEIGHT = SCREEN_HEIGHT * 0.45;
const EXPANDED_HEIGHT = SCREEN_HEIGHT * 0.92;

function formatDateShort(dateStr: string | null): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}

export default function TaskCreateSheet({
  visible,
  onClose,
  onSubmit,
  categories,
}: TaskCreateSheetProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<Priority>('none');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [dueDate, setDueDate] = useState<string | null>(null);
  const [repeatRule, setRepeatRule] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [alarms, setAlarms] = useState<
    { id: string; offsetMinutes: number; customDate?: string }[]
  >([]);

  const sheetHeight = useSharedValue(INITIAL_HEIGHT);
  const backdropOpacity = useSharedValue(0);

  // Reset form on open
  useEffect(() => {
    if (visible) {
      setTitle('');
      setNote('');
      setPriority('none');
      setSelectedCategoryId(undefined);
      setDueDate(null);
      setRepeatRule(null);
      setAlarms([]);
      setIsExpanded(false);
      sheetHeight.value = INITIAL_HEIGHT;
      backdropOpacity.value = withTiming(1, { duration: 200 });
    } else {
      backdropOpacity.value = withTiming(0, { duration: 200 });
    }
  }, [visible]);

  const toggleExpand = useCallback(() => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    sheetHeight.value = withTiming(
      newExpanded ? EXPANDED_HEIGHT : INITIAL_HEIGHT,
      { duration: 300 },
    );
  }, [isExpanded]);

  const handleClose = useCallback(() => {
    backdropOpacity.value = withTiming(0, { duration: 200 });
    sheetHeight.value = withTiming(SCREEN_HEIGHT, { duration: 300 }, () => {
      runOnJS(onClose)();
    });
  }, [onClose]);

  const handleSubmit = useCallback(() => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    onSubmit({
      title: trimmedTitle,
      note: note.trim() || undefined,
      priority,
      categoryId: selectedCategoryId,
      dueDate: dueDate ?? undefined,
      repeatRule: repeatRule ?? undefined,
    });
    handleClose();
  }, [title, note, priority, selectedCategoryId, dueDate, repeatRule, onSubmit, handleClose]);

  const handleDateChange = useCallback((date: Date) => {
    setDueDate(date.toISOString());
    setDatePickerVisible(false);
  }, []);

  const handleClearDate = useCallback(() => {
    setDueDate(null);
  }, []);

  const canSubmit = title.trim().length > 0;

  const sheetAnimatedStyle = useAnimatedStyle(() => ({
    height: sheetHeight.value,
  }));

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const panGesture = Gesture.Pan()
    .onEnd((event) => {
      if (event.translationY > 100) {
        runOnJS(handleClose)();
      }
    });

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={styles.wrapper}>
        {/* Backdrop */}
        <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
          <Pressable style={styles.backdropPressable} onPress={handleClose} />
        </Animated.View>

        {/* Sheet */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
        >
          <Animated.View style={[styles.sheet, sheetAnimatedStyle]}>
            <GestureDetector gesture={panGesture}>
              <View>
                {/* Handle + Header */}
                <View style={styles.sheetHeader}>
                  <View style={styles.handle} />
                  <View style={styles.headerRow}>
                    <Text style={styles.sheetTitle}>新建待办</Text>
                    <TouchableOpacity onPress={toggleExpand} style={styles.expandButton}>
                      <Feather
                        name={isExpanded ? 'minimize-2' : 'maximize-2'}
                        size={18}
                        color={Colors.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </GestureDetector>

            <ScrollView
              style={styles.formScroll}
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Title */}
              <Text style={styles.fieldLabel}>标题 *</Text>
              <TextInput
                style={styles.titleInput}
                value={title}
                onChangeText={setTitle}
                placeholder="输入待办标题..."
                placeholderTextColor={Colors.textTertiary}
                autoFocus
                returnKeyType="next"
              />

              {/* Note */}
              <Text style={styles.fieldLabel}>备注</Text>
              <TextInput
                style={styles.noteInput}
                value={note}
                onChangeText={setNote}
                placeholder="添加备注..."
                placeholderTextColor={Colors.textTertiary}
                multiline
                textAlignVertical="top"
              />

              {/* Due Date */}
              <Text style={styles.fieldLabel}>截止日期</Text>
              <View style={styles.dateRow}>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setDatePickerVisible(true)}
                  activeOpacity={0.7}
                >
                  <Feather name="calendar" size={16} color={Colors.textSecondary} />
                  <Text style={styles.dateText}>
                    {dueDate ? formatDateShort(dueDate) : '设置日期'}
                  </Text>
                </TouchableOpacity>
                {dueDate && (
                  <TouchableOpacity
                    onPress={handleClearDate}
                    style={styles.clearButton}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Feather name="x" size={16} color={Colors.textTertiary} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Priority */}
              <Text style={styles.fieldLabel}>优先级</Text>
              <PrioritySelector value={priority} onChange={setPriority} />

              {/* Category */}
              <Text style={styles.fieldLabel}>分类</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoryRow}
              >
                <TouchableOpacity
                  style={[
                    styles.categoryChip,
                    selectedCategoryId === undefined && styles.categoryChipActive,
                  ]}
                  onPress={() => setSelectedCategoryId(undefined)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategoryId === undefined && styles.categoryChipTextActive,
                    ]}
                  >
                    无
                  </Text>
                </TouchableOpacity>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.categoryChip,
                      selectedCategoryId === cat.id && styles.categoryChipActive,
                      selectedCategoryId === cat.id && {
                        borderColor: cat.color,
                        backgroundColor: cat.color + '18',
                      },
                    ]}
                    onPress={() => setSelectedCategoryId(cat.id)}
                  >
                    <View style={[styles.categoryDotSmall, { backgroundColor: cat.color }]} />
                    <Text
                      style={[
                        styles.categoryChipText,
                        selectedCategoryId === cat.id && styles.categoryChipTextActive,
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Repeat */}
              <Text style={styles.fieldLabel}>重复</Text>
              <RepeatSelector value={repeatRule} onChange={setRepeatRule} />

              {/* Alarms */}
              <Text style={styles.fieldLabel}>提醒</Text>
              <AlarmPicker
                taskId="new"
                dueDate={dueDate}
                alarms={alarms}
                onChange={setAlarms}
              />
            </ScrollView>

            {/* Submit Button */}
            <View style={styles.submitRow}>
              <TouchableOpacity
                style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
                onPress={handleSubmit}
                disabled={!canSubmit}
                activeOpacity={0.7}
              >
                <Text style={[styles.submitText, !canSubmit && styles.submitTextDisabled]}>
                  创建
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>

        {/* Date picker modal */}
        <DatePicker
          visible={datePickerVisible}
          value={dueDate ? new Date(dueDate) : null}
          onChange={handleDateChange}
          onClose={() => setDatePickerVisible(false)}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  backdropPressable: {
    flex: 1,
  },
  keyboardView: {
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  sheetHeader: {
    paddingTop: 8,
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  expandButton: {
    padding: 8,
  },
  formScroll: {
    flex: 1,
  },
  formContent: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },
  titleInput: {
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteInput: {
    fontSize: 15,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 80,
    maxHeight: 160,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    color: Colors.text,
  },
  clearButton: {
    padding: 8,
  },
  categoryRow: {
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  categoryChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '18',
  },
  categoryDotSmall: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  categoryChipText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  categoryChipTextActive: {
    color: Colors.text,
    fontWeight: '600',
  },
  submitRow: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingBottom: 34,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: Colors.surfaceVariant,
  },
  submitText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textInverse,
  },
  submitTextDisabled: {
    color: Colors.textTertiary,
  },
});
