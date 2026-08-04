import type { Task, TaskStatus } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';

export type TaskColumns = Record<TaskStatus, Task[]>;

export function groupByStatus(tasks: Task[]): TaskColumns {
  const map: TaskColumns = {
    todo: [],
    doing: [],
    blocked: [],
    done: [],
  };
  for (const task of tasks) map[task.status].push(task);
  return map;
}

export function columnsToIdMap(
  columns: TaskColumns,
): Record<TaskStatus, string[]> {
  return Object.fromEntries(
    TASK_STATUSES.map((status) => [status, columns[status].map((t) => t.id)]),
  ) as Record<TaskStatus, string[]>;
}

/** Move a task into `toStatus`, inserting before `beforeTaskId` (or at end). */
export function moveTaskInColumns(
  columns: TaskColumns,
  taskId: string,
  toStatus: TaskStatus,
  beforeTaskId: string | null,
): TaskColumns | null {
  let moving: Task | null = null;
  const next: TaskColumns = {
    todo: [],
    doing: [],
    blocked: [],
    done: [],
  };

  for (const status of TASK_STATUSES) {
    for (const task of columns[status]) {
      if (task.id === taskId) moving = task;
      else next[status].push(task);
    }
  }
  if (!moving) return null;

  const now = new Date().toISOString();
  const updated: Task = {
    ...moving,
    status: toStatus,
    updatedAt: now,
    completedAt:
      toStatus === 'done' ? (moving.completedAt ?? now) : null,
  };

  const target = next[toStatus];
  const insertAt =
    beforeTaskId === null
      ? target.length
      : target.findIndex((t) => t.id === beforeTaskId);
  const index = insertAt < 0 ? target.length : insertAt;
  target.splice(index, 0, updated);
  return next;
}

export function flattenColumns(columns: TaskColumns): Task[] {
  return TASK_STATUSES.flatMap((status) => columns[status]);
}

export type TaskFilterId = 'unassigned' | 'mine';

export const TASK_FILTERS: {
  id: TaskFilterId;
  label: string;
}[] = [
  { id: 'unassigned', label: 'Unassigned' },
  { id: 'mine', label: 'My tasks' },
];

export function filterTasks(
  tasks: Task[],
  filters: TaskFilterId[],
  userId: string | null,
): Task[] {
  if (filters.length === 0) return tasks;
  return tasks.filter((task) =>
    filters.some((filter) => matchesFilter(task, filter, userId)),
  );
}

function matchesFilter(
  task: Task,
  filter: TaskFilterId,
  userId: string | null,
): boolean {
  if (filter === 'unassigned') return task.assigneeIds.length === 0;
  if (!userId) return false;
  return task.assigneeIds.includes(userId);
}

export function countTasksForAssignee(tasks: Task[], userId: string): number {
  return tasks.filter((task) => task.assigneeIds.includes(userId)).length;
}
