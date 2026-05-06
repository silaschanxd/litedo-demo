import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface EditModeHeaderProps {
  selectedCount: number;
  onSelectAll?: () => void;
  onMove?: () => void;
  onDelete?: () => void;
  onClose?: () => void;
}

export default function EditModeHeader({
  selectedCount,
  onSelectAll,
  onMove,
  onDelete,
  onClose,
}: EditModeHeaderProps) {
  return (
    <View style={styles.container}>
      {/* Close button */}
      <TouchableOpacity
        style={styles.iconButton}
        onPress={onClose}
        accessibilityLabel="退出编辑"
      >
        <Feather name="x" size={22} color={Colors.text} />
      </TouchableOpacity>

      {/* Selection count */}
      <Text style={styles.title}>已选 {selectedCount} 项</Text>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onSelectAll}
          accessibilityLabel="全选"
        >
          <Feather name="check-square" size={20} color={Colors.text} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={onMove}
          accessibilityLabel="移动"
          disabled={selectedCount === 0}
        >
          <Feather
            name="folder"
            size={20}
            color={selectedCount === 0 ? Colors.textTertiary : Colors.text}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={onDelete}
          accessibilityLabel="删除"
          disabled={selectedCount === 0}
        >
          <Feather
            name="trash-2"
            size={20}
            color={selectedCount === 0 ? Colors.textTertiary : Colors.error}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  iconButton: {
    padding: 8,
    minWidth: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginLeft: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
