import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Swipeable } from 'react-native-gesture-handler';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import { useTaskStore } from '@/shared/stores/taskStore';
import { formatDate } from '@/shared/utils/date';
import type { Task, Priority } from '@/shared/types';
import EmptyState from '@/shared/components/EmptyState';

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

function DeletedTaskCard({
  task,
  onRestore,
  onPermanentDelete,
}: {
  task: Task;
  onRestore: (id: string) => void;
  onPermanentDelete: (id: string) => void;
}) {
  const swipeableRef = React.useRef<Swipeable>(null);

  const close = useCallback(() => {
    swipeableRef.current?.close();
  }, []);

  const renderRightActions = () => (
    <View style={styles.swipeActions}>
      <TouchableOpacity
        style={[styles.swipeAction, styles.restoreAction]}
        onPress={() => {
          close();
          onRestore(task.id);
        }}
      >
        <Feather name="rotate-ccw" size={18} color={Colors.textInverse} />
        <Text style={styles.swipeActionText}>恢复</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.swipeAction, styles.deleteAction]}
        onPress={() => {
          close();
          onPermanentDelete(task.id);
        }}
      >
        <Feather name="trash-2" size={18} color={Colors.textInverse} />
        <Text style={styles.swipeActionText}>删除</Text>
      </TouchableOpacity>
    </View>
  );

  const deletedDate = task.deletedAt ? formatDate(task.deletedAt) : '';

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      rightThreshold={80}
      overshootRight={false}
    >
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {task.title}
          </Text>
          {task.note ? (
            <Text style={styles.cardNote} numberOfLines={1}>
              {task.note}
            </Text>
          ) : null}
          <View style={styles.cardMeta}>
            <Feather
              name="trash-2"
              size={12}
              color={Colors.textTertiary}
              style={styles.metaIcon}
            />
            <Text style={styles.metaText}>删除于 {deletedDate}</Text>
            <View style={styles.metaSpacer} />
            <PriorityDot priority={task.priority} />
          </View>
        </View>
      </View>
    </Swipeable>
  );
}

export default function RecentlyDeletedPage() {
  const router = useRouter();
  const { deletedTasks, getDeletedTasks, restoreTask, permanentDeleteTask, emptyTrash } =
    useTaskStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDeletedTasks().finally(() => setLoading(false));
  }, []);

  const handleBack = useCallback(() => {
    router.back();
  }, [router]);

  const handleRestore = useCallback(
    async (id: string) => {
      await restoreTask(id);
    },
    [restoreTask],
  );

  const handlePermanentDelete = useCallback(
    (id: string) => {
      Alert.alert('永久删除', '此操作不可撤销，确定要永久删除此任务吗？', [
        { text: '取消', style: 'cancel' },
        {
          text: '删除',
          style: 'destructive',
          onPress: () => permanentDeleteTask(id),
        },
      ]);
    },
    [permanentDeleteTask],
  );

  const handleEmptyTrash = useCallback(() => {
    if (deletedTasks.length === 0) {
      Alert.alert('提示', '回收站为空');
      return;
    }
    Alert.alert(
      '清空回收站',
      `确定要永久删除所有 ${deletedTasks.length} 个任务吗？此操作不可撤销。`,
      [
        { text: '取消', style: 'cancel' },
        {
          text: '清空',
          style: 'destructive',
          onPress: () => emptyTrash(),
        },
      ],
    );
  }, [deletedTasks, emptyTrash]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>最近删除</Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={handleEmptyTrash}
        >
          <Text style={styles.emptyButtonText}>全部删除</Text>
        </TouchableOpacity>
      </View>

      {/* Auto-cleanup notice */}
      <View style={styles.notice}>
        <Feather name="info" size={14} color={Colors.textTertiary} />
        <Text style={styles.noticeText}>30天后自动永久删除</Text>
      </View>

      {/* Task List */}
      {!loading && deletedTasks.length === 0 ? (
        <EmptyState message="回收站为空" icon="trash-2" />
      ) : (
        <FlatList
          data={deletedTasks}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <DeletedTaskCard
              task={item}
              onRestore={handleRestore}
              onPermanentDelete={handlePermanentDelete}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: 8,
    minWidth: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyButton: {
    padding: 8,
  },
  emptyButtonText: {
    fontSize: 15,
    color: Colors.error,
    fontWeight: '600',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
  },
  noticeText: {
    fontSize: 13,
    color: Colors.textTertiary,
  },
  listContent: {
    paddingVertical: 8,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: Colors.background,
    marginHorizontal: 16,
    marginVertical: 6,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardContent: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: 22,
  },
  cardNote: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginTop: 4,
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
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
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  swipeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 6,
    marginRight: 16,
  },
  swipeAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    height: '100%',
    borderRadius: 12,
    marginLeft: 4,
  },
  restoreAction: {
    backgroundColor: Colors.info,
  },
  deleteAction: {
    backgroundColor: Colors.error,
  },
  swipeActionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textInverse,
    marginTop: 4,
  },
});
