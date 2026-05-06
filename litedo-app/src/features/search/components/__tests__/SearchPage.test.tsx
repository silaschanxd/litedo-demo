import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import SearchPage from '../SearchPage';
import { useSearchStore } from '@/shared/stores/searchStore';

// Mock the search store
jest.mock('@/shared/stores/searchStore', () => ({
  useSearchStore: jest.fn(),
}));

const mockLoadSearchHistory = jest.fn();
const mockSearch = jest.fn();
const mockClearSearchHistory = jest.fn();

function setupStore(overrides: Record<string, unknown> = {}) {
  const defaults = {
    searchResults: [],
    searchHistory: [],
    isSearching: false,
    search: mockSearch,
    loadSearchHistory: mockLoadSearchHistory,
    clearSearchHistory: mockClearSearchHistory,
    removeFromHistory: jest.fn(),
  };
  (useSearchStore as unknown as jest.Mock).mockReturnValue({
    ...defaults,
    ...overrides,
  });
}

describe('SearchPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    setupStore();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders search input', () => {
    const { getByPlaceholderText } = render(<SearchPage />);
    expect(getByPlaceholderText('搜索待办...')).toBeTruthy();
  });

  it('loads search history on mount', () => {
    render(<SearchPage />);
    expect(mockLoadSearchHistory).toHaveBeenCalled();
  });

  it('shows search history when no query', () => {
    setupStore({ searchHistory: ['groceries', 'meeting', 'workout'] });
    const { getByText } = render(<SearchPage />);
    expect(getByText('最近搜索')).toBeTruthy();
    expect(getByText('groceries')).toBeTruthy();
    expect(getByText('meeting')).toBeTruthy();
    expect(getByText('workout')).toBeTruthy();
  });

  it('shows clear history button', () => {
    setupStore({ searchHistory: ['test'] });
    const { getByText } = render(<SearchPage />);
    expect(getByText('清除')).toBeTruthy();
  });

  it('calls clearSearchHistory when clear tapped', () => {
    setupStore({ searchHistory: ['test'] });
    const { getByText } = render(<SearchPage />);
    fireEvent.press(getByText('清除'));
    expect(mockClearSearchHistory).toHaveBeenCalled();
  });

  it('calls search when typing with debounce', async () => {
    const { getByPlaceholderText } = render(<SearchPage />);
    const input = getByPlaceholderText('搜索待办...');

    fireEvent.changeText(input, 'grocery');

    // Advance timers past debounce
    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(mockSearch).toHaveBeenCalledWith('grocery');
  });

  it('shows results when typing', () => {
    setupStore({
      searchResults: [
        {
          task: {
            id: '1',
            title: 'Buy groceries',
            note: null,
            categoryId: null,
            dueDate: null,
            priority: 'none',
            isCompleted: false,
            completedAt: null,
            repeatRule: null,
            tags: null,
            deletedAt: null,
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          },
          matchField: 'title',
          matchIndices: [{ start: 4, end: 12 }],
          matchedSubtaskTitle: null,
        },
      ],
    });

    const { getByPlaceholderText, getByText } = render(<SearchPage />);
    const input = getByPlaceholderText('搜索待办...');
    fireEvent.changeText(input, 'grocery');

    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(getByText('Buy groceries')).toBeTruthy();
  });

  it('shows empty state when no results', () => {
    setupStore({ searchResults: [] });
    const { getByPlaceholderText, getByText } = render(<SearchPage />);
    const input = getByPlaceholderText('搜索待办...');
    fireEvent.changeText(input, 'nonexistent');

    act(() => {
      jest.advanceTimersByTime(350);
    });

    expect(getByText('未找到相关任务')).toBeTruthy();
  });

  it('does not show history when query is active', () => {
    setupStore({ searchHistory: ['old search'] });
    const { getByPlaceholderText, queryByText } = render(<SearchPage />);
    const input = getByPlaceholderText('搜索待办...');
    fireEvent.changeText(input, 'new query');

    expect(queryByText('最近搜索')).toBeNull();
  });
});
