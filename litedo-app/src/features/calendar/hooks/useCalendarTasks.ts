import { useMemo } from 'react';
import type { Task } from '@/shared/types';
import { getTasksForDate, groupTasksByTime } from '@/features/calendar/utils/calendarUtils';

interface CalendarTasksResult {
  tasksForDate: Task[];
  allDay: Task[];
  timed: Task[];
}

/**
 * Hook that filters and groups tasks for a selected calendar date.
 *
 * @param tasks        All tasks from the store
 * @param selectedDate The currently selected calendar date
 */
export function useCalendarTasks(
  tasks: Task[],
  selectedDate: Date,
): CalendarTasksResult {
  const tasksForDate = useMemo(
    () => getTasksForDate(tasks, selectedDate),
    [tasks, selectedDate],
  );

  const { allDay, timed } = useMemo(
    () => groupTasksByTime(tasksForDate),
    [tasksForDate],
  );

  return { tasksForDate, allDay, timed };
}
