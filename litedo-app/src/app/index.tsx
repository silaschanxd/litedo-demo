import React, { useState, useCallback, useRef, useMemo } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '@/shared/constants/colors';
import Header from '@/features/tasks/components/Header';
import EditModeHeader from '@/features/tasks/components/EditModeHeader';
import CategoryTabs from '@/features/categories/components/CategoryTabs';
import TaskList from '@/features/tasks/components/TaskList';
import BottomBar from '@/features/tasks/components/BottomBar';
import TaskCreateSheet from '@/features/tasks/components/TaskCreateSheet';
import TaskDetailSheet from '@/features/tasks/components/TaskDetailSheet';
import { useTaskStore } from '@/shared/stores/taskStore';
import { useCategoryStore } from '@/shared/stores/categoryStore';
import type { CreateTaskInput, Task, UpdateTaskInput } from '@/shared/types';

// Calendar imports
import CalendarOverlay, {
  type CalendarOverlayRef,
} from '@/features/calendar/components/CalendarOverlay';
import CalendarHeader, {
  type ViewMode,
} from '@/features/calendar/components/CalendarHeader';
import MonthView from '@/features/calendar/components/MonthView';
import WeekView from '@/features/calendar/components/WeekView';
import DayView from '@/features/calendar/components/DayView';
import DayTaskList from '@/features/calendar/components/DayTaskList';
import YearMonthPicker from '@/features/calendar/components/YearMonthPicker';
import { useCalendarTasks } from '@/features/calendar/hooks/useCalendarTasks';

/**
 * Main home screen composing the three-section layout:
 * Header -> CategoryTabs -> TaskList -> BottomBar
 * with TaskCreateSheet as an overlay.
 * Wrapped in CalendarOverlay for swipe-to-calendar navigation.
 */
export default function HomeScreen() {
  const router = useRouter();

  const {
    tasks,
    addTask,
    updateTask,
    toggleComplete,
    deleteTask,
  } = useTaskStore();

  const {
    categories,
    activeCategoryId,
    setActiveCategory,
  } = useCategoryStore();

  const [isEditMode, setIsEditMode] = useState(false);
  const [createSheetVisible, setCreateSheetVisible] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [detailSheetVisible, setDetailSheetVisible] = useState(false);

  // Calendar state
  const calendarRef = useRef<CalendarOverlayRef>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [yearMonthPickerVisible, setYearMonthPickerVisible] = useState(false);

  // Data is loaded by useDatabase() in the root layout.
  // No need to re-load here.

  // Build category color map for calendar dots
  const categoryColorMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      map.set(cat.id, cat.color);
    }
    return map;
  }, [categories]);

  // Tasks for the selected calendar date
  const { tasksForDate } = useCalendarTasks(tasks, selectedDate);

  // -- Derived: filter tasks by active category --
  const filteredTasks = React.useMemo(() => {
    if (activeCategoryId === null) return tasks;
    return tasks.filter((t) => t.categoryId === activeCategoryId);
  }, [tasks, activeCategoryId]);

  // -- Handlers --
  const handleSelectCategory = useCallback((categoryId: string | null) => {
    setActiveCategory(categoryId);
  }, [setActiveCategory]);

  const handleToggleEditMode = useCallback(() => {
    setIsEditMode((prev) => !prev);
  }, []);

  const handleCreateCategory = useCallback(() => {
    // Placeholder: will open a category creation dialog in M2
  }, []);

  const handleToggleComplete = useCallback((taskId: string) => {
    toggleComplete(taskId);
  }, [toggleComplete]);

  const handleDeleteTask = useCallback((taskId: string) => {
    deleteTask(taskId);
  }, [deleteTask]);

  const handleCompleteTask = useCallback((taskId: string) => {
    toggleComplete(taskId);
  }, [toggleComplete]);

  const handlePressTask = useCallback((taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      setSelectedTask(task);
      setDetailSheetVisible(true);
    }
  }, [tasks]);

  const handleUpdateTask = useCallback(
    (taskId: string, input: UpdateTaskInput) => {
      updateTask(taskId, input);
    },
    [updateTask],
  );

  const handleCloseDetailSheet = useCallback(() => {
    setDetailSheetVisible(false);
    setSelectedTask(null);
  }, []);

  const handleOpenCreateSheet = useCallback(() => {
    setCreateSheetVisible(true);
  }, []);

  const handleCloseCreateSheet = useCallback(() => {
    setCreateSheetVisible(false);
  }, []);

  const handleSubmitTask = useCallback(
    (input: CreateTaskInput) => {
      addTask(input);
    },
    [addTask],
  );

  const handleSearchPress = useCallback(() => {
    router.push('/search');
  }, [router]);

  const handleNavigateSettings = useCallback(() => {
    router.push('/settings');
  }, [router]);

  const handleNavigateAbout = useCallback(() => {
    router.push('/settings/about');
  }, [router]);

  const handleNavigateRecentlyDeleted = useCallback(() => {
    router.push('/recently-deleted');
  }, [router]);
  const handleRenameCategory = useCallback((_id: string) => {}, []);
  const handleChangeColorCategory = useCallback((_id: string) => {}, []);
  const handleDeleteCategory = useCallback((_id: string) => {}, []);

  // Calendar handlers
  const handleCalendarOpenChange = useCallback((isOpen: boolean) => {
    setCalendarOpen(isOpen);
  }, []);

  const handleDayPress = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleCalendarDateChange = useCallback((date: Date) => {
    setCurrentDate(date);
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
  }, []);

  const handleYearMonthSelect = useCallback((year: number, month: number) => {
    setCurrentDate(new Date(year, month, 1));
    setYearMonthPickerVisible(false);
  }, []);

  const handleCreateTaskFromCalendar = useCallback(() => {
    setCreateSheetVisible(true);
  }, []);

  const handleCreateTaskAtTime = useCallback((hour: number) => {
    // Set the due date to the selected date at the tapped hour
    const d = new Date(selectedDate);
    d.setHours(hour, 0, 0, 0);
    setCreateSheetVisible(true);
  }, [selectedDate]);

  // -- Main page content (used both standalone and as sidebar) --
  const mainContent = (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header — swap between normal and edit mode */}
      {isEditMode ? (
        <EditModeHeader
          selectedCount={0}
          onSelectAll={() => {}}
          onMove={() => {}}
          onDelete={() => {}}
          onClose={handleToggleEditMode}
        />
      ) : (
        <Header
          onCreateCategory={handleCreateCategory}
          onToggleEditMode={handleToggleEditMode}
          isEditMode={isEditMode}
          onNavigateSettings={handleNavigateSettings}
          onNavigateAbout={handleNavigateAbout}
          onNavigateRecentlyDeleted={handleNavigateRecentlyDeleted}
        />
      )}

      {/* Category Tabs */}
      <CategoryTabs
        categories={categories}
        activeCategoryId={activeCategoryId}
        onSelectCategory={handleSelectCategory}
        onRenameCategory={handleRenameCategory}
        onChangeColorCategory={handleChangeColorCategory}
        onDeleteCategory={handleDeleteCategory}
      />

      {/* Task List */}
      <View style={styles.contentArea}>
        <TaskList
          tasks={filteredTasks}
          categories={categories}
          onToggleComplete={handleToggleComplete}
          onPressTask={handlePressTask}
          onDeleteTask={handleDeleteTask}
          onCompleteTask={handleCompleteTask}
        />
      </View>

      {/* Bottom Bar */}
      <BottomBar
        onSearchPress={handleSearchPress}
        onFabPress={handleOpenCreateSheet}
      />

      {/* Task Create Sheet */}
      <TaskCreateSheet
        visible={createSheetVisible}
        onClose={handleCloseCreateSheet}
        onSubmit={handleSubmitTask}
        categories={categories}
      />

      {/* Task Detail Sheet */}
      {selectedTask && (
        <TaskDetailSheet
          task={selectedTask}
          visible={detailSheetVisible}
          onClose={handleCloseDetailSheet}
          onUpdate={handleUpdateTask}
          categories={categories}
        />
      )}
    </SafeAreaView>
  );

  // -- Calendar content --
  const calendarContent = (
    <SafeAreaView style={styles.calendarContainer} edges={['top']}>
      <CalendarHeader
        currentDate={currentDate}
        viewMode={viewMode}
        onDateChange={handleCalendarDateChange}
        onViewModeChange={handleViewModeChange}
        onPressTitle={() => setYearMonthPickerVisible(true)}
      />

      <View style={styles.calendarBody}>
        {viewMode === 'month' && (
          <ScrollView showsVerticalScrollIndicator={false}>
            <MonthView
              currentDate={currentDate}
              tasks={tasks}
              selectedDate={selectedDate}
              onDayPress={handleDayPress}
              weekStartDay={0}
              categoryColorMap={categoryColorMap}
            />
            <DayTaskList
              tasks={tasksForDate}
              date={selectedDate}
              categoryColorMap={categoryColorMap}
              onTaskPress={handlePressTask}
              onToggleComplete={handleToggleComplete}
              onCreateTask={handleCreateTaskFromCalendar}
            />
          </ScrollView>
        )}

        {viewMode === 'week' && (
          <View style={styles.weekContainer}>
            <WeekView
              currentDate={currentDate}
              tasks={tasks}
              selectedDate={selectedDate}
              onDayPress={handleDayPress}
              weekStartDay={0}
              categoryColorMap={categoryColorMap}
            />
            <DayTaskList
              tasks={tasksForDate}
              date={selectedDate}
              categoryColorMap={categoryColorMap}
              onTaskPress={handlePressTask}
              onToggleComplete={handleToggleComplete}
              onCreateTask={handleCreateTaskFromCalendar}
            />
          </View>
        )}

        {viewMode === 'day' && (
          <DayView
            selectedDate={selectedDate}
            tasks={tasks}
            categoryColorMap={categoryColorMap}
            onCreateTaskAtTime={handleCreateTaskAtTime}
          />
        )}
      </View>

      <YearMonthPicker
        visible={yearMonthPickerVisible}
        currentDate={currentDate}
        onSelect={handleYearMonthSelect}
        onClose={() => setYearMonthPickerVisible(false)}
      />
    </SafeAreaView>
  );

  return (
    <CalendarOverlay
      ref={calendarRef}
      mainContent={mainContent}
      calendarContent={calendarContent}
      onOpenChange={handleCalendarOpenChange}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  contentArea: {
    flex: 1,
  },
  calendarContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  calendarBody: {
    flex: 1,
  },
  weekContainer: {
    flex: 1,
  },
});
