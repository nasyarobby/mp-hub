import { FormEvent, useEffect, useMemo, useState } from 'react';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task, TaskStatus } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import { api } from '../lib/api.js';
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
  const grouped = useMemo(() => groupByStatus(tasks), [tasks]);

  async function load() {
    const data = await api<{ items: Task[] }>(
      `/api/projects/${projectId}/tasks`,
    );
    setTasks(data.items);
  }

  useEffect(() => {
    void load().catch((err) =>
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
      onCreate={(e) => createTask(e, projectId, title, setTitle, setError, load)}
      onSaved={async () => {
        setEditing(null);
        await load();
      }}
    />
  );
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

function TaskPanelView(props: {
  title: string;
  setTitle: (v: string) => void;
  error: string | null;
  editing: Task | null;
  setEditing: (t: Task | null) => void;
  grouped: Record<TaskStatus, Task[]>;
  members: ProjectMember[];
  projectId: string;
  onCreate: (e: FormEvent) => Promise<void>;
  onSaved: () => Promise<void>;
}) {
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
      {props.error && <p className="text-sm text-red-700">{props.error}</p>}
      {props.editing && (
        <TaskEditForm
          projectId={props.projectId}
          task={props.editing}
          members={props.members}
          onClose={() => props.setEditing(null)}
          onSaved={props.onSaved}
        />
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((status) => (
          <TaskStatusColumn
            key={status}
            status={status}
            tasks={props.grouped[status]}
            members={props.members}
            onEdit={props.setEditing}
          />
        ))}
      </div>
    </section>
  );
}

function groupByStatus(tasks: Task[]): Record<TaskStatus, Task[]> {
  const map: Record<TaskStatus, Task[]> = {
    todo: [],
    doing: [],
    blocked: [],
    done: [],
  };
  for (const task of tasks) map[task.status].push(task);
  return map;
}
