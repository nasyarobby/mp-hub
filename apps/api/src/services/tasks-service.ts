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
  TASKS_MD_FILENAME,
} from '@mp/shared';
import { ulid } from 'ulid';
import { areAllMembers } from '../repositories/members.repository.js';
import { readWorkingFile, writeWorkingFile } from './git-repo.js';
import { withProjectLock } from './project-lock.js';
import {
  parseTaskPlanMarkdown,
  type TaskPlan,
  type TaskGroup,
} from './tasks-parse.js';
import { serializeTaskPlanMarkdown } from './tasks-serialize.js';

async function loadTaskPlan(repoPath: string): Promise<TaskPlan> {
  const md = await readWorkingFile(repoPath, TASKS_MD_FILENAME);
  return parseTaskPlanMarkdown(md);
}

async function saveTaskPlan(
  projectId: string,
  repoPath: string,
  plan: TaskPlan,
): Promise<void> {
  const md = serializeTaskPlanMarkdown(projectId, plan);
  await writeWorkingFile(repoPath, TASKS_MD_FILENAME, md);
}

export async function listProjectTasks(
  _projectId: string,
  repoPath: string,
  status?: TaskStatus,
): Promise<Task[]> {
  const plan = await loadTaskPlan(repoPath);
  if (!status) return plan.tasks;
  return plan.tasks.filter((t) => t.status === status);
}

export async function getProjectTask(
  repoPath: string,
  taskId: string,
): Promise<Task | null> {
  const plan = await loadTaskPlan(repoPath);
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
    const plan = await loadTaskPlan(repoPath);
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
    const plan = await loadTaskPlan(repoPath);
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
    const plan = await loadTaskPlan(repoPath);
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
    const plan = await loadTaskPlan(repoPath);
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
    const plan = await loadTaskPlan(repoPath);
    const next = applyReorder(plan.tasks, input.columns);
    plan.tasks = next;
    await saveTaskPlan(projectId, repoPath, plan);
    return next;
  });
}

function buildParentMap(groups: TaskGroup[]): Map<string, string | null> {
  return new Map(groups.map((g) => [g.id, g.parentGroupId]));
}

function buildChildrenMap(groups: TaskGroup[]): Map<string, string[]> {
  const children = new Map<string, string[]>();
  for (const g of groups) {
    if (!g.parentGroupId) continue;
    const list = children.get(g.parentGroupId) ?? [];
    list.push(g.id);
    children.set(g.parentGroupId, list);
  }
  return children;
}

function collectDescendantGroupIds(
  groups: TaskGroup[],
  groupId: string,
): Set<string> {
  const children = buildChildrenMap(groups);
  const out = new Set<string>();
  const stack: string[] = [groupId];

  while (stack.length > 0) {
    const cur = stack.pop()!;
    if (out.has(cur)) continue;
    out.add(cur);
    const kids = children.get(cur) ?? [];
    for (const k of kids) stack.push(k);
  }

  return out;
}

function assertMoveDoesNotCreateCycle(
  groups: TaskGroup[],
  movingGroupId: string,
  nextParentGroupId: string | null,
): void {
  if (!nextParentGroupId) return;
  if (nextParentGroupId === movingGroupId) {
    throw new Error('Group cannot be moved under itself');
  }

  // If `movingGroupId` is an ancestor of `nextParentGroupId`, then the move creates a cycle.
  const parentMap = buildParentMap(groups);
  let cursor: string | null = nextParentGroupId;
  while (cursor) {
    if (cursor === movingGroupId) {
      throw new Error('Group move would create a cycle');
    }
    cursor = parentMap.get(cursor) ?? null;
  }
}

export async function createProjectTaskGroup(
  projectId: string,
  repoPath: string,
  input: { title: string; parentGroupId: string | null },
): Promise<TaskGroup> {
  const title = input.title.trim();
  if (!title) throw new Error('title required');

  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(repoPath);
    const groupsById = new Set(plan.groups.map((g) => g.id));

    if (input.parentGroupId && !groupsById.has(input.parentGroupId)) {
      throw new Error('parentGroupId not found');
    }

    const group: TaskGroup = {
      id: `grp_${ulid()}`,
      title,
      parentGroupId: input.parentGroupId ?? null,
    };

    plan.groups.push(group);
    await saveTaskPlan(projectId, repoPath, plan);
    return group;
  });
}

export async function updateProjectTaskGroup(
  projectId: string,
  repoPath: string,
  groupId: string,
  input: { title?: string; parentGroupId?: string | null },
): Promise<TaskGroup> {
  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(repoPath);
    const idx = plan.groups.findIndex((g) => g.id === groupId);
    if (idx < 0) throw new Error('Group not found');

    const nextTitle =
      input.title !== undefined ? input.title.trim() : plan.groups[idx].title;
    if (input.title !== undefined && !nextTitle) throw new Error('title required');

    const current = plan.groups[idx];
    const nextParent = input.parentGroupId !== undefined ? input.parentGroupId : current.parentGroupId;

    if (nextParent && !plan.groups.some((g) => g.id === nextParent)) {
      throw new Error('parentGroupId not found');
    }

    assertMoveDoesNotCreateCycle(plan.groups, groupId, nextParent ?? null);

    const isMoving = input.parentGroupId !== undefined && nextParent !== current.parentGroupId;

    if (!isMoving) {
      plan.groups[idx] = { ...current, title: nextTitle };
      await saveTaskPlan(projectId, repoPath, plan);
      return plan.groups[idx];
    }

    // Remove then append to ensure moved group becomes the last child of its new parent.
    const nextGroups = plan.groups.filter((g) => g.id !== groupId);
    const moved: TaskGroup = {
      id: groupId,
      title: nextTitle,
      parentGroupId: nextParent ?? null,
    };
    nextGroups.push(moved);
    plan.groups = nextGroups;

    await saveTaskPlan(projectId, repoPath, plan);
    return moved;
  });
}

export async function deleteProjectTaskGroup(
  projectId: string,
  repoPath: string,
  groupId: string,
): Promise<boolean> {
  return withProjectLock(projectId, async () => {
    const plan = await loadTaskPlan(repoPath);
    const exists = plan.groups.some((g) => g.id === groupId);
    if (!exists) return false;

    const toDelete = collectDescendantGroupIds(plan.groups, groupId);
    plan.groups = plan.groups.filter((g) => !toDelete.has(g.id));

    const now = new Date().toISOString();
    plan.tasks = plan.tasks.map((t) => {
      if (!t.groupId) return t;
      if (!toDelete.has(t.groupId)) return t;
      return {
        ...t,
        groupId: null,
        updatedAt: now,
      };
    });

    await saveTaskPlan(projectId, repoPath, plan);
    return true;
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
