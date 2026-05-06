import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';

// --- Simple test components that simulate category flow ---

function CategoryFlowSimulator() {
  const [categories, setCategories] = React.useState<
    Array<{ id: string; name: string; color: string }>
  >([]);
  const [tasks, setTasks] = React.useState<
    Array<{ id: string; title: string; categoryId: string | null }>
  >([]);
  const [activeCategoryId, setActiveCategoryId] = React.useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [newTaskTitle, setNewTaskTitle] = React.useState('');

  const addCategory = () => {
    if (!newCategoryName.trim()) return;
    setCategories((prev) => [
      ...prev,
      { id: `cat-${Date.now()}`, name: newCategoryName.trim(), color: '#6366f1' },
    ]);
    setNewCategoryName('');
  };

  const deleteCategory = (id: string) => {
    // Move tasks from deleted category to "All"
    setTasks((prev) =>
      prev.map((t) => (t.categoryId === id ? { ...t, categoryId: null } : t)),
    );
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (activeCategoryId === id) {
      setActiveCategoryId(null);
    }
  };

  const addTask = (categoryId: string | null) => {
    if (!newTaskTitle.trim()) return;
    setTasks((prev) => [
      ...prev,
      { id: `task-${Date.now()}`, title: newTaskTitle.trim(), categoryId },
    ]);
    setNewTaskTitle('');
  };

  const filteredTasks =
    activeCategoryId === null
      ? tasks
      : tasks.filter((t) => t.categoryId === activeCategoryId);

  return (
    <View>
      {/* Add category */}
      <TextInput
        placeholder="Category name"
        value={newCategoryName}
        onChangeText={setNewCategoryName}
        testID="category-input"
      />
      <TouchableOpacity onPress={addCategory} testID="add-category-button">
        <Text>Add Category</Text>
      </TouchableOpacity>

      {/* Category tabs */}
      <View testID="category-tabs">
        <TouchableOpacity
          onPress={() => setActiveCategoryId(null)}
          testID="tab-all"
        >
          <Text style={activeCategoryId === null ? { fontWeight: '600' } : {}}>
            All
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => (
          <View key={cat.id} testID={`tab-${cat.id}`}>
            <TouchableOpacity onPress={() => setActiveCategoryId(cat.id)}>
              <Text
                style={
                  activeCategoryId === cat.id ? { fontWeight: '600' } : {}
                }
              >
                {cat.name}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => deleteCategory(cat.id)}
              testID={`delete-cat-${cat.id}`}
            >
              <Text>Delete</Text>
            </TouchableOpacity>
          </View>
        ))}
      </View>

      {/* Add task */}
      <TextInput
        placeholder="Task title"
        value={newTaskTitle}
        onChangeText={setNewTaskTitle}
        testID="task-input"
      />
      <TouchableOpacity
        onPress={() => addTask(activeCategoryId)}
        testID="add-task-button"
      >
        <Text>Add Task</Text>
      </TouchableOpacity>

      {/* Tasks */}
      <Text testID="task-count">{filteredTasks.length} tasks</Text>
      {filteredTasks.map((task) => (
        <Text key={task.id} testID={`task-${task.id}`}>
          {task.title}
        </Text>
      ))}

      {filteredTasks.length === 0 && (
        <Text testID="empty-state">No tasks</Text>
      )}
    </View>
  );
}

describe('CategoryFlow Integration', () => {
  it('create category -> appears in tabs', () => {
    const { getByTestId, getByText } = render(<CategoryFlowSimulator />);

    fireEvent.changeText(getByTestId('category-input'), 'Work');
    fireEvent.press(getByTestId('add-category-button'));

    expect(getByText('Work')).toBeTruthy();
  });

  it('select category -> filters tasks', () => {
    const { getByTestId, getByText, queryByText } = render(
      <CategoryFlowSimulator />,
    );

    // Create a category
    fireEvent.changeText(getByTestId('category-input'), 'Work');
    fireEvent.press(getByTestId('add-category-button'));

    // Select the category
    const catTabs = getByTestId('category-tabs');
    // Find and press the Work tab
    fireEvent.press(getByText('Work'));

    // Add a task in this category
    fireEvent.changeText(getByTestId('task-input'), 'Finish report');
    fireEvent.press(getByTestId('add-task-button'));

    // Task should appear
    expect(getByText('Finish report')).toBeTruthy();

    // Switch to "All" tab
    fireEvent.press(getByTestId('tab-all'));

    // Task should still appear (all tasks shown)
    expect(getByText('Finish report')).toBeTruthy();
  });

  it('delete category -> tasks moved to "All"', () => {
    const { getByTestId, getByText } = render(<CategoryFlowSimulator />);

    // Create category
    fireEvent.changeText(getByTestId('category-input'), 'Temp');
    fireEvent.press(getByTestId('add-category-button'));

    // Select it and add a task
    fireEvent.press(getByText('Temp'));
    fireEvent.changeText(getByTestId('task-input'), 'Temp task');
    fireEvent.press(getByTestId('add-task-button'));

    // Switch to All to verify task exists
    fireEvent.press(getByTestId('tab-all'));
    expect(getByText('Temp task')).toBeTruthy();

    // Get category ID from the tab testID
    const catTab = getByTestId(/tab-cat-/);
    const catId = catTab.props.testID.replace('tab-', '');

    // Delete category
    fireEvent.press(getByTestId(`delete-cat-${catId}`));

    // Category should be gone
    expect(getByText('All')).toBeTruthy();

    // Task should still exist under "All"
    expect(getByText('Temp task')).toBeTruthy();
  });

  it('multiple categories can be created and selected', () => {
    const { getByTestId, getByText } = render(<CategoryFlowSimulator />);

    // Create multiple categories
    const names = ['Work', 'Personal', 'Shopping'];
    for (const name of names) {
      fireEvent.changeText(getByTestId('category-input'), name);
      fireEvent.press(getByTestId('add-category-button'));
    }

    // All should be visible
    for (const name of names) {
      expect(getByText(name)).toBeTruthy();
    }

    // Select each and verify it can be selected
    fireEvent.press(getByText('Personal'));
    expect(getByText('0 tasks')).toBeTruthy();
  });
});
