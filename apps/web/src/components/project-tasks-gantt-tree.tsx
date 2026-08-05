import type { DragEvent, ReactElement } from 'react';
import {
  computeGroupDateSpan,
  getBarClass,
  GROUP_DRAG_TYPE,
  LABEL_COL_PX,
  TASK_DRAG_TYPE,
  type MonthSegment,
  type TaskPlanTreeNode,
  type TimelineRange,
} from './project-tasks-gantt-model.js';
import { TimelineBar } from './project-tasks-gantt-chrome.js';
import {
  GanttLabelCell,
  type GanttTreeHandlers,
} from './project-tasks-gantt-label.js';

export type { GanttTreeHandlers };

type TreeProps = GanttTreeHandlers & {
  node: TaskPlanTreeNode;
  depth: number;
  timeline: TimelineRange | null;
  monthSegments: MonthSegment[];
  organizing: boolean;
  collapsedIds: Record<string, boolean>;
  dragOverGroupId: string | null;
  setDragOverGroupId: (id: string | null) => void;
};

export function renderGanttTree(props: TreeProps): ReactElement[] {
  const rows: ReactElement[] = [<GanttTreeRow key={props.node.id} {...props} />];
  if (props.node.kind !== 'group') return rows;
  if (props.collapsedIds[props.node.id]) return rows;
  for (const child of props.node.children) {
    rows.push(...renderGanttTree({ ...props, node: child, depth: props.depth + 1 }));
  }
  return rows;
}

function GanttTreeRow(props: TreeProps) {
  const isGroup = props.node.kind === 'group';
  const isRoot = isGroup && props.node.id === 'root';
  const dropActive =
    props.organizing && isGroup && props.dragOverGroupId === props.node.id;
  const groupSpan =
    props.node.kind === 'group' ? computeGroupDateSpan(props.node) : null;

  return (
    <div
      className={[
        'grid items-center gap-x-3 py-1',
        isGroup ? 'rounded-md' : '',
        dropActive ? 'bg-default/5 ring-1 ring-separator' : '',
        isGroup && !dropActive ? 'bg-default/[0.03]' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ gridTemplateColumns: `${LABEL_COL_PX}px 1fr` }}
      {...groupDropProps(props, isGroup, isRoot)}
    >
      <GanttLabelCell {...props} isGroup={isGroup} isRoot={isRoot} groupSpan={groupSpan} />
      <GanttTimelineCell {...props} isGroup={isGroup} groupSpan={groupSpan} />
    </div>
  );
}

function groupDropProps(
  props: TreeProps,
  isGroup: boolean,
  isRoot: boolean,
): Record<string, unknown> {
  if (!(props.organizing && isGroup)) return {};
  return {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      props.setDragOverGroupId(props.node.id);
      e.dataTransfer.dropEffect = 'move';
    },
    onDragLeave: () => props.setDragOverGroupId(null),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      props.setDragOverGroupId(null);
      const droppedGroupId = e.dataTransfer.getData(GROUP_DRAG_TYPE);
      const droppedTaskId = e.dataTransfer.getData(TASK_DRAG_TYPE);
      if (droppedGroupId) {
        void props.onMoveGroup(droppedGroupId, isRoot ? null : props.node.id);
        return;
      }
      if (droppedTaskId) {
        void props.onMoveTaskToGroup(droppedTaskId, isRoot ? null : props.node.id);
      }
    },
  };
}

function GanttTimelineCell(
  props: TreeProps & {
    isGroup: boolean;
    groupSpan: { startDate: string; endDate: string } | null;
  },
) {
  return (
    <div
      className="relative h-7 overflow-hidden rounded-md bg-default/10"
      draggable={props.organizing && props.node.kind === 'task'}
      onDragStart={
        props.organizing && props.node.kind === 'task'
          ? (e) => {
              e.dataTransfer.setData(TASK_DRAG_TYPE, props.node.id);
              e.dataTransfer.effectAllowed = 'move';
            }
          : undefined
      }
    >
      <MonthGuides segments={props.monthSegments} />
      <TimelineBars {...props} />
    </div>
  );
}

function MonthGuides({ segments }: { segments: MonthSegment[] }) {
  return (
    <>
      {segments.map((seg, index) =>
        index === 0 ? null : (
          <div
            key={`guide-${seg.key}`}
            className="pointer-events-none absolute inset-y-0 w-px bg-separator/70"
            style={{ left: `${seg.leftPct}%` }}
          />
        ),
      )}
    </>
  );
}

function TimelineBars(
  props: TreeProps & {
    isGroup: boolean;
    groupSpan: { startDate: string; endDate: string } | null;
  },
) {
  return (
    <>
      {props.node.kind === 'task' &&
        props.timeline &&
        props.node.startDate &&
        props.node.endDate && (
          <TimelineBar
            startDate={props.node.startDate}
            endDate={props.node.endDate}
            timeline={props.timeline}
            barClassName={getBarClass(props.node.status)}
            title={`${props.node.title}\n${props.node.startDate} → ${props.node.endDate}`}
          />
        )}
      {props.isGroup && props.timeline && props.groupSpan && (
        <TimelineBar
          startDate={props.groupSpan.startDate}
          endDate={props.groupSpan.endDate}
          timeline={props.timeline}
          barClassName="bg-foreground/25 ring-1 ring-inset ring-foreground/30"
          title={`${props.node.title}\n${props.groupSpan.startDate} → ${props.groupSpan.endDate}`}
        />
      )}
    </>
  );
}
