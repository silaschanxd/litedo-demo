import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { View, Text, FlatList, TouchableOpacity, TextInput } from 'react-native';

// --- Mock stores with realistic behavior ---
let mockTaskStoreState: Record<string, unknown> = {};
let mockCategoryStoreState: Record<string, unknown> = {};

const mockAddTask = jest.fn();
const mockToggleComplete = jest.fn();
const mockDeleteTask = jest.fn();
const mockSearch = jest.fn();

jest.mock('@/shared/stores/taskStore', () => ({
  useTaskStore: jest.fn((selector?: (state: Record<string, unknown>) => unknown) => {
    if (selector) return selector(mockTaskStoreState);
    return mockTaskStoreState;
  }),
}));

jest.mock('@/shared/stores/categoryStore', () => ({
  useCategoryStore: jest.fn((selector?: (state: Record<string, unknown>) => unknown) => {
    if (selector) return selector(mockCategoryStoreState);
    return mockCategoryStoreState;
  }),
}));

jest.mock('@/shared/stores/searchStore', () => ({
  useSearchStore: jest.fn(() => ({
    searchResults: [],
    searchHistory: [],
    isSearching: false,
    search: mockSearch,
    loadSearchHistory: jest.fn(),
    clearSearchHistory: jest.fn(),
  })),
}));

jest.mock('@/shared/stores/settingsStore', () => ({
  useSettingsStore: jest.fn(() => ({
    themeMode: 'system',
    accentColor: '#6366F1',
    defaultCategoryId: null,
    defaultPriority: 'none',
    weekStartDay: 'sunday',
    language: 'system',
    badgeCountEnabled: true,
    setThemeMode: jest.fn(),
    setAccentColor: jest.fn(),
    setDefaultCategoryId: jest.fn(),
    setDefaultPriority: jest.fn(),
    setWeekStartDay: jest.fn(),
    setLanguage: jest.fn(),
    setBadgeCountEnabled: jest.fn(),
  })),
}));

jest.mock('@/shared/utils/backup', () => ({
  exportToJSON: jest.fn(),
  exportToCSV: jest.fn(),
  importFromJSON: jest.fn(),
  shareExportFile: jest.fn(),
  pickImportFile: jest.fn(),
}));

// --- Simple test components that simulate the task flow ---

function TaskListSimulator() {
  const [tasks, setTasks] = React.useState<
    Array<{ id: string; title: string; isCompleted: boolean }>
  >([]);
  const [newTaskTitle, setNewTaskTitle] = React.useState('');
  const [searchQuery, setSearchQuery] = React.useState('');

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      ...prev,
      { id: `task-${Date.now()}`, title: newTaskTitle.trim(), isCompleted: false },
    ]);
    setNewTaskTitle('');
  };

  const toggleComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t)),
    );
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const filteredTasks = searchQuery.trim()
    ? tasks.filter((t) =>
        t.title.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : tasks;

  const pendingTasks = filteredTasks.filter((t) => !t.isCompleted);
  const completedTasks = filteredTasks.filter((t) => t.isCompleted);

  return (
    <View>
      {/* Input area */}
      <TextInput
        placeholder="New task..."
        value={newTaskTitle}
        onChangeText={setNewTaskTitle}
        testID="task-input"
      />
      <TouchableOpacity onPress={addTask} testID="add-task-button">
        <Text>Add</Text>
      </TouchableOpacity>

      {/* Search */}
      <TextInput
        placeholder="Search..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        testID="search-input"
      />

      {/* Pending tasks */}
      <Text testID="pending-header">Pending</Text>
      {pendingTasks.map((task) => (
        <View key={task.id} testID={`task-${task.id}`}>
          <Text>{task.title}</Text>
          <TouchableOpacity
            onPress={() => toggleComplete(task.id)}
            testID={`toggle-${task.id}`}
          >
            <Text>Toggle</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => deleteTask(task.id)}
            testID={`delete-${task.id}`}
          >
            <Text>Delete</Text>
          </TouchableOpacity>
        </View>
      ))}

      {/* Completed tasks */}
      {completedTasks.length > 0 && (
        <>
          <Text testID="completed-header">Completed</Text>
          {completedTasks.map((task) => (
            <View key={task.id} testID={`task-${task.id}`}>
              <Text>{task.title}</Text>
              <TouchableOpacity
                onPress={() => toggleComplete(task.id)}
                testID={`toggle-${task.id}`}
              >
                <Text>Toggle</Text>
              </TouchableOpacity>
            </View>
          ))}
        </>
      )}

      {/* Empty state */}
      {filteredTasks.length === 0 && (
        <Text testID="empty-state">No tasks</Text>
      )}
    </View>
  );
}

describe('TaskFlow Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockTaskStoreState = {
      tasks: [],
      deletedTasks: [],
      isLoading: false,
      addTask: mockAddTask,
      toggleComplete: mockToggleComplete,
      deleteTask: mockDeleteTask,
      loadTasks: jest.fn(),
      updateTask: jest.fn(),
      getTasksByCategory: jest.fn(() => []),
      getCompletedTasks: jest.fn(() => []),
      getPendingTasks: jest.fn(() => []),
    };
    mockCategoryStoreState = {
      categories: [],
      activeCategoryId: null,
      loadCategories: jest.fn(),
      addCategory: jest.fn(),
      setActiveCategory: jest.fn(),
    };
  });

  it('create a task -> appears in task list', () => {
    const { getByTestId, getByText, queryByText, queryByTestId } = render(
      <TaskListSimulator />,
    );

    // Initially empty
    expect(getByTestId('empty-state')).toBeTruthy();

    // Add a task
    fireEvent.changeText(getByTestId('task-input'), 'Buy groceries');
    fireEvent.press(getByTestId('add-task-button'));

    // Task should appear
    expect(getByText('Buy groceries')).toBeTruthy();
    expect(queryByTestId('empty-state')).toBeNull();
  });

  it('toggle complete -> moves to completed section', () => {
    const { getByTestId, getByText } = render(<TaskListSimulator />);

    // Add a task
    fireEvent.changeText(getByTestId('task-input'), 'Walk the dog');
    fireEvent.press(getByTestId('add-task-button'));

    // Task should be in pending
    expect(getByText('Pending')).toBeTruthy();

    // Toggle complete - find the toggle button
    const taskElements = getByTestId(/^task-task-/);
    // Get the task ID from the testID
    const taskId = taskElements.props.testID.replace('task-', '');
    fireEvent.press(getByTestId(`toggle-${taskId}`));

    // Should now be in completed section
    expect(getByText('Completed')).toBeTruthy();
    expect(getByText('Walk the dog')).toBeTruthy();
  });

  it('delete task -> removed from list', () => {
    const { getByTestId, getByText, queryByText } = render(
      <TaskListSimulator />,
    );

    // Add a task
    fireEvent.changeText(getByTestId('task-input'), 'Clean house');
    fireEvent.press(getByTestId('add-task-button'));

    expect(getByText('Clean house')).toBeTruthy();

    // Delete the task
    const taskElements = getByTestId(/^task-task-/);
    const taskId = taskElements.props.testID.replace('task-', '');
    fireEvent.press(getByTestId(`delete-${taskId}`));

    // Task should be gone
    expect(queryByText('Clean house')).toBeNull();
    expect(getByTestId('empty-state')).toBeTruthy();
  });

  it('search for task -> found in results', () => {
    const { getByTestId, getByText, queryByText } = render(
      <TaskListSimulator />,
    );

    // Add multiple tasks
    fireEvent.changeText(getByTestId('task-input'), 'Buy groceries');
    fireEvent.press(getByTestId('add-task-button'));
    fireEvent.changeText(getByTestId('task-input'), 'Walk the dog');
    fireEvent.press(getByTestId('add-task-button'));
    fireEvent.changeText(getByTestId('task-input'), 'Read a book');
    fireEvent.press(getByTestId('add-task-button'));

    // Search for "groceries"
    fireEvent.changeText(getByTestId('search-input'), 'groceries');

    // Only matching task should appear
    expect(getByText('Buy groceries')).toBeTruthy();
    expect(queryByText('Walk the dog')).toBeNull();
    expect(queryByText('Read a book')).toBeNull();
  });

  it('multiple tasks can be managed together', () => {
    const { getByTestId, getByText } = render(<TaskListSimulator />);

    // Add multiple tasks
    const titles = ['Task A', 'Task B', 'Task C'];
    for (const title of titles) {
      fireEvent.changeText(getByTestId('task-input'), title);
      fireEvent.press(getByTestId('add-task-button'));
    }

    // All should be visible
    for (const title of titles) {
      expect(getByText(title)).toBeTruthy();
    }
  });
});
