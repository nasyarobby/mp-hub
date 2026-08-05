import { FormEvent, useEffect, useState } from 'react';
import { Modal, useOverlayState } from '@heroui/react';
import type { ProjectMember, Task, TaskPriority, TaskStatus } from '@mp/shared';
import { api } from '../lib/api.js';
import { TaskEditFormView } from './task-edit-form-view.js';

type Props = {
  projectId: string;
  task: Task;
  members: ProjectMember[];
  /** When true, show Delete (requires manage permission on the server). */
  canDelete?: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onDeleted?: () => Promise<void>;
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

type EditValues = {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  due: string;
  groupId: string | null;
  startDate: string;
  endDate: string;
  assigneeIds: string[];
};

export function TaskEditForm(props: Props) {
  const form = useTaskEditForm(props);

  return (
    <Modal state={form.state}>
      <Modal.Backdrop>
        <Modal.Container size="lg" scroll="inside">
          <Modal.Dialog>
            {({ close }) => (
              <TaskEditFormView {...form.viewProps} onClose={close} />
            )}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

function useTaskEditForm(props: Props) {
  const fields = useTaskEditFields(props.task);
  const groupOptions = useGroupOptions(props.projectId, props.task.groupId);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const state = useOverlayState({
    defaultOpen: true,
    onOpenChange: (isOpen) => {
      if (!isOpen) props.onClose();
    },
  });
  const { values, ...fieldProps } = fields;
  const canDelete = Boolean(props.canDelete && props.onDeleted);

  return {
    state,
    viewProps: {
      ...fieldProps,
      groupOptions,
      members: props.members,
      error,
      busy,
      canDelete,
      onSubmit: (e: FormEvent) =>
        submitTaskEdit(e, props, values, setError, setBusy, state),
      onDelete: () =>
        deleteTask(props, setError, setBusy, state),
    },
  };
}

function useTaskEditFields(task: Task) {
  const [title, setTitle] = useState(task.title);
  const [status, setStatus] = useState<TaskStatus>(task.status);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [due, setDue] = useState(task.due ?? '');
  const [assigneeIds, setAssigneeIds] = useState(task.assigneeIds);
  const [groupId, setGroupId] = useState<string | null>(task.groupId);
  const [startDate, setStartDate] = useState(task.startDate ?? '');
  const [endDate, setEndDate] = useState(task.endDate ?? '');
  const values: EditValues = {
    title,
    status,
    priority,
    due,
    groupId,
    startDate,
    endDate,
    assigneeIds,
  };

  return {
    title,
    setTitle,
    status,
    setStatus,
    priority,
    setPriority,
    due,
    setDue,
    groupId,
    setGroupId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    assigneeIds,
    setAssigneeIds,
    values,
  };
}

function useGroupOptions(projectId: string, taskGroupId: string | null) {
  const [groupOptions, setGroupOptions] = useState<GroupOption[]>(() =>
    fallbackGroupOptions(taskGroupId),
  );

  useEffect(() => {
    let cancelled = false;
    const baseOptions = fallbackGroupOptions(taskGroupId);
    setGroupOptions(baseOptions);
    void api<TaskPlanResponse>(`/api/projects/${projectId}/tasks/plan`)
      .then((data) => {
        if (!cancelled) setGroupOptions(buildGroupOptions(data.root));
      })
      .catch(() => {
        if (!cancelled) setGroupOptions(baseOptions);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, taskGroupId]);

  return groupOptions;
}

function fallbackGroupOptions(taskGroupId: string | null): GroupOption[] {
  const opts: GroupOption[] = [{ id: null, label: 'Root' }];
  if (taskGroupId) opts.push({ id: taskGroupId, label: taskGroupId });
  return opts;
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
    for (const child of node.children) walk(child, depth + 1);
  }

  for (const child of root.children) walk(child, 0);
  return options;
}

async function submitTaskEdit(
  e: FormEvent,
  props: Props,
  values: EditValues,
  setError: (v: string | null) => void,
  setBusy: (v: boolean) => void,
  state: { close: () => void },
) {
  e.preventDefault();
  setError(null);
  setBusy(true);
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
    state.close();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Update failed');
    setBusy(false);
  }
}

async function deleteTask(
  props: Props,
  setError: (v: string | null) => void,
  setBusy: (v: boolean) => void,
  state: { close: () => void },
) {
  if (!props.onDeleted) return;
  const ok = window.confirm(`Delete task "${props.task.title}"?`);
  if (!ok) return;
  setError(null);
  setBusy(true);
  try {
    await api(`/api/projects/${props.projectId}/tasks/${props.task.id}`, {
      method: 'DELETE',
    });
    await props.onDeleted();
    state.close();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Delete failed');
    setBusy(false);
  }
}
