import type {
  CreateTaskInput,
  ReorderTasksInput,
  Task,
  TaskStatus,
  UpdateTaskInput,
} from '@mp/shared';
import {
  parseProjectMarkdown,
  PROJECT_MD_FILENAME,
  TASK_STATUSES,
} from '@mp/shared';
import { ulid } from 'ulid';
import { areAllMembers } from '../repositories/members.repository.js';
import { readWorkingFile } from './git-repo.js';
import { withProjectLock } from './project-lock.js';
import type { TaskPlan } from './tasks-parse.js';
import { loadTaskPlan, saveTaskPlan } from './tasks-plan-io.js';

export async function listProjectTasks(
  projectId: string,
  repoPath: string,
  status?: TaskStatus,
): Promise<Task[]> {
  const plan = await loadTaskPlan(projectId, repoPath);
  if (!status) return plan.tasks;
  return plan.tasks.filter((t) => t.status === status);
}

export async function getProjectTaskPlan(
  projectId: string,
  repoPath: string,
): Promise<TaskPlan> {
  return loadTaskPlan(projectId, repoPath);
}

export async function getProjectTask(
  projectId: string,
  repoPath: string,
  taskId: string,
): Promise<Task | null> {
  const plan = await loadTaskPlan(projectId, repoPath);
  return plan.tasks.find((t) => t.id === taskId) ?? null;
}

function buildNewTask(
  input: CreateTaskInput,
  assigneeIds: string[],
  defaults: { startDate: string | null; endDate: string | null },
): Task {
  const now = new Date().toISOString();
  const status = input.status ?? 'todo';
  return {
    id: `tsk_${ulid()}`,
    title: input.title,
    status,
    assigneeIds,
    due: input.due ?? null,
    groupId: input.groupId ?? null,
    startDate: input.startDate ?? defaults.startDate,
    endDate: input.endDate ?? defaults.endDate,
    priority: input.priority ?? 'medium',
    labels: [...new Set(input.labels ?? [])],
    body: input.body ?? '',
    createdAt: now,
    updatedAt: now,
    completedAt: status === 'done' ? now : null,
  };
}

async function loadProjectDateDefaults(
  repoPath: string,
): Promise<{ startDate: string | null; endDate: string | null }> {
  try {
    const md = await readWorkingFile(repoPath, PROJECT_MD_FILENAME);
    const doc = parseProjectMarkdown(md);
    return { startDate: doc.startDate, endDate: doc.endDate };
  } catch {
    return { startDate: null, endDate: null };
  }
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
  const defaults = await loadProjectDateDefaults(repoPath);
  const task = buildNewTask(input, assigneeIds, defaults);
  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(projectId, repoPath);
    plan.tasks.push(task);
    await saveTaskPlan(projectId, repoPath, plan);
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
    groupId: input.groupId !== undefined ? input.groupId : prev.groupId,
    startDate:
      input.startDate !== undefined ? input.startDate : prev.startDate,
    endDate: input.endDate !== undefined ? input.endDate : prev.endDate,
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
    const plan = await loadTaskPlan(projectId, repoPath);
    const idx = plan.tasks.findIndex((t) => t.id === taskId);
    if (idx < 0) return null;
    const next = mergeTask(plan.tasks[idx], input);
    plan.tasks[idx] = next;
    await saveTaskPlan(projectId, repoPath, plan);
    return next;
  });
}

export async function removeAssigneeFromAllTasks(
  projectId: string,
  repoPath: string,
  userId: string,
): Promise<void> {
  await withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(projectId, repoPath);
    const now = new Date().toISOString();
    let changed = false;
    const next = plan.tasks.map((task) => {
      if (!task.assigneeIds.includes(userId)) return task;
      changed = true;
      return {
        ...task,
        assigneeIds: task.assigneeIds.filter((id) => id !== userId),
        updatedAt: now,
      };
    });
    if (changed) {
      plan.tasks = next;
      await saveTaskPlan(projectId, repoPath, plan);
    }
  });
}

export async function deleteProjectTask(
  projectId: string,
  repoPath: string,
  taskId: string,
): Promise<boolean> {
  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(projectId, repoPath);
    const next = plan.tasks.filter((t) => t.id !== taskId);
    if (next.length === plan.tasks.length) return false;
    plan.tasks = next;
    await saveTaskPlan(projectId, repoPath, plan);
    return true;
  });
}

export async function reorderProjectTasks(
  projectId: string,
  repoPath: string,
  input: ReorderTasksInput,
): Promise<Task[]> {
  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(projectId, repoPath);
    plan.tasks = applyReorder(plan.tasks, input.columns);
    await saveTaskPlan(projectId, repoPath, plan);
    return plan.tasks;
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
