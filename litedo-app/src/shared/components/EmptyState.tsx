import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface EmptyStateProps {
  message?: string;
  icon?: keyof typeof Feather.glyphMap;
}

export default function EmptyState({
  message = '暂无待办，轻点 + 添加',
  icon = 'inbox',
}: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Feather name={icon} size={64} color={Colors.textTertiary} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 64,
  },
  text: {
    fontSize: 16,
    color: Colors.textTertiary,
    marginTop: 16,
    textAlign: 'center',
  },
});
