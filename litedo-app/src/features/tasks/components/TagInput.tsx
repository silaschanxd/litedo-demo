import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors, CategoryColorPalette } from '@/shared/constants/colors';

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

function getTagColor(index: number): string {
  return CategoryColorPalette[index % CategoryColorPalette.length];
}

export default function TagInput({ value, onChange }: TagInputProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newTag, setNewTag] = useState('');
  const inputRef = useRef<TextInput>(null);

  const handleAdd = useCallback(() => {
    const trimmed = newTag.trim();
    if (!trimmed || value.includes(trimmed)) {
      setNewTag('');
      setIsAdding(false);
      return;
    }
    onChange([...value, trimmed]);
    setNewTag('');
    setIsAdding(false);
  }, [newTag, value, onChange]);

  const handleRemove = useCallback(
    (tag: string) => {
      onChange(value.filter((t) => t !== tag));
    },
    [value, onChange],
  );

  const handleStartAdd = useCallback(() => {
    setIsAdding(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  }, []);

  const handleCancel = useCallback(() => {
    setNewTag('');
    setIsAdding(false);
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tagRow}
      >
        {/* Existing tags */}
        {value.map((tag, index) => {
          const color = getTagColor(index);
          return (
            <TouchableOpacity
              key={tag}
              style={[styles.tag, { backgroundColor: color + '20', borderColor: color + '40' }]}
              onPress={() => handleRemove(tag)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tagText, { color }]}>{tag}</Text>
              <Feather name="x" size={12} color={color} style={styles.tagRemoveIcon} />
            </TouchableOpacity>
          );
        })}

        {/* Add tag input / button */}
        {isAdding ? (
          <View style={styles.addingRow}>
            <TextInput
              ref={inputRef}
              style={styles.tagInput}
              value={newTag}
              onChangeText={setNewTag}
              placeholder="标签名"
              placeholderTextColor={Colors.textTertiary}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
              maxLength={20}
            />
            <TouchableOpacity onPress={handleAdd} style={styles.confirmButton}>
              <Feather name="check" size={14} color={Colors.textInverse} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleCancel} style={styles.cancelButton}>
              <Feather name="x" size={14} color={Colors.textTertiary} />
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.addButton}
            onPress={handleStartAdd}
            activeOpacity={0.7}
          >
            <Feather name="plus" size={14} color={Colors.primary} />
            <Text style={styles.addText}>添加标签</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 40,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  tagText: {
    fontSize: 13,
    fontWeight: '500',
  },
  tagRemoveIcon: {
    marginLeft: 6,
  },
  addingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tagInput: {
    fontSize: 13,
    color: Colors.text,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 80,
  },
  confirmButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    gap: 4,
  },
  addText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '500',
  },
});
