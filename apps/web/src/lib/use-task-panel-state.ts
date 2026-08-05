import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import type { Task, TaskStatus } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import { api } from './api.js';
import { useAuth } from './auth.js';
import {
  columnsToIdMap,
  filterTasks,
  flattenColumns,
  groupByStatus,
  moveTaskInColumns,
  type TaskColumns,
  type TaskFilterId,
} from './task-board.js';

export function useTaskPanelState(
  projectId: string,
  dataRevision = 0,
  onTasksChanged?: () => void,
) {
  const { user } = useAuth();
  const board = useTaskBoard(projectId, dataRevision, onTasksChanged);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [filters, setFilters] = useState<TaskFilterId[]>([]);

  useEffect(() => {
    setEditing(null);
  }, [dataRevision]);
  const visibleGrouped = useMemo(
    () =>
      groupByStatus(
        filterTasks(board.tasks, filters, user?.id ?? null),
      ),
    [board.tasks, filters, user?.id],
  );

  return {
    title,
    setTitle,
    error: board.error,
    editing,
    setEditing,
    visibleGrouped,
    draggingId,
    setDraggingId,
    filters,
    onAddFilter: (id: TaskFilterId) => setFilters((prev) => [...prev, id]),
    onRemoveFilter: (id: TaskFilterId) =>
      setFilters((prev) => prev.filter((f) => f !== id)),
    onCreate: (e: FormEvent) =>
      createTask(
        e,
        projectId,
        title,
        setTitle,
        board.setError,
        board.reload,
      ),
    onDrop: board.onDrop,
    onSaved: () => closeAndReload(setEditing, board.reload),
    onDeleted: () => closeAndReload(setEditing, board.reload),
  };
}

async function closeAndReload(
  setEditing: (t: Task | null) => void,
  reload: () => Promise<void>,
) {
  setEditing(null);
  await reload();
}

function useTaskBoard(
  projectId: string,
  dataRevision: number,
  onTasksChanged?: () => void,
) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const grouped = useMemo(() => groupByStatus(tasks), [tasks]);
  const onTasksChangedRef = useRef(onTasksChanged);
  onTasksChangedRef.current = onTasksChanged;

  async function reload() {
    await loadTasks(projectId, setTasks);
    onTasksChangedRef.current?.();
  }

  useEffect(() => {
    void reload().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed'),
    );
  }, [projectId, dataRevision]);

  return {
    tasks,
    error,
    setError,
    reload,
    onDrop: (
      status: TaskStatus,
      taskId: string,
      beforeTaskId: string | null,
    ) =>
      persistDrop(
        projectId,
        tasks,
        grouped,
        status,
        taskId,
        beforeTaskId,
        setTasks,
        setError,
        () => onTasksChangedRef.current?.(),
      ),
  };
}

async function loadTasks(
  projectId: string,
  setTasks: (tasks: Task[]) => void,
) {
  const data = await api<{ items: Task[] }>(
    `/api/projects/${projectId}/tasks`,
  );
  setTasks(data.items);
}

async function persistDrop(
  projectId: string,
  tasks: Task[],
  grouped: TaskColumns,
  status: TaskStatus,
  taskId: string,
  beforeTaskId: string | null,
  setTasks: (tasks: Task[]) => void,
  setError: (v: string | null) => void,
  onTasksChanged?: () => void,
) {
  const nextColumns = moveTaskInColumns(
    grouped,
    taskId,
    status,
    beforeTaskId,
  );
  if (!nextColumns || !didColumnsChange(grouped, nextColumns)) return;

  setTasks(flattenColumns(nextColumns));
  setError(null);
  try {
    const data = await api<{ items: Task[] }>(
      `/api/projects/${projectId}/tasks/reorder`,
      {
        method: 'PUT',
        body: JSON.stringify({ columns: columnsToIdMap(nextColumns) }),
      },
    );
    setTasks(data.items);
    onTasksChanged?.();
  } catch (err) {
    setTasks(tasks);
    setError(err instanceof Error ? err.message : 'Reorder failed');
  }
}

async function createTask(
  e: FormEvent,
  projectId: string,
  title: string,
  setTitle: (v: string) => void,
  setError: (v: string | null) => void,
  load: () => Promise<void>,
) {
  e.preventDefault();
  setError(null);
  try {
    await api(`/api/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    setTitle('');
    await load();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Create failed');
  }
}

function didColumnsChange(a: TaskColumns, b: TaskColumns): boolean {
  return TASK_STATUSES.some((status) => {
    const left = a[status];
    const right = b[status];
    if (left.length !== right.length) return true;
    return left.some(
      (task, i) =>
        task.id !== right[i]?.id || task.status !== right[i]?.status,
    );
  });
}
