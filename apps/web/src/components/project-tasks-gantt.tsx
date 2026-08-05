import { useEffect, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import type { TaskStatus } from '@mp/shared';
import { api } from '../lib/api.js';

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

const GROUP_DRAG_TYPE = 'application/x-mp-group';
const TASK_DRAG_TYPE = 'application/x-mp-task';

function getBarClass(status: TaskStatus): string {
  switch (status) {
    case 'todo':
      return 'bg-slate-400/70';
    case 'doing':
      return 'bg-blue-500/70';
    case 'blocked':
      return 'bg-red-500/70';
    case 'done':
      return 'bg-emerald-500/70';
  }
}

function startOfDate(dateStr: string): number {
  // `YYYY-MM-DD` is parsed as UTC by JS; consistent enough for date-only bars.
  const t = Date.parse(dateStr);
  return Number.isNaN(t) ? NaN : t;
}

function diffDays(fromMs: number, toMs: number): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((toMs - fromMs) / msPerDay);
}

function flattenTasks(root: TaskPlanTreeNode): TaskPlanTreeTaskNode[] {
  if (root.kind === 'task') return [root];
  return root.children.flatMap(flattenTasks);
}

export function ProjectTasksGantt({
  projectId,
  dataRevision = 0,
}: {
  projectId: string;
  /** Bumped when tasks are created/updated/reordered so the plan refreshes. */
  dataRevision?: number;
}) {
  const [plan, setPlan] = useState<TaskPlanTreeGroupNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mutationRevision, setMutationRevision] = useState(0);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);

  async function bumpAndRefetch() {
    setMutationRevision((n) => n + 1);
  }

  async function createGroup(parentGroupId: string | null) {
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

  async function renameGroup(groupId: string, currentTitle: string) {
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

  async function deleteGroup(groupId: string) {
    const ok = window.confirm('Delete this group and all subgroups?');
    if (!ok) return;
    try {
      await api(`/api/projects/${projectId}/tasks/groups/${groupId}`, {
        method: 'DELETE',
      });
      await bumpAndRefetch();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete group');
    }
  }

  async function moveGroup(groupId: string, parentGroupId: string | null) {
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

  async function moveTaskToGroup(taskId: string, groupId: string | null) {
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

  useEffect(() => {
    let cancelled = false;
    setError(null);
    void api<TaskPlanResponse>(`/api/projects/${projectId}/tasks/plan`)
      .then((data) => {
        if (cancelled) return;
        setPlan(data.root);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load');
        setPlan(null);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, dataRevision, mutationRevision]);

  const datedTasks = useMemo(() => {
    if (!plan) return [];
    return flattenTasks(plan).filter((t) => {
      if (!t.startDate || !t.endDate) return false;
      return (
        Number.isFinite(startOfDate(t.startDate)) &&
        Number.isFinite(startOfDate(t.endDate))
      );
    });
  }, [plan]);

  const timeline = useMemo(() => {
    const tasks = datedTasks;
    if (tasks.length === 0) return null;

    const rangeStartMs = Math.min(
      ...tasks
        .map((t) => (t.startDate ? startOfDate(t.startDate) : NaN))
        .filter((n) => Number.isFinite(n)),
    );
    const rangeEndMs = Math.max(
      ...tasks
        .map((t) => (t.endDate ? startOfDate(t.endDate) : NaN))
        .filter((n) => Number.isFinite(n)),
    );

    if (!Number.isFinite(rangeStartMs) || !Number.isFinite(rangeEndMs)) {
      return null;
    }

    const totalDaysRaw = diffDays(rangeStartMs, rangeEndMs) + 1;
    const totalDays = Math.max(1, totalDaysRaw);
    return { rangeStartMs, rangeEndMs, totalDays };
  }, [datedTasks]);

  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-foreground/80" />
          <h2 className="text-lg font-medium">Gantt plan</h2>
        </div>
        {plan && (
          <p className="text-sm text-muted">
            Root: <span className="font-medium text-default">{plan.title}</span>
          </p>
        )}
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}
      {!plan && !error && <p className="text-sm text-muted">Loading…</p>}

      {plan && timeline === null && (
        <p className="text-sm text-muted">
          No tasks with <code>start_date</code> and <code>end_date</code> found.
          Add those fields in <code>tasks.md</code> to see the timeline.
        </p>
      )}

      {plan && timeline && (
        <div className="overflow-auto rounded-xl border border-separator bg-surface">
          <div className="min-w-[860px]">
            <div
              className="grid gap-x-3 gap-y-1 border-b border-separator px-3 py-2 text-sm text-muted"
              style={{ gridTemplateColumns: '320px 1fr' }}
            >
              <div>Group / Task</div>
              <div>Timeline</div>
            </div>

            <div className="px-3 py-2">
              {renderTree({
                node: plan,
                depth: 0,
                timeline,
                dragOverGroupId,
                setDragOverGroupId,
                onCreateGroup: createGroup,
                onRenameGroup: renameGroup,
                onDeleteGroup: deleteGroup,
                onMoveGroup: moveGroup,
                onMoveTaskToGroup: moveTaskToGroup,
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function renderTree({
  node,
  depth,
  timeline,
  dragOverGroupId,
  setDragOverGroupId,
  onCreateGroup,
  onRenameGroup,
  onDeleteGroup,
  onMoveGroup,
  onMoveTaskToGroup,
}: {
  node: TaskPlanTreeNode;
  depth: number;
  timeline: { rangeStartMs: number; rangeEndMs: number; totalDays: number };
  dragOverGroupId: string | null;
  setDragOverGroupId: (id: string | null) => void;
  onCreateGroup: (parentGroupId: string | null) => Promise<void>;
  onRenameGroup: (groupId: string, currentTitle: string) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onMoveGroup: (groupId: string, parentGroupId: string | null) => Promise<void>;
  onMoveTaskToGroup: (taskId: string, groupId: string | null) => Promise<void>;
}): ReactElement[] {
  const rows: ReactElement[] = [];
  const isGroup = node.kind === 'group';
  const isRoot = node.kind === 'group' && node.id === 'root';

  rows.push(
    <div
      key={node.id}
      className={`grid items-start gap-x-3 py-1 ${
        node.kind === 'group' && dragOverGroupId === node.id
          ? 'bg-default/5'
          : ''
      }`}
      style={{ gridTemplateColumns: '320px 1fr' }}
      onDragOver={
        node.kind === 'group'
          ? (e) => {
              e.preventDefault();
              setDragOverGroupId(node.id);
              e.dataTransfer.dropEffect = 'move';
            }
          : undefined
      }
      onDragLeave={
        node.kind === 'group'
          ? () => setDragOverGroupId(null)
          : undefined
      }
      onDrop={
        node.kind === 'group'
          ? (e) => {
              e.preventDefault();
              setDragOverGroupId(null);

              const droppedGroupId = e.dataTransfer.getData(GROUP_DRAG_TYPE);
              const droppedTaskId = e.dataTransfer.getData(TASK_DRAG_TYPE);

              if (droppedGroupId) {
                void onMoveGroup(
                  droppedGroupId,
                  isRoot ? null : node.id,
                );
                return;
              }

              if (droppedTaskId) {
                void onMoveTaskToGroup(droppedTaskId, isRoot ? null : node.id);
              }
            }
          : undefined
      }
    >
      <div className="flex items-center gap-2">
        <div style={{ paddingLeft: depth * 14 }} />
        <div className="flex flex-wrap items-center gap-2">
          {node.kind === 'group' && !isRoot && (
            <span
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData(GROUP_DRAG_TYPE, node.id);
                e.dataTransfer.effectAllowed = 'move';
              }}
              className="cursor-grab rounded border border-separator bg-surface px-1 text-xs text-muted active:cursor-grabbing"
              title="Drag to move group"
            >
              ::
            </span>
          )}
          <div className={isGroup ? 'font-medium' : ''}>
            {node.title}
            {node.kind === 'task' && node.startDate && node.endDate && (
              <span className="ml-2 text-xs text-muted">
                {node.startDate} → {node.endDate}
              </span>
            )}
          </div>

          {node.kind === 'group' && (
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                className="rounded border border-separator bg-surface px-2 py-0.5 text-xs hover:bg-default/5"
                onClick={() =>
                  void onCreateGroup(isRoot ? null : node.id)
                }
              >
                Add
              </button>
              {!isRoot && (
                <>
                  <button
                    type="button"
                    className="rounded border border-separator bg-surface px-2 py-0.5 text-xs hover:bg-default/5"
                    onClick={() => void onRenameGroup(node.id, node.title)}
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    className="rounded border border-danger bg-danger/5 px-2 py-0.5 text-xs text-danger hover:bg-danger/10"
                    onClick={() => void onDeleteGroup(node.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div
        className="relative h-7 rounded-md bg-default/10"
        draggable={node.kind === 'task'}
        onDragStart={
          node.kind === 'task'
            ? (e) => {
                e.dataTransfer.setData(TASK_DRAG_TYPE, node.id);
                e.dataTransfer.effectAllowed = 'move';
              }
            : undefined
        }
      >
        {node.kind === 'task' && node.startDate && node.endDate && (
          <TaskBar
            task={node}
            timeline={timeline}
          />
        )}
      </div>
    </div>,
  );

  if (node.kind === 'group') {
    for (const child of node.children) {
      rows.push(
        ...renderTree({
          node: child,
          depth: depth + 1,
          timeline,
          dragOverGroupId,
          setDragOverGroupId,
          onCreateGroup,
          onRenameGroup,
          onDeleteGroup,
          onMoveGroup,
          onMoveTaskToGroup,
        }),
      );
    }
  }

  return rows;
}

function TaskBar({
  task,
  timeline,
}: {
  task: TaskPlanTreeTaskNode;
  timeline: { rangeStartMs: number; totalDays: number };
}) {
  const startMs = startOfDate(task.startDate ?? '');
  const endMs = startOfDate(task.endDate ?? '');
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;

  const startOffsetDays = Math.max(0, diffDays(timeline.rangeStartMs, startMs));

  const rawWidthDays = diffDays(startMs, endMs) + 1;
  const widthDays = Math.max(1, rawWidthDays);

  // Clamp within the overall range.
  const leftPct = (startOffsetDays / timeline.totalDays) * 100;
  const widthPct = (widthDays / timeline.totalDays) * 100;

  const safeLeft = Math.min(100, Math.max(0, leftPct));
  const safeWidth = Math.max(2, Math.min(100 - safeLeft, widthPct));

  return (
    <div
      className={`absolute top-1.5 bottom-1.5 rounded-md ${getBarClass(task.status)}`}
      style={{
        left: `${safeLeft}%`,
        width: `${safeWidth}%`,
      }}
      title={`${task.title}\n${task.startDate ?? ''} → ${task.endDate ?? ''}`}
    />
  );
}

