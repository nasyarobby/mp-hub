import { FormEvent, useEffect, useState } from 'react';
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

type TaskPlanTreeGroupNode = {
  kind: 'group';
  id: string;
  title: string;
  children: TaskPlanTreeNode[];
};

type TaskPlanTreeTaskNode = {
  kind: 'task';
  id: string;
  title: string;
  status: TaskStatus;
  startDate: string | null;
  endDate: string | null;
  groupId: string | null;
};

type TaskPlanTreeNode = TaskPlanTreeGroupNode | TaskPlanTreeTaskNode;

type TaskPlanResponse = {
  root: TaskPlanTreeGroupNode;
};

type GroupOption = { id: string | null; label: string };

export function TaskEditForm(props: Props) {
  const [title, setTitle] = useState(props.task.title);
  const [status, setStatus] = useState<TaskStatus>(props.task.status);
  const [priority, setPriority] = useState<TaskPriority>(props.task.priority);
  const [due, setDue] = useState(props.task.due ?? '');
  const [assigneeIds, setAssigneeIds] = useState(props.task.assigneeIds);
  const [groupId, setGroupId] = useState<string | null>(props.task.groupId);
  const [startDate, setStartDate] = useState(props.task.startDate ?? '');
  const [endDate, setEndDate] = useState(props.task.endDate ?? '');
  const [groupOptions, setGroupOptions] = useState<GroupOption[]>(() => {
    const opts: GroupOption[] = [{ id: null, label: 'Root' }];
    if (props.task.groupId) {
      opts.push({ id: props.task.groupId, label: props.task.groupId });
    }
    return opts;
  });
  useEffect(() => {
    let cancelled = false;
    const baseOptions: GroupOption[] = [{ id: null, label: 'Root' }];
    if (props.task.groupId) {
      baseOptions.push({ id: props.task.groupId, label: props.task.groupId });
    }
    setGroupOptions(baseOptions);
    void api<TaskPlanResponse>(`/api/projects/${props.projectId}/tasks/plan`)
      .then((data) => {
        if (cancelled) return;
        setGroupOptions(buildGroupOptions(data.root));
      })
      .catch(() => {
        if (cancelled) return;
        setGroupOptions(baseOptions);
      });
    return () => {
      cancelled = true;
    };
  }, [props.projectId]);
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
      groupId={groupId}
      setGroupId={setGroupId}
      groupOptions={groupOptions}
      startDate={startDate}
      setStartDate={setStartDate}
      endDate={endDate}
      setEndDate={setEndDate}
      members={props.members}
      assigneeIds={assigneeIds}
      setAssigneeIds={setAssigneeIds}
      error={error}
      onClose={props.onClose}
      onSubmit={(e) =>
        submitTaskEdit(
          e,
          props,
          { title, status, priority, due, groupId, startDate, endDate, assigneeIds },
          setError,
        )
      }
    />
  );
}

function buildGroupOptions(root: TaskPlanTreeGroupNode): GroupOption[] {
  const options: GroupOption[] = [{ id: null, label: 'Root' }];

  function walk(node: TaskPlanTreeNode, depth: number) {
    if (node.kind !== 'group') return;
    if (node.id !== 'root') {
      options.push({
        id: node.id,
        label: `${'  '.repeat(depth)}${node.title}`,
      });
    }
    for (const child of node.children) {
      walk(child, depth + 1);
    }
  }

  for (const child of root.children) walk(child, 0);
  return options;
}

async function submitTaskEdit(
  e: FormEvent,
  props: Props,
  values: {
    title: string;
    status: TaskStatus;
    priority: TaskPriority;
    due: string;
    groupId: string | null;
    startDate: string;
    endDate: string;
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
        groupId: values.groupId ?? null,
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        assigneeIds: values.assigneeIds,
      }),
    });
    await props.onSaved();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Update failed');
  }
}
