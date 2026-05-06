import React, { useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Animated as RNAnimated } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';
import TaskCard from './TaskCard';
import type { Task } from '@/shared/types';

interface SwipeableTaskCardProps {
  task: Task;
  categoryColor?: string;
  subTaskTotal?: number;
  subTaskCompleted?: number;
  hasAlarm?: boolean;
  onToggleComplete?: (taskId: string) => void;
  onPress?: (taskId: string) => void;
  onDelete?: (taskId: string) => void;
  onComplete?: (taskId: string) => void;
}

const SWIPE_THRESHOLD = 80;

export default function SwipeableTaskCard({
  task,
  categoryColor,
  subTaskTotal,
  subTaskCompleted,
  hasAlarm,
  onToggleComplete,
  onPress,
  onDelete,
  onComplete,
}: SwipeableTaskCardProps) {
  const swipeableRef = useRef<Swipeable>(null);

  const close = useCallback(() => {
    swipeableRef.current?.close();
  }, []);

  const renderRightActions = (
    _progress: RNAnimated.AnimatedInterpolation<number>,
    dragX: RNAnimated.AnimatedInterpolation<number>,
  ) => {
    const translateX = dragX.interpolate({
      inputRange: [-SWIPE_THRESHOLD, 0],
      outputRange: [0, SWIPE_THRESHOLD],
      extrapolate: 'clamp',
    });
    const opacity = dragX.interpolate({
      inputRange: [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD / 2, 0],
      outputRange: [1, 0.6, 0],
      extrapolate: 'clamp',
    });

    return (
      <RNAnimated.View style={[styles.actionContainer, { opacity, transform: [{ translateX }] }]}>
        <View style={[styles.action, styles.deleteAction]}>
          <Feather name="trash-2" size={20} color={Colors.textInverse} />
          <Text style={styles.actionText}>删除</Text>
        </View>
      </RNAnimated.View>
    );
  };

  const renderLeftActions = (
    _progress: RNAnimated.AnimatedInterpolation<number>,
    dragX: RNAnimated.AnimatedInterpolation<number>,
  ) => {
    const translateX = dragX.interpolate({
      inputRange: [0, SWIPE_THRESHOLD],
      outputRange: [-SWIPE_THRESHOLD, 0],
      extrapolate: 'clamp',
    });
    const opacity = dragX.interpolate({
      inputRange: [0, SWIPE_THRESHOLD / 2, SWIPE_THRESHOLD],
      outputRange: [0, 0.6, 1],
      extrapolate: 'clamp',
    });

    return (
      <RNAnimated.View style={[styles.actionContainer, { opacity, transform: [{ translateX }] }]}>
        <View style={[styles.action, styles.completeAction]}>
          <Feather name="check-circle" size={20} color={Colors.textInverse} />
          <Text style={styles.actionText}>完成</Text>
        </View>
      </RNAnimated.View>
    );
  };

  const handleSwipeRight = useCallback(() => {
    close();
    onDelete?.(task.id);
  }, [close, onDelete, task.id]);

  const handleSwipeLeft = useCallback(() => {
    close();
    onComplete?.(task.id);
  }, [close, onComplete, task.id]);

  return (
    <Swipeable
      ref={swipeableRef}
      renderRightActions={renderRightActions}
      renderLeftActions={renderLeftActions}
      onSwipeableRightOpen={handleSwipeRight}
      onSwipeableLeftOpen={handleSwipeLeft}
      rightThreshold={SWIPE_THRESHOLD}
      leftThreshold={SWIPE_THRESHOLD}
      overshootRight={false}
      overshootLeft={false}
    >
      <TaskCard
        task={task}
        categoryColor={categoryColor}
        subTaskTotal={subTaskTotal}
        subTaskCompleted={subTaskCompleted}
        hasAlarm={hasAlarm}
        onToggleComplete={onToggleComplete}
        onPress={onPress}
      />
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  actionContainer: {
    justifyContent: 'center',
    marginVertical: 6,
  },
  action: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    borderRadius: 12,
  },
  deleteAction: {
    backgroundColor: Colors.error,
    marginLeft: 4,
  },
  completeAction: {
    backgroundColor: Colors.success,
    marginRight: 4,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textInverse,
    marginTop: 4,
  },
});
