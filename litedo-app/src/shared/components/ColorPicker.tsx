import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { PresetAccentColors, Colors } from '@/shared/constants/colors';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  presets?: readonly string[];
}

export default function ColorPicker({
  value,
  onChange,
  presets = PresetAccentColors,
}: ColorPickerProps) {
  return (
    <View style={styles.container}>
      {presets.map((color) => {
        const isSelected = value.toLowerCase() === color.toLowerCase();
        return (
          <TouchableOpacity
            key={color}
            style={[styles.circle, { backgroundColor: color }]}
            onPress={() => onChange(color)}
            activeOpacity={0.7}
          >
            {isSelected && (
              <Feather name="check" size={16} color={Colors.textInverse} />
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  circle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
