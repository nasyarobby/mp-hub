import { FormEvent, useState } from 'react';
import type { ProjectMember, Task, TaskPriority, TaskStatus } from '@mp/shared';
import { api } from '../lib/api.js';
import { TaskEditFormView } from './task-edit-form-view.js';

type Props = {
  projectId: string;
  task: Task;
  members: ProjectMember[];
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export function TaskEditForm(props: Props) {
  const [title, setTitle] = useState(props.task.title);
  const [status, setStatus] = useState<TaskStatus>(props.task.status);
  const [priority, setPriority] = useState<TaskPriority>(props.task.priority);
  const [due, setDue] = useState(props.task.due ?? '');
  const [assigneeIds, setAssigneeIds] = useState(props.task.assigneeIds);
  const [error, setError] = useState<string | null>(null);

  return (
    <TaskEditFormView
      title={title}
      setTitle={setTitle}
      status={status}
      setStatus={setStatus}
      priority={priority}
      setPriority={setPriority}
      due={due}
      setDue={setDue}
      members={props.members}
      assigneeIds={assigneeIds}
      setAssigneeIds={setAssigneeIds}
      error={error}
      onClose={props.onClose}
      onSubmit={(e) =>
        submitTaskEdit(e, props, { title, status, priority, due, assigneeIds }, setError)
      }
    />
  );
}

async function submitTaskEdit(
  e: FormEvent,
  props: Props,
  values: {
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    due: string;
    assigneeIds: string[];
  },
  setError: (v: string | null) => void,
) {
  e.preventDefault();
  setError(null);
  try {
    await api(`/api/projects/${props.projectId}/tasks/${props.task.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        title: values.title,
        status: values.status,
        priority: values.priority,
        due: values.due || null,
        assigneeIds: values.assigneeIds,
      }),
    });
    await props.onSaved();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Update failed');
  }
}
