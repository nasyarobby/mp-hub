import type {
  CreateTaskInput,
  ReorderTasksInput,
  Task,
  TaskStatus,
  UpdateTaskInput,
} from '@mp/shared';
import { TASK_STATUSES, TASKS_MD_FILENAME } from '@mp/shared';
import { ulid } from 'ulid';
import { areAllMembers } from '../repositories/members.repository.js';
import { readWorkingFile, writeWorkingFile } from './git-repo.js';
import { withProjectLock } from './project-lock.js';
import { parseTasksMarkdown } from './tasks-parse.js';
import { serializeTasksMarkdown } from './tasks-serialize.js';

async function loadTasks(repoPath: string): Promise<Task[]> {
  const md = await readWorkingFile(repoPath, TASKS_MD_FILENAME);
  return parseTasksMarkdown(md);
}

async function saveTasks(
  projectId: string,
  repoPath: string,
  tasks: Task[],
): Promise<void> {
  const md = serializeTasksMarkdown(projectId, tasks);
  await writeWorkingFile(repoPath, TASKS_MD_FILENAME, md);
}

export async function listProjectTasks(
  _projectId: string,
  repoPath: string,
  status?: TaskStatus,
): Promise<Task[]> {
  const tasks = await loadTasks(repoPath);
  if (!status) return tasks;
  return tasks.filter((t) => t.status === status);
}

export async function getProjectTask(
  repoPath: string,
  taskId: string,
): Promise<Task | null> {
  const tasks = await loadTasks(repoPath);
  return tasks.find((t) => t.id === taskId) ?? null;
}

function buildNewTask(input: CreateTaskInput, assigneeIds: string[]): Task {
  const now = new Date().toISOString();
  const status = input.status ?? 'todo';
  return {
    id: `tsk_${ulid()}`,
    title: input.title,
    status,
    assigneeIds,
    due: input.due ?? null,
    priority: input.priority ?? 'medium',
    labels: [...new Set(input.labels ?? [])],
    body: input.body ?? '',
    createdAt: now,
    updatedAt: now,
    completedAt: status === 'done' ? now : null,
  };
}

export async function createProjectTask(
  projectId: string,
  repoPath: string,
  input: CreateTaskInput,
): Promise<Task> {
  const assigneeIds = [...new Set(input.assigneeIds ?? [])];
  if (!(await areAllMembers(projectId, assigneeIds))) {
    throw new Error('All assignees must be project members');
  }
  const task = buildNewTask(input, assigneeIds);
  return withProjectLock(projectId, async () => {
    const tasks = await loadTasks(repoPath);
    tasks.push(task);
    await saveTasks(projectId, repoPath, tasks);
    return task;
  });
}

function mergeTask(prev: Task, input: UpdateTaskInput): Task {
  const status = input.status ?? prev.status;
  const now = new Date().toISOString();
  let completedAt = prev.completedAt;
  if (status === 'done') completedAt = prev.completedAt ?? now;
  else completedAt = null;
  return {
    ...prev,
    title: input.title ?? prev.title,
    status,
    assigneeIds: input.assigneeIds
      ? [...new Set(input.assigneeIds)]
      : prev.assigneeIds,
    due: input.due !== undefined ? input.due : prev.due,
    priority: input.priority ?? prev.priority,
    labels: input.labels ? [...new Set(input.labels)] : prev.labels,
    body: input.body ?? prev.body,
    updatedAt: now,
    completedAt,
  };
}

export async function updateProjectTask(
  projectId: string,
  repoPath: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<Task | null> {
  if (input.assigneeIds) {
    const ids = [...new Set(input.assigneeIds)];
    if (!(await areAllMembers(projectId, ids))) {
      throw new Error('All assignees must be project members');
    }
  }
  return withProjectLock(projectId, async () => {
    const tasks = await loadTasks(repoPath);
    const idx = tasks.findIndex((t) => t.id === taskId);
    if (idx < 0) return null;
    const next = mergeTask(tasks[idx], input);
    tasks[idx] = next;
    await saveTasks(projectId, repoPath, tasks);
    return next;
  });
}

export async function removeAssigneeFromAllTasks(
  projectId: string,
  repoPath: string,
  userId: string,
): Promise<void> {
  await withProjectLock(projectId, async () => {
    const tasks = await loadTasks(repoPath);
    const now = new Date().toISOString();
    let changed = false;
    const next = tasks.map((task) => {
      if (!task.assigneeIds.includes(userId)) return task;
      changed = true;
      return {
        ...task,
        assigneeIds: task.assigneeIds.filter((id) => id !== userId),
        updatedAt: now,
      };
    });
    if (changed) await saveTasks(projectId, repoPath, next);
  });
}

export async function deleteProjectTask(
  projectId: string,
  repoPath: string,
  taskId: string,
): Promise<boolean> {
  return withProjectLock(projectId, async () => {
    const tasks = await loadTasks(repoPath);
    const next = tasks.filter((t) => t.id !== taskId);
    if (next.length === tasks.length) return false;
    await saveTasks(projectId, repoPath, next);
    return true;
  });
}

export async function reorderProjectTasks(
  projectId: string,
  repoPath: string,
  input: ReorderTasksInput,
): Promise<Task[]> {
  return withProjectLock(projectId, async () => {
    const tasks = await loadTasks(repoPath);
    const next = applyReorder(tasks, input.columns);
    await saveTasks(projectId, repoPath, next);
    return next;
  });
}

function applyReorder(
  tasks: Task[],
  columns: Record<TaskStatus, string[]>,
): Task[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const seen = new Set<string>();
  const orderedIds: { id: string; status: TaskStatus }[] = [];

  for (const status of TASK_STATUSES) {
    const ids = columns[status] ?? [];
    for (const id of ids) {
      if (!byId.has(id)) throw new Error(`Unknown task id: ${id}`);
      if (seen.has(id)) throw new Error(`Duplicate task id: ${id}`);
      seen.add(id);
      orderedIds.push({ id, status });
    }
  }

  if (seen.size !== byId.size) {
    throw new Error('Reorder must include every task exactly once');
  }

  const now = new Date().toISOString();
  return orderedIds.map(({ id, status }) => {
    const prev = byId.get(id)!;
    if (prev.status === status) return prev;
    return {
      ...prev,
      status,
      updatedAt: now,
      completedAt: status === 'done' ? (prev.completedAt ?? now) : null,
    };
  });
}
