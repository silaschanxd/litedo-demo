import { create } from 'zustand';
import { eq } from 'drizzle-orm';
import * as Notifications from 'expo-notifications';
import { SchedulableTriggerInputTypes } from 'expo-notifications';
import { db, alarms as alarmsTable } from '@/shared/database';
import type { Alarm } from '@/shared/types';
import { generateId } from '@/shared/utils/uuid';

/** Map of alarm ID -> native notification identifier for cancellation. */
const notificationIdMap = new Map<string, string>();

interface AlarmState {
  alarms: Record<string, Alarm[]>;
  loadAlarms: (taskId: string) => Promise<void>;
  addAlarm: (taskId: string, triggerAt: string, label?: string) => Promise<Alarm>;
  deleteAlarm: (id: string) => Promise<void>;
  deleteAlarmsForTask: (taskId: string) => Promise<void>;
}

function rowToAlarm(row: typeof alarmsTable.$inferSelect): Alarm {
  return {
    id: row.id,
    taskId: row.taskId,
    triggerAt: row.triggerAt,
    label: row.label ?? null,
  };
}

export const useAlarmStore = create<AlarmState>()((set, get) => ({
  alarms: {},

  loadAlarms: async (taskId) => {
    try {
      const rows = await db
        .select()
        .from(alarmsTable)
        .where(eq(alarmsTable.taskId, taskId));

      set({
        alarms: {
          ...get().alarms,
          [taskId]: rows.map(rowToAlarm),
        },
      });
    } catch (e) {
      console.error('Failed to load alarms:', e);
    }
  },

  addAlarm: async (taskId, triggerAt, label) => {
    const id = generateId();

    try {
      await db.insert(alarmsTable).values({
        id,
        taskId,
        triggerAt,
        label: label ?? null,
      });

      // Schedule native notification
      const triggerDate = new Date(triggerAt);
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Task Reminder',
          body: label ?? 'You have a task due soon.',
        },
        trigger: {
          type: SchedulableTriggerInputTypes.DATE,
          date: triggerDate,
        },
      });

      notificationIdMap.set(id, notificationId);
    } catch (e) {
      console.error('Failed to add alarm:', e);
      throw e;
    }

    const alarm: Alarm = {
      id,
      taskId,
      triggerAt,
      label: label ?? null,
    };

    const { alarms } = get();
    set({
      alarms: {
        ...alarms,
        [taskId]: [...(alarms[taskId] ?? []), alarm],
      },
    });

    return alarm;
  },

  deleteAlarm: async (id) => {
    // Cancel native notification if it exists
    const notificationId = notificationIdMap.get(id);
    if (notificationId) {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      notificationIdMap.delete(id);
    }

    // Find the taskId before deleting
    const { alarms } = get();
    let targetTaskId: string | null = null;
    for (const [taskId, taskAlarms] of Object.entries(alarms)) {
      if (taskAlarms.some((a) => a.id === id)) {
        targetTaskId = taskId;
        break;
      }
    }

    await db.delete(alarmsTable).where(eq(alarmsTable.id, id));

    if (targetTaskId) {
      set({
        alarms: {
          ...alarms,
          [targetTaskId]: (alarms[targetTaskId] ?? []).filter((a) => a.id !== id),
        },
      });
    }
  },

  deleteAlarmsForTask: async (taskId) => {
    const taskAlarms = get().alarms[taskId] ?? [];

    // Cancel all native notifications for this task
    for (const alarm of taskAlarms) {
      const notificationId = notificationIdMap.get(alarm.id);
      if (notificationId) {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
        notificationIdMap.delete(alarm.id);
      }
    }

    await db.delete(alarmsTable).where(eq(alarmsTable.taskId, taskId));

    const { alarms } = get();
    const updated = { ...alarms };
    delete updated[taskId];
    set({ alarms: updated });
  },
}));
