import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors } from '@/shared/constants/colors';
import { useSearchStore } from '@/shared/stores/searchStore';
import SearchResultCard from './SearchResultCard';
import EmptyState from '@/shared/components/EmptyState';

const DEBOUNCE_MS = 300;

export default function SearchPage() {
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);

  const [query, setQuery] = useState('');
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    searchResults,
    searchHistory,
    isSearching,
    search,
    loadSearchHistory,
    clearSearchHistory,
  } = useSearchStore();

  // Load history on mount and focus input
  useEffect(() => {
    loadSearchHistory();
    // Slight delay to ensure the screen is mounted before focusing
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    if (!query.trim()) {
      return;
    }

    debounceTimer.current = setTimeout(() => {
      search(query.trim());
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [query]);

  const handleBack = useCallback(() => {
    Keyboard.dismiss();
    router.back();
  }, [router]);

  const handleClear = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  const handleHistoryChip = useCallback((term: string) => {
    setQuery(term);
  }, []);

  const handleClearHistory = useCallback(() => {
    clearSearchHistory();
  }, []);

  const handlePressTask = useCallback(
    (taskId: string) => {
      // Navigate back and potentially open task detail
      // For now just go back
      Keyboard.dismiss();
      router.back();
    },
    [router],
  );

  const showHistory = !query.trim() && searchHistory.length > 0;
  const showResults = query.trim().length > 0;
  const showEmpty = showResults && !isSearching && searchResults.length === 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Search Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={handleBack}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="arrow-left" size={22} color={Colors.text} />
        </TouchableOpacity>

        <View style={styles.inputContainer}>
          <Feather
            name="search"
            size={16}
            color={Colors.textTertiary}
            style={styles.searchIcon}
          />
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="搜索待办..."
            placeholderTextColor={Colors.textTertiary}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity
              onPress={handleClear}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={16} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Search History */}
      {showHistory && (
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>最近搜索</Text>
            <TouchableOpacity onPress={handleClearHistory}>
              <Text style={styles.clearText}>清除</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.chipsContainer}>
            {searchHistory.map((term) => (
              <TouchableOpacity
                key={term}
                style={styles.chip}
                onPress={() => handleHistoryChip(term)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipText}>{term}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {/* Search Results */}
      {showResults && (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.task.id}
          renderItem={({ item }) => (
            <SearchResultCard
              result={item}
              query={query}
              onPress={handlePressTask}
            />
          )}
          contentContainerStyle={styles.resultsList}
          ListEmptyComponent={
            showEmpty ? (
              <EmptyState
                message="未找到相关任务"
                icon="search"
              />
            ) : null
          }
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: 8,
    marginRight: 4,
  },
  inputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 40,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.text,
    padding: 0,
  },
  historySection: {
    paddingTop: 20,
    paddingHorizontal: 16,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  clearText: {
    fontSize: 14,
    color: Colors.primary,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
  },
  chipText: {
    fontSize: 14,
    color: Colors.text,
  },
  resultsList: {
    paddingVertical: 8,
    paddingBottom: 32,
  },
});
