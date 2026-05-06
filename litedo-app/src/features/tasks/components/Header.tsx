import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Colors } from '@/shared/constants/colors';

interface HeaderProps {
  title?: string;
  onCreateCategory?: () => void;
  onToggleEditMode?: () => void;
  isEditMode?: boolean;
  onNavigateSettings?: () => void;
  onNavigateAbout?: () => void;
  onNavigateRecentlyDeleted?: () => void;
}

interface MenuItem {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  onPress: () => void;
}

export default function Header({
  title = 'Litedo',
  onCreateCategory,
  onToggleEditMode,
  isEditMode = false,
  onNavigateSettings,
  onNavigateAbout,
  onNavigateRecentlyDeleted,
}: HeaderProps) {
  const [moreMenuVisible, setMoreMenuVisible] = useState(false);

  const menuItems: MenuItem[] = [
    {
      label: '设置',
      icon: 'settings',
      onPress: () => {
        setMoreMenuVisible(false);
        onNavigateSettings?.();
      },
    },
    {
      label: '关于',
      icon: 'info',
      onPress: () => {
        setMoreMenuVisible(false);
        onNavigateAbout?.();
      },
    },
    {
      label: '最近删除',
      icon: 'trash-2',
      onPress: () => {
        setMoreMenuVisible(false);
        onNavigateRecentlyDeleted?.();
      },
    },
  ];

  const handleMorePress = useCallback(() => {
    setMoreMenuVisible(true);
  }, []);

  const handleCloseMenu = useCallback(() => {
    setMoreMenuVisible(false);
  }, []);

  return (
    <>
      <View style={styles.container}>
        {/* Left: Create Category */}
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onCreateCategory}
          accessibilityLabel="创建分类"
        >
          <Feather name="folder-plus" size={22} color={Colors.text} />
        </TouchableOpacity>

        {/* Center: Title */}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>

        {/* Right: Edit + More */}
        <View style={styles.rightActions}>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={onToggleEditMode}
            accessibilityLabel={isEditMode ? '完成' : '编辑'}
          >
            <Text style={[styles.editText, isEditMode && styles.editTextActive]}>
              {isEditMode ? '完成' : '编辑'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconButton}
            onPress={handleMorePress}
            accessibilityLabel="更多"
          >
            <Feather name="more-horizontal" size={22} color={Colors.text} />
          </TouchableOpacity>
        </View>
      </View>

      {/* More Menu Bottom Sheet */}
      <Modal
        visible={moreMenuVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseMenu}
      >
        <Pressable style={styles.overlay} onPress={handleCloseMenu}>
          <View style={styles.sheet}>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                style={[
                  styles.sheetItem,
                  index < menuItems.length - 1 && styles.sheetItemBorder,
                ]}
                onPress={item.onPress}
              >
                <Feather
                  name={item.icon}
                  size={20}
                  color={Colors.text}
                  style={styles.sheetItemIcon}
                />
                <Text style={styles.sheetItemText}>{item.label}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.sheetItem, styles.cancelItem]}
              onPress={handleCloseMenu}
            >
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editText: {
    fontSize: 15,
    color: Colors.text,
  },
  editTextActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingBottom: 34, // safe area
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  sheetItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  sheetItemIcon: {
    marginRight: 12,
  },
  sheetItemText: {
    fontSize: 16,
    color: Colors.text,
  },
  cancelItem: {
    borderTopWidth: 6,
    borderTopColor: Colors.surface,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    width: '100%',
  },
});
