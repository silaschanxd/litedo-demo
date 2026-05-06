import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  Dimensions,
} from 'react-native';
import { Colors } from '@/shared/constants/colors';
import type { Category } from '@/shared/types';

interface CategoryTabsProps {
  categories: Category[];
  activeCategoryId: string | null; // null = "All"
  onSelectCategory: (categoryId: string | null) => void;
  onRenameCategory?: (categoryId: string) => void;
  onChangeColorCategory?: (categoryId: string) => void;
  onDeleteCategory?: (categoryId: string) => void;
}

interface ContextMenuState {
  visible: boolean;
  categoryId: string | null;
  categoryName: string;
  x: number;
  y: number;
}

const ALL_TAB_ID = '__all__';

export default function CategoryTabs({
  categories,
  activeCategoryId,
  onSelectCategory,
  onRenameCategory,
  onChangeColorCategory,
  onDeleteCategory,
}: CategoryTabsProps) {
  const scrollRef = useRef<ScrollView>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    visible: false,
    categoryId: null,
    categoryName: '',
    x: 0,
    y: 0,
  });

  const handleLongPress = useCallback(
    (category: Category, event: { nativeEvent: { pageX: number; pageY: number } }) => {
      const { pageX, pageY } = event.nativeEvent;
      const screenWidth = Dimensions.get('window').width;
      // Clamp x so the menu doesn't overflow
      const menuWidth = 160;
      const x = Math.min(pageX, screenWidth - menuWidth - 16);

      setContextMenu({
        visible: true,
        categoryId: category.id,
        categoryName: category.name,
        x,
        y: pageY + 8,
      });
    },
    [],
  );

  const handleCloseContextMenu = useCallback(() => {
    setContextMenu((prev) => ({ ...prev, visible: false }));
  }, []);

  const isActive = (id: string | null) => {
    if (id === null) return activeCategoryId === null;
    return activeCategoryId === id;
  };

  const getTabColor = (category: Category | null): string => {
    if (category === null) return Colors.primary;
    return category.color;
  };

  const renderTab = (category: Category | null) => {
    const id = category === null ? null : category.id;
    const label = category === null ? '全部' : category.name;
    const active = isActive(id);
    const color = getTabColor(category);

    return (
      <TouchableOpacity
        key={id ?? ALL_TAB_ID}
        style={styles.tab}
        onPress={() => onSelectCategory(id)}
        onLongPress={
          category !== null
            ? (e) => handleLongPress(category, e)
            : undefined
        }
        delayLongPress={500}
        activeOpacity={0.7}
      >
        <Text
          style={[
            styles.tabText,
            active && { color, fontWeight: '600' },
          ]}
        >
          {label}
        </Text>
        {active && (
          <View style={[styles.indicator, { backgroundColor: color }]} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <>
      <View style={styles.container}>
        <ScrollView
          ref={scrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderTab(null)}
          {categories.map((cat) => renderTab(cat))}
        </ScrollView>
      </View>

      {/* Context Menu */}
      <Modal
        visible={contextMenu.visible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseContextMenu}
      >
        <Pressable style={styles.overlay} onPress={handleCloseContextMenu}>
          <View
            style={[
              styles.contextMenu,
              { top: contextMenu.y, left: contextMenu.x },
            ]}
          >
            <Text style={styles.contextMenuTitle}>{contextMenu.categoryName}</Text>
            <TouchableOpacity
              style={styles.contextMenuItem}
              onPress={() => {
                handleCloseContextMenu();
                if (contextMenu.categoryId) onRenameCategory?.(contextMenu.categoryId);
              }}
            >
              <Text style={styles.contextMenuText}>重命名</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contextMenuItem}
              onPress={() => {
                handleCloseContextMenu();
                if (contextMenu.categoryId) onChangeColorCategory?.(contextMenu.categoryId);
              }}
            >
              <Text style={styles.contextMenuText}>更改颜色</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.contextMenuItem}
              onPress={() => {
                handleCloseContextMenu();
                if (contextMenu.categoryId) onDeleteCategory?.(contextMenu.categoryId);
              }}
            >
              <Text style={[styles.contextMenuText, { color: Colors.error }]}>删除</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  scrollContent: {
    paddingHorizontal: 12,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tabText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 1.5,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  contextMenu: {
    position: 'absolute',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 160,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  contextMenuTitle: {
    fontSize: 13,
    color: Colors.textTertiary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  contextMenuItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  contextMenuText: {
    fontSize: 15,
    color: Colors.text,
  },
});
