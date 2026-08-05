import type { Task } from '@mp/shared';
import { api } from './api.js';

export function makeGanttMutations(
  projectId: string,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
  setEditingTask: (t: Task | null) => void,
) {
  return {
    createGroup: (parentGroupId: string | null) =>
      createGroup(projectId, parentGroupId, bumpAndRefetch, setError),
    renameGroup: (groupId: string, currentTitle: string) =>
      renameGroup(projectId, groupId, currentTitle, bumpAndRefetch, setError),
    deleteGroup: (groupId: string) =>
      deleteGroup(projectId, groupId, bumpAndRefetch, setError),
    moveGroup: (groupId: string, parentGroupId: string | null) =>
      patchGroupParent(projectId, groupId, parentGroupId, bumpAndRefetch, setError),
    moveTaskToGroup: (taskId: string, groupId: string | null) =>
      patchTaskGroup(projectId, taskId, groupId, bumpAndRefetch, setError),
    openEditTask: (taskId: string) =>
      openEditTask(projectId, taskId, setEditingTask, setError),
    deleteTask: (taskId: string, title: string) =>
      deleteTask(
        projectId,
        taskId,
        title,
        bumpAndRefetch,
        setError,
        setEditingTask,
      ),
    bumpAndRefetch,
  };
}

async function createGroup(
  projectId: string,
  parentGroupId: string | null,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
) {
  const title = window.prompt('New group title');
  if (title === null) return;
  const trimmed = title.trim();
  if (!trimmed) return;
  try {
    await api(`/api/projects/${projectId}/tasks/groups`, {
      method: 'POST',
      body: JSON.stringify({ title: trimmed, parentGroupId }),
    });
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to create group');
  }
}

async function renameGroup(
  projectId: string,
  groupId: string,
  currentTitle: string,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
) {
  const title = window.prompt('Rename group', currentTitle);
  if (title === null) return;
  const trimmed = title.trim();
  if (!trimmed) return;
  try {
    await api(`/api/projects/${projectId}/tasks/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify({ title: trimmed }),
    });
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to rename group');
  }
}

async function deleteGroup(
  projectId: string,
  groupId: string,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
) {
  if (!window.confirm('Delete this group and all subgroups?')) return;
  try {
    await api(`/api/projects/${projectId}/tasks/groups/${groupId}`, {
      method: 'DELETE',
    });
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to delete group');
  }
}

async function patchGroupParent(
  projectId: string,
  groupId: string,
  parentGroupId: string | null,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
) {
  try {
    await api(`/api/projects/${projectId}/tasks/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify({ parentGroupId }),
    });
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to move group');
  }
}

async function patchTaskGroup(
  projectId: string,
  taskId: string,
  groupId: string | null,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
) {
  try {
    await api(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'PATCH',
      body: JSON.stringify({ groupId }),
    });
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to move task');
  }
}

async function openEditTask(
  projectId: string,
  taskId: string,
  setEditingTask: (t: Task | null) => void,
  setError: (v: string | null) => void,
) {
  setError(null);
  try {
    const task = await api<Task>(`/api/projects/${projectId}/tasks/${taskId}`);
    setEditingTask(task);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to load task');
  }
}

async function deleteTask(
  projectId: string,
  taskId: string,
  title: string,
  bumpAndRefetch: () => Promise<void>,
  setError: (v: string | null) => void,
  setEditingTask: (t: Task | null) => void,
) {
  if (!window.confirm(`Delete task "${title}"?`)) return;
  setError(null);
  try {
    await api(`/api/projects/${projectId}/tasks/${taskId}`, {
      method: 'DELETE',
    });
    setEditingTask(null);
    await bumpAndRefetch();
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Failed to delete task');
  }
}
