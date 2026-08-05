import { useMemo } from 'react';
import { CheckIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import type { ProjectMember } from '@mp/shared';
import { useProjectTasksGantt } from '../lib/use-project-tasks-gantt.js';
import {
  buildMonthSegments,
  flattenTasks,
  LABEL_COL_PX,
  startOfDate,
  diffDays,
  type TimelineRange,
} from './project-tasks-gantt-model.js';
import {
  IconButton,
  TimelineMonthAxis,
} from './project-tasks-gantt-chrome.js';
import { renderGanttTree } from './project-tasks-gantt-tree.js';
import { TaskEditForm } from './task-edit-form.js';

export function ProjectTasksGantt({
  projectId,
  members,
  dataRevision = 0,
  canManage = false,
  onTasksChanged,
}: {
  projectId: string;
  members: ProjectMember[];
  dataRevision?: number;
  canManage?: boolean;
  onTasksChanged?: () => void;
}) {
  const gantt = useProjectTasksGantt(
    projectId,
    dataRevision,
    canManage,
    onTasksChanged,
  );
  const timeline = useGanttTimeline(gantt.plan);
  const monthSegments = useMemo(
    () => (timeline ? buildMonthSegments(timeline) : []),
    [timeline],
  );

  return (
    <section className="grid gap-3">
      <GanttHeader
        planTitle={gantt.plan?.title}
        canManage={canManage}
        organizing={gantt.organizing}
        onToggleOrganize={() => gantt.setOrganizing((v) => !v)}
      />
      <GanttStatus plan={gantt.plan} error={gantt.error} timeline={timeline} />
      {gantt.plan && (
        <GanttGrid
          plan={gantt.plan}
          timeline={timeline}
          monthSegments={monthSegments}
          gantt={gantt}
        />
      )}
      <GanttEditModal
        projectId={projectId}
        members={members}
        gantt={gantt}
      />
    </section>
  );
}

function GanttEditModal(props: {
  projectId: string;
  members: ProjectMember[];
  gantt: ReturnType<typeof useProjectTasksGantt>;
}) {
  const { editingTask } = props.gantt;
  if (!editingTask) return null;
  return (
    <TaskEditForm
      key={editingTask.id}
      projectId={props.projectId}
      task={editingTask}
      members={props.members}
      canDelete
      onClose={() => props.gantt.setEditingTask(null)}
      onSaved={async () => {
        props.gantt.setEditingTask(null);
        await props.gantt.bumpAndRefetch();
      }}
      onDeleted={async () => {
        props.gantt.setEditingTask(null);
        await props.gantt.bumpAndRefetch();
      }}
    />
  );
}

function GanttStatus(props: {
  plan: ReturnType<typeof useProjectTasksGantt>['plan'];
  error: string | null;
  timeline: TimelineRange | null;
}) {
  if (props.error) return <p className="text-sm text-danger">{props.error}</p>;
  if (!props.plan) return <p className="text-sm text-muted">Loading…</p>;
  if (props.timeline === null) {
    return (
      <p className="text-sm text-muted">
        No tasks with <code>start_date</code> and <code>end_date</code> found.
        Add those fields in <code>tasks.md</code> to see the timeline.
      </p>
    );
  }
  return null;
}

function GanttHeader(props: {
  planTitle?: string;
  canManage: boolean;
  organizing: boolean;
  onToggleOrganize: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-2.5 w-2.5 rounded-full bg-foreground/80" />
        <h2 className="text-lg font-medium">Gantt plan</h2>
      </div>
      <div className="flex items-center gap-2">
        {props.planTitle && (
          <p className="text-sm text-muted">
            Root:{' '}
            <span className="font-medium text-foreground">{props.planTitle}</span>
          </p>
        )}
        {props.canManage && (
          <IconButton
            label={props.organizing ? 'Done organizing' : 'Organize groups'}
            onClick={props.onToggleOrganize}
          >
            {props.organizing ? (
              <CheckIcon className="h-4 w-4" />
            ) : (
              <PencilSquareIcon className="h-4 w-4" />
            )}
          </IconButton>
        )}
      </div>
    </div>
  );
}

function GanttGrid(props: {
  plan: NonNullable<ReturnType<typeof useProjectTasksGantt>['plan']>;
  timeline: TimelineRange | null;
  monthSegments: ReturnType<typeof buildMonthSegments>;
  gantt: ReturnType<typeof useProjectTasksGantt>;
}) {
  const { plan, timeline, monthSegments, gantt } = props;
  return (
    <div className="overflow-auto rounded-xl border border-separator bg-surface">
      <div className="min-w-[860px]">
        <GanttColumnHeader timeline={timeline} monthSegments={monthSegments} />
        <div className="px-3 py-2">
          {renderGanttTree({
            node: plan,
            depth: 0,
            timeline,
            monthSegments,
            organizing: gantt.organizing,
            collapsedIds: gantt.collapsedIds,
            dragOverGroupId: gantt.dragOverGroupId,
            setDragOverGroupId: gantt.setDragOverGroupId,
            onToggleCollapsed: gantt.toggleCollapsed,
            onCreateGroup: gantt.createGroup,
            onRenameGroup: gantt.renameGroup,
            onDeleteGroup: gantt.deleteGroup,
            onMoveGroup: gantt.moveGroup,
            onMoveTaskToGroup: gantt.moveTaskToGroup,
            onEditTask: gantt.openEditTask,
            onDeleteTask: gantt.deleteTask,
          })}
        </div>
      </div>
    </div>
  );
}

function GanttColumnHeader(props: {
  timeline: TimelineRange | null;
  monthSegments: ReturnType<typeof buildMonthSegments>;
}) {
  return (
    <div
      className="grid gap-x-3 gap-y-1 border-b border-separator px-3 py-2 text-sm text-muted"
      style={{ gridTemplateColumns: `${LABEL_COL_PX}px 1fr` }}
    >
      <div>Group / Task</div>
      {props.timeline && props.monthSegments.length > 0 ? (
        <TimelineMonthAxis segments={props.monthSegments} />
      ) : (
        <div>Timeline</div>
      )}
    </div>
  );
}

function useGanttTimeline(
  plan: ReturnType<typeof useProjectTasksGantt>['plan'],
): TimelineRange | null {
  return useMemo(() => {
    if (!plan) return null;
    const tasks = flattenTasks(plan).filter((t) => {
      if (!t.startDate || !t.endDate) return false;
      return (
        Number.isFinite(startOfDate(t.startDate)) &&
        Number.isFinite(startOfDate(t.endDate))
      );
    });
    if (tasks.length === 0) return null;
    const rangeStartMs = Math.min(
      ...tasks.map((t) => startOfDate(t.startDate!)).filter(Number.isFinite),
    );
    const rangeEndMs = Math.max(
      ...tasks.map((t) => startOfDate(t.endDate!)).filter(Number.isFinite),
    );
    if (!Number.isFinite(rangeStartMs) || !Number.isFinite(rangeEndMs)) {
      return null;
    }
    return {
      rangeStartMs,
      rangeEndMs,
      totalDays: Math.max(1, diffDays(rangeStartMs, rangeEndMs) + 1),
    };
  }, [plan]);
}
