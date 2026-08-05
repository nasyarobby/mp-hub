import { ulid } from 'ulid';
import { withProjectLock } from './project-lock.js';
import type { TaskGroup, TaskPlan } from './tasks-parse.js';
import { loadTaskPlan, saveTaskPlan } from './tasks-plan-io.js';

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
    for (const k of children.get(cur) ?? []) stack.push(k);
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
    const plan = await loadTaskPlan(projectId, repoPath);
    if (input.parentGroupId && !plan.groups.some((g) => g.id === input.parentGroupId)) {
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
    const plan = await loadTaskPlan(projectId, repoPath);
    const idx = plan.groups.findIndex((g) => g.id === groupId);
    if (idx < 0) throw new Error('Group not found');

    const current = plan.groups[idx];
    const nextTitle =
      input.title !== undefined ? input.title.trim() : current.title;
    if (input.title !== undefined && !nextTitle) throw new Error('title required');

    const nextParent =
      input.parentGroupId !== undefined
        ? input.parentGroupId
        : current.parentGroupId;
    if (nextParent && !plan.groups.some((g) => g.id === nextParent)) {
      throw new Error('parentGroupId not found');
    }
    assertMoveDoesNotCreateCycle(plan.groups, groupId, nextParent ?? null);

    const isMoving =
      input.parentGroupId !== undefined && nextParent !== current.parentGroupId;
    if (!isMoving) {
      plan.groups[idx] = { ...current, title: nextTitle };
      await saveTaskPlan(projectId, repoPath, plan);
      return plan.groups[idx];
    }

    const moved: TaskGroup = {
      id: groupId,
      title: nextTitle,
      parentGroupId: nextParent ?? null,
    };
    plan.groups = [...plan.groups.filter((g) => g.id !== groupId), moved];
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
    const plan = await loadTaskPlan(projectId, repoPath);
    if (!plan.groups.some((g) => g.id === groupId)) return false;

    const toDelete = collectDescendantGroupIds(plan.groups, groupId);
    plan.groups = plan.groups.filter((g) => !toDelete.has(g.id));
    clearDeletedGroupIds(plan, toDelete);
    await saveTaskPlan(projectId, repoPath, plan);
    return true;
  });
}

function clearDeletedGroupIds(plan: TaskPlan, toDelete: Set<string>) {
  const now = new Date().toISOString();
  plan.tasks = plan.tasks.map((t) => {
    if (!t.groupId || !toDelete.has(t.groupId)) return t;
    return { ...t, groupId: null, updatedAt: now };
  });
}
