import type { ReactNode } from 'react';
import {
  diffDays,
  startOfDate,
  type MonthSegment,
} from './project-tasks-gantt-model.js';

export function TimelineMonthAxis({ segments }: { segments: MonthSegment[] }) {
  return (
    <div className="relative h-6 min-w-0">
      {segments.map((seg, index) => (
        <div
          key={seg.key}
          className={[
            'absolute inset-y-0 overflow-hidden px-1 text-xs leading-6 text-muted',
            index > 0 ? 'border-l border-separator' : '',
          ].join(' ')}
          style={{ left: `${seg.leftPct}%`, width: `${seg.widthPct}%` }}
          title={seg.label}
        >
          <span className="truncate">{seg.label}</span>
        </div>
      ))}
    </div>
  );
}

export function TimelineBar({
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
  const widthDays = Math.max(1, diffDays(startMs, endMs) + 1);
  const leftPct = (startOffsetDays / timeline.totalDays) * 100;
  const widthPct = (widthDays / timeline.totalDays) * 100;
  const safeLeft = Math.min(100, Math.max(0, leftPct));
  const safeWidth = Math.max(2, Math.min(100 - safeLeft, widthPct));

  return (
    <div
      className={`absolute top-1.5 bottom-1.5 rounded-md ${barClassName}`}
      style={{ left: `${safeLeft}%`, width: `${safeWidth}%` }}
      title={title}
    />
  );
}

export function IconButton({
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
