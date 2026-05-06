import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface YearMonthPickerProps {
  visible: boolean;
  currentDate: Date;
  onSelect: (year: number, month: number) => void;
  onClose: () => void;
}

const MONTHS = [
  '一月', '二月', '三月', '四月',
  '五月', '六月', '七月', '八月',
  '九月', '十月', '十一月', '十二月',
];

export default function YearMonthPicker({
  visible,
  currentDate,
  onSelect,
  onClose,
}: YearMonthPickerProps) {
  const [year, setYear] = useState(currentDate.getFullYear());

  // Sync year when modal opens
  React.useEffect(() => {
    if (visible) {
      setYear(currentDate.getFullYear());
    }
  }, [visible, currentDate.getFullYear()]);

  const currentMonth = currentDate.getMonth();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.container}>
          {/* Year navigation */}
          <View style={styles.yearRow}>
            <TouchableOpacity
              onPress={() => setYear((y) => y - 1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-left" size={22} color={Colors.text} />
            </TouchableOpacity>
            <Text style={styles.yearText}>{year}</Text>
            <TouchableOpacity
              onPress={() => setYear((y) => y + 1)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="chevron-right" size={22} color={Colors.text} />
            </TouchableOpacity>
          </View>

          {/* Month grid */}
          <View style={styles.monthGrid}>
            {MONTHS.map((label, idx) => {
              const isCurrent =
                year === currentDate.getFullYear() && idx === currentMonth;
              return (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.monthCell,
                    isCurrent && styles.monthCellActive,
                  ]}
                  onPress={() => onSelect(year, idx)}
                  activeOpacity={0.6}
                >
                  <Text
                    style={[
                      styles.monthLabel,
                      isCurrent && styles.monthLabelActive,
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: 300,
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  yearText: {
    fontSize: 20,
    fontWeight: '600',
    color: Colors.text,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  monthCell: {
    width: '33.33%',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  monthCellActive: {
    backgroundColor: Colors.primary,
  },
  monthLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.text,
  },
  monthLabelActive: {
    color: Colors.textInverse,
  },
});
