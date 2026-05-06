import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, PriorityColors } from '@/shared/constants/colors';
import { formatDate } from '@/shared/utils/date';
import type { Task, Priority } from '@/shared/types';
import type { SearchResult, MatchIndex } from '@/shared/stores/searchStore';

interface SearchResultCardProps {
  result: SearchResult;
  query: string;
  onPress?: (taskId: string) => void;
}

/**
 * Renders highlighted text with matched portions in bold/colored.
 */
function HighlightedText({
  text,
  matchIndices,
  style,
  numberOfLines,
}: {
  text: string;
  matchIndices: MatchIndex[];
  style?: object;
  numberOfLines?: number;
}) {
  if (matchIndices.length === 0) {
    return (
      <Text style={style} numberOfLines={numberOfLines}>
        {text}
      </Text>
    );
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;

  for (const { start, end } of matchIndices) {
    // Text before match
    if (start > lastIndex) {
      parts.push(
        <Text key={`pre-${lastIndex}`}>{text.slice(lastIndex, start)}</Text>,
      );
    }
    // Matched text
    parts.push(
      <Text key={`match-${start}`} style={styles.highlight}>
        {text.slice(start, end)}
      </Text>,
    );
    lastIndex = end;
  }

  // Remaining text after last match
  if (lastIndex < text.length) {
    parts.push(
      <Text key={`post-${lastIndex}`}>{text.slice(lastIndex)}</Text>,
    );
  }

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {parts}
    </Text>
  );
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

export default function SearchResultCard({
  result,
  onPress,
}: SearchResultCardProps) {
  const { task, matchField, matchIndices, matchedSubtaskTitle } = result;

  const dueDateDisplay = useMemo(() => {
    if (!task.dueDate) return null;
    return formatDate(task.dueDate);
  }, [task.dueDate]);

  const matchFieldLabel = useMemo(() => {
    switch (matchField) {
      case 'title':
        return null; // No label needed for title matches
      case 'note':
        return '备注';
      case 'subtask':
        return '子任务';
    }
  }, [matchField]);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onPress?.(task.id)}
      activeOpacity={0.7}
    >
      {/* Content */}
      <View style={styles.content}>
        {/* Title */}
        {matchField === 'title' ? (
          <HighlightedText
            text={task.title}
            matchIndices={matchIndices}
            style={styles.title}
            numberOfLines={1}
          />
        ) : (
          <Text style={styles.title} numberOfLines={1}>
            {task.title}
          </Text>
        )}

        {/* Note or subtask match indicator */}
        {matchField !== 'title' && (
          <View style={styles.matchInfo}>
            <Text style={styles.matchLabel}>{matchFieldLabel}</Text>
            {matchField === 'note' && task.note && (
              <HighlightedText
                text={task.note}
                matchIndices={matchIndices}
                style={styles.matchText}
                numberOfLines={2}
              />
            )}
            {matchField === 'subtask' && matchedSubtaskTitle && (
              <HighlightedText
                text={matchedSubtaskTitle}
                matchIndices={matchIndices}
                style={styles.matchText}
                numberOfLines={1}
              />
            )}
          </View>
        )}

        {/* Metadata Row */}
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

          {task.isCompleted ? (
            <View style={styles.metaItem}>
              <Feather
                name="check-circle"
                size={12}
                color={Colors.success}
                style={styles.metaIcon}
              />
              <Text style={[styles.metaText, { color: Colors.success }]}>
                已完成
              </Text>
            </View>
          ) : null}

          <View style={styles.metaSpacer} />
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
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '500',
    color: Colors.text,
    lineHeight: 22,
  },
  highlight: {
    fontWeight: '700',
    color: Colors.primary,
  },
  matchInfo: {
    marginTop: 4,
  },
  matchLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  matchText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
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
  metaSpacer: {
    flex: 1,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
});
