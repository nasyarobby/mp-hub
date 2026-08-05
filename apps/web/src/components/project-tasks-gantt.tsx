import { useEffect, useMemo, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import {
  Bars3Icon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  FolderIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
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

type TimelineRange = {
  rangeStartMs: number;
  rangeEndMs: number;
  totalDays: number;
};

const GROUP_DRAG_TYPE = 'application/x-mp-group';
const TASK_DRAG_TYPE = 'application/x-mp-task';
const LABEL_COL_PX = 360;
const DEPTH_INDENT_PX = 22;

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

/** Earliest start and latest end among all descendant tasks (any depth). */
function computeGroupDateSpan(
  group: TaskPlanTreeGroupNode,
): { startDate: string; endDate: string } | null {
  const dated = flattenTasks(group).filter((t) => {
    if (!t.startDate || !t.endDate) return false;
    return (
      Number.isFinite(startOfDate(t.startDate)) &&
      Number.isFinite(startOfDate(t.endDate))
    );
  });
  if (dated.length === 0) return null;

  let earliest = dated[0]!;
  let latest = dated[0]!;
  for (const t of dated) {
    if (startOfDate(t.startDate!) < startOfDate(earliest.startDate!)) {
      earliest = t;
    }
    if (startOfDate(t.endDate!) > startOfDate(latest.endDate!)) {
      latest = t;
    }
  }
  return { startDate: earliest.startDate!, endDate: latest.endDate! };
}

function IconButton({
  label,
  onClick,
  children,
  danger = false,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={[
        'inline-flex items-center justify-center rounded-md border p-1',
        danger
          ? 'border-danger bg-danger/5 text-danger hover:bg-danger/10'
          : 'border-separator bg-surface text-muted hover:bg-default/5 hover:text-foreground',
      ].join(' ')}
    >
      {children}
    </button>
  );
}

export function ProjectTasksGantt({
  projectId,
  dataRevision = 0,
  canManage = false,
}: {
  projectId: string;
  /** Bumped when tasks are created/updated/reordered so the plan refreshes. */
  dataRevision?: number;
  canManage?: boolean;
}) {
  const [plan, setPlan] = useState<TaskPlanTreeGroupNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mutationRevision, setMutationRevision] = useState(0);
  const [dragOverGroupId, setDragOverGroupId] = useState<string | null>(null);
  const [organizing, setOrganizing] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  const isOrganizing = canManage && organizing;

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

  function toggleCollapsed(groupId: string) {
    setCollapsedIds((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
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

  useEffect(() => {
    if (!canManage) setOrganizing(false);
  }, [canManage]);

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

  const timeline = useMemo((): TimelineRange | null => {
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
        <div className="flex items-center gap-2">
          {plan && (
            <p className="text-sm text-muted">
              Root: <span className="font-medium text-foreground">{plan.title}</span>
            </p>
          )}
          {canManage && (
            <IconButton
              label={isOrganizing ? 'Done organizing' : 'Organize groups'}
              onClick={() => setOrganizing((v) => !v)}
            >
              {isOrganizing ? (
                <CheckIcon className="h-4 w-4" />
              ) : (
                <PencilSquareIcon className="h-4 w-4" />
              )}
            </IconButton>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}
      {!plan && !error && <p className="text-sm text-muted">Loading…</p>}

      {plan && timeline === null && (
        <p className="text-sm text-muted">
          No tasks with <code>start_date</code> and <code>end_date</code> found.
          Add those fields in <code>tasks.md</code> to see the timeline.
        </p>
      )}

      {plan && (
        <div className="overflow-auto rounded-xl border border-separator bg-surface">
          <div className="min-w-[860px]">
            <div
              className="grid gap-x-3 gap-y-1 border-b border-separator px-3 py-2 text-sm text-muted"
              style={{ gridTemplateColumns: `${LABEL_COL_PX}px 1fr` }}
            >
              <div>Group / Task</div>
              <div>Timeline</div>
            </div>

            <div className="px-3 py-2">
              {renderTree({
                node: plan,
                depth: 0,
                timeline,
                organizing: isOrganizing,
                collapsedIds,
                dragOverGroupId,
                setDragOverGroupId,
                onToggleCollapsed: toggleCollapsed,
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
  organizing,
  collapsedIds,
  dragOverGroupId,
  setDragOverGroupId,
  onToggleCollapsed,
  onCreateGroup,
  onRenameGroup,
  onDeleteGroup,
  onMoveGroup,
  onMoveTaskToGroup,
}: {
  node: TaskPlanTreeNode;
  depth: number;
  timeline: TimelineRange | null;
  organizing: boolean;
  collapsedIds: Record<string, boolean>;
  dragOverGroupId: string | null;
  setDragOverGroupId: (id: string | null) => void;
  onToggleCollapsed: (groupId: string) => void;
  onCreateGroup: (parentGroupId: string | null) => Promise<void>;
  onRenameGroup: (groupId: string, currentTitle: string) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onMoveGroup: (groupId: string, parentGroupId: string | null) => Promise<void>;
  onMoveTaskToGroup: (taskId: string, groupId: string | null) => Promise<void>;
}): ReactElement[] {
  const rows: ReactElement[] = [];
  const isGroup = node.kind === 'group';
  const isRoot = node.kind === 'group' && node.id === 'root';
  const hasChildren = isGroup && node.children.length > 0;
  const isCollapsed = isGroup && Boolean(collapsedIds[node.id]);
  const dropActive = organizing && isGroup && dragOverGroupId === node.id;
  const groupSpan = isGroup ? computeGroupDateSpan(node) : null;

  rows.push(
    <div
      key={node.id}
      className={[
        'grid items-center gap-x-3 py-1',
        isGroup ? 'rounded-md' : '',
        dropActive ? 'bg-default/5 ring-1 ring-separator' : '',
        isGroup && !dropActive ? 'bg-default/[0.03]' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ gridTemplateColumns: `${LABEL_COL_PX}px 1fr` }}
      onDragOver={
        organizing && isGroup
          ? (e) => {
              e.preventDefault();
              setDragOverGroupId(node.id);
              e.dataTransfer.dropEffect = 'move';
            }
          : undefined
      }
      onDragLeave={
        organizing && isGroup
          ? () => setDragOverGroupId(null)
          : undefined
      }
      onDrop={
        organizing && isGroup
          ? (e) => {
              e.preventDefault();
              setDragOverGroupId(null);

              const droppedGroupId = e.dataTransfer.getData(GROUP_DRAG_TYPE);
              const droppedTaskId = e.dataTransfer.getData(TASK_DRAG_TYPE);

              if (droppedGroupId) {
                void onMoveGroup(droppedGroupId, isRoot ? null : node.id);
                return;
              }

              if (droppedTaskId) {
                void onMoveTaskToGroup(droppedTaskId, isRoot ? null : node.id);
              }
            }
          : undefined
      }
    >
      <div
        className="flex min-w-0 items-center gap-1.5"
        style={{ paddingLeft: depth * DEPTH_INDENT_PX }}
      >
        {isGroup ? (
          hasChildren ? (
            <button
              type="button"
              title={isCollapsed ? 'Expand group' : 'Collapse group'}
              aria-label={isCollapsed ? 'Expand group' : 'Collapse group'}
              aria-expanded={!isCollapsed}
              onClick={() => onToggleCollapsed(node.id)}
              className="inline-flex shrink-0 items-center justify-center rounded p-0.5 text-muted hover:bg-default/5 hover:text-foreground"
            >
              {isCollapsed ? (
                <ChevronRightIcon className="h-4 w-4" />
              ) : (
                <ChevronDownIcon className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="inline-flex h-5 w-5 shrink-0" aria-hidden />
          )
        ) : (
          <span className="inline-flex h-5 w-5 shrink-0" aria-hidden />
        )}

        {organizing && isGroup && !isRoot && (
          <span
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(GROUP_DRAG_TYPE, node.id);
              e.dataTransfer.effectAllowed = 'move';
            }}
            className="inline-flex shrink-0 cursor-grab items-center rounded border border-separator bg-surface p-0.5 text-muted active:cursor-grabbing"
            title="Drag to move group"
            aria-label="Drag to move group"
          >
            <Bars3Icon className="h-4 w-4" />
          </span>
        )}

        {organizing && node.kind === 'task' && (
          <span
            draggable
            onDragStart={(e) => {
              e.dataTransfer.setData(TASK_DRAG_TYPE, node.id);
              e.dataTransfer.effectAllowed = 'move';
            }}
            className="inline-flex shrink-0 cursor-grab items-center rounded border border-separator bg-surface p-0.5 text-muted active:cursor-grabbing"
            title="Drag to move task to another group"
            aria-label="Drag to move task to another group"
          >
            <Bars3Icon className="h-4 w-4" />
          </span>
        )}

        {isGroup && (
          <FolderIcon
            className="h-4 w-4 shrink-0 text-foreground"
            aria-hidden
          />
        )}

        <div
          className={[
            'min-w-0 truncate',
            isGroup ? 'font-medium text-foreground' : 'text-sm text-muted',
          ].join(' ')}
        >
          {node.title}
          {node.kind === 'task' && node.startDate && node.endDate && (
            <span className="ml-2 text-xs text-muted">
              {node.startDate} → {node.endDate}
            </span>
          )}
          {isGroup && groupSpan && (
            <span className="ml-2 text-xs text-muted">
              {groupSpan.startDate} → {groupSpan.endDate}
            </span>
          )}
        </div>

        {organizing && isGroup && (
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <IconButton
              label="Add subgroup"
              onClick={() => void onCreateGroup(isRoot ? null : node.id)}
            >
              <PlusIcon className="h-3.5 w-3.5" />
            </IconButton>
            {!isRoot && (
              <>
                <IconButton
                  label="Rename group"
                  onClick={() => void onRenameGroup(node.id, node.title)}
                >
                  <PencilSquareIcon className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  label="Delete group"
                  danger
                  onClick={() => void onDeleteGroup(node.id)}
                >
                  <TrashIcon className="h-3.5 w-3.5" />
                </IconButton>
              </>
            )}
          </div>
        )}
      </div>
      <div
        className="relative h-7 rounded-md bg-default/10"
        draggable={organizing && node.kind === 'task'}
        onDragStart={
          organizing && node.kind === 'task'
            ? (e) => {
                e.dataTransfer.setData(TASK_DRAG_TYPE, node.id);
                e.dataTransfer.effectAllowed = 'move';
              }
            : undefined
        }
      >
        {node.kind === 'task' &&
          timeline &&
          node.startDate &&
          node.endDate && (
            <TimelineBar
              startDate={node.startDate}
              endDate={node.endDate}
              timeline={timeline}
              barClassName={getBarClass(node.status)}
              title={`${node.title}\n${node.startDate} → ${node.endDate}`}
            />
          )}
        {isGroup && timeline && groupSpan && (
          <TimelineBar
            startDate={groupSpan.startDate}
            endDate={groupSpan.endDate}
            timeline={timeline}
            barClassName="bg-foreground/25 ring-1 ring-inset ring-foreground/30"
            title={`${node.title}\n${groupSpan.startDate} → ${groupSpan.endDate}`}
          />
        )}
      </div>
    </div>,
  );

  if (isGroup && !isCollapsed) {
    for (const child of node.children) {
      rows.push(
        ...renderTree({
          node: child,
          depth: depth + 1,
          timeline,
          organizing,
          collapsedIds,
          dragOverGroupId,
          setDragOverGroupId,
          onToggleCollapsed,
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

function TimelineBar({
  startDate,
  endDate,
  timeline,
  barClassName,
  title,
}: {
  startDate: string;
  endDate: string;
  timeline: { rangeStartMs: number; totalDays: number };
  barClassName: string;
  title: string;
}) {
  const startMs = startOfDate(startDate);
  const endMs = startOfDate(endDate);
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
      className={`absolute top-1.5 bottom-1.5 rounded-md ${barClassName}`}
      style={{
        left: `${safeLeft}%`,
        width: `${safeWidth}%`,
      }}
      title={title}
    />
  );
}
