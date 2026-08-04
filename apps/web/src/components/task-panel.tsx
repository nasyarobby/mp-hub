import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task, TaskStatus } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import { api } from '../lib/api.js';
import {
  columnsToIdMap,
  flattenColumns,
  groupByStatus,
  moveTaskInColumns,
  type TaskColumns,
} from '../lib/task-board.js';
import { TaskEditForm } from './task-edit-form.js';
import { TaskStatusColumn } from './task-status-column.js';
import { TaskCreateRow } from './task-create-row.js';

type Props = {
  projectId: string;
  members: ProjectMember[];
};

export function TaskPanel({ projectId, members }: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState<Task | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const grouped = useMemo(() => groupByStatus(tasks), [tasks]);

  useEffect(() => {
    void loadTasks(projectId, setTasks).catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed'),
    );
  }, [projectId]);

  return (
    <TaskPanelView
      title={title}
      setTitle={setTitle}
      error={error}
      editing={editing}
      setEditing={setEditing}
      grouped={grouped}
      members={members}
      projectId={projectId}
      draggingId={draggingId}
      setDraggingId={setDraggingId}
      onCreate={(e) =>
        createTask(e, projectId, title, setTitle, setError, () =>
          loadTasks(projectId, setTasks),
        )
      }
      onDrop={(status, taskId, beforeTaskId) =>
        persistDrop(
          projectId,
          tasks,
          grouped,
          status,
          taskId,
          beforeTaskId,
          setTasks,
          setError,
        )
      }
      onSaved={async () => {
        setEditing(null);
        await loadTasks(projectId, setTasks);
      }}
    />
  );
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

type ViewProps = {
  title: string;
  setTitle: (v: string) => void;
  error: string | null;
  editing: Task | null;
  setEditing: (t: Task | null) => void;
  grouped: TaskColumns;
  members: ProjectMember[];
  projectId: string;
  draggingId: string | null;
  setDraggingId: (id: string | null) => void;
  onCreate: (e: FormEvent) => Promise<void>;
  onDrop: (
    status: TaskStatus,
    taskId: string,
    beforeTaskId: string | null,
  ) => Promise<void>;
  onSaved: () => Promise<void>;
};

function TaskPanelView(props: ViewProps) {
  return (
    <section className="grid gap-4">
      <div className="flex items-center gap-2">
        <CheckCircleIcon className="h-5 w-5" />
        <h2 className="text-lg font-medium">Tasks</h2>
      </div>
      <TaskCreateRow
        title={props.title}
        setTitle={props.setTitle}
        onCreate={props.onCreate}
      />
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      {props.editing && (
        <TaskEditForm
          projectId={props.projectId}
          task={props.editing}
          members={props.members}
          onClose={() => props.setEditing(null)}
          onSaved={props.onSaved}
        />
      )}
      <TaskBoardGrid {...props} />
    </section>
  );
}

function TaskBoardGrid(props: ViewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => (
        <TaskStatusColumn
          key={status}
          status={status}
          tasks={props.grouped[status]}
          members={props.members}
          draggingId={props.draggingId}
          onEdit={props.setEditing}
          onDragStart={props.setDraggingId}
          onDragEnd={() => props.setDraggingId(null)}
          onDrop={(taskId, beforeTaskId) =>
            void props.onDrop(status, taskId, beforeTaskId)
          }
        />
      ))}
    </div>
  );
}
