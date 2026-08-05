import type { TaskStatus } from '@mp/shared';

export type TaskPlanTreeGroupNode = {
  kind: 'group';
  id: string;
  title: string;
  children: TaskPlanTreeNode[];
};

export type TaskPlanTreeTaskNode = {
  kind: 'task';
  id: string;
  title: string;
  status: TaskStatus;
  startDate: string | null;
  endDate: string | null;
  groupId: string | null;
};

export type TaskPlanTreeNode = TaskPlanTreeGroupNode | TaskPlanTreeTaskNode;

export type TaskPlanResponse = {
  root: TaskPlanTreeGroupNode;
};

export type TimelineRange = {
  rangeStartMs: number;
  rangeEndMs: number;
  totalDays: number;
};

export type MonthSegment = {
  key: string;
  label: string;
  leftPct: number;
  widthPct: number;
};

export const GROUP_DRAG_TYPE = 'application/x-mp-group';
export const TASK_DRAG_TYPE = 'application/x-mp-task';
export const LABEL_COL_PX = 360;
export const DEPTH_INDENT_PX = 22;

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function getBarClass(status: TaskStatus): string {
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

export function startOfDate(dateStr: string): number {
  // `YYYY-MM-DD` is parsed as UTC by JS; consistent enough for date-only bars.
  const t = Date.parse(dateStr);
  return Number.isNaN(t) ? NaN : t;
}

export function diffDays(fromMs: number, toMs: number): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((toMs - fromMs) / msPerDay);
}

/** Month columns covering the timeline range (UTC, matching date-only parsing). */
export function buildMonthSegments(timeline: TimelineRange): MonthSegment[] {
  const { rangeStartMs, rangeEndMs, totalDays } = timeline;
  const start = new Date(rangeStartMs);
  let year = start.getUTCFullYear();
  let month = start.getUTCMonth();
  const segments: MonthSegment[] = [];

  for (let i = 0; i < 240; i++) {
    const monthStartMs = Date.UTC(year, month, 1);
    const nextMonthStartMs = Date.UTC(year, month + 1, 1);
    const segStartMs = Math.max(rangeStartMs, monthStartMs);
    const segEndMs = Math.min(rangeEndMs, nextMonthStartMs - 1);
    if (segStartMs > rangeEndMs) break;

    const startOffsetDays = Math.max(0, diffDays(rangeStartMs, segStartMs));
    const widthDays = Math.max(1, diffDays(segStartMs, segEndMs) + 1);
    segments.push({
      key: `${year}-${month}`,
      label: `${MONTH_SHORT[month]} ${year}`,
      leftPct: (startOffsetDays / totalDays) * 100,
      widthPct: (widthDays / totalDays) * 100,
    });

    if (nextMonthStartMs > rangeEndMs) break;
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  return segments;
}

export function flattenTasks(root: TaskPlanTreeNode): TaskPlanTreeTaskNode[] {
  if (root.kind === 'task') return [root];
  return root.children.flatMap(flattenTasks);
}

/** Earliest start and latest end among all descendant tasks (any depth). */
export function computeGroupDateSpan(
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
