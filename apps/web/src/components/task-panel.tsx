import { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task, TaskStatus } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import {
  type TaskColumns,
  type TaskFilterId,
} from '../lib/task-board.js';
import { useTaskPanelState } from '../lib/use-task-panel-state.js';
import { TaskEditForm } from './task-edit-form.js';
import { TaskFilters } from './task-filters.js';
import { TaskStatusColumn } from './task-status-column.js';
import { TaskCreateRow } from './task-create-row.js';

type Props = {
  projectId: string;
  members: ProjectMember[];
  /** When true, task edit modal can delete (staff/admin/manager). */
  canDelete?: boolean;
  /** Bumped when project draft data is reloaded (e.g. after restore). */
  dataRevision?: number;
  /** Called after tasks are created, updated, or reordered. */
  onTasksChanged?: () => void;
};

export function TaskPanel({
  projectId,
  members,
  canDelete = false,
  dataRevision = 0,
  onTasksChanged,
}: Props) {
  const state = useTaskPanelState(projectId, dataRevision, onTasksChanged);
  return (
    <TaskPanelView
      {...state}
      members={members}
      projectId={projectId}
      canDelete={canDelete}
    />
  );
}

type ViewProps = {
  title: string;
  setTitle: (v: string) => void;
  error: string | null;
  editing: Task | null;
  setEditing: (t: Task | null) => void;
  visibleGrouped: TaskColumns;
  members: ProjectMember[];
  projectId: string;
  canDelete: boolean;
  draggingId: string | null;
  setDraggingId: (id: string | null) => void;
  filters: TaskFilterId[];
  onAddFilter: (id: TaskFilterId) => void;
  onRemoveFilter: (id: TaskFilterId) => void;
  onCreate: (e: FormEvent) => Promise<void>;
  onDrop: (
    status: TaskStatus,
    taskId: string,
    beforeTaskId: string | null,
  ) => Promise<void>;
  onSaved: () => Promise<void>;
  onDeleted: () => Promise<void>;
};

function TaskPanelView(props: ViewProps) {
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckCircleIcon className="h-5 w-5" />
          <h2 className="text-lg font-medium">Tasks</h2>
        </div>
        <Link
          to={`/projects/${props.projectId}/tasks/edit`}
          className="inline-flex items-center rounded-lg border border-separator bg-surface px-3 py-2 text-sm hover:border-border"
        >
          Edit tasks.md
        </Link>
      </div>
      <TaskCreateRow
        title={props.title}
        setTitle={props.setTitle}
        onCreate={props.onCreate}
      />
      <TaskFilters
        active={props.filters}
        onAdd={props.onAddFilter}
        onRemove={props.onRemoveFilter}
      />
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      {props.editing && (
        <TaskEditForm
          key={props.editing.id}
          projectId={props.projectId}
          task={props.editing}
          members={props.members}
          canDelete={props.canDelete}
          onClose={() => props.setEditing(null)}
          onSaved={props.onSaved}
          onDeleted={props.onDeleted}
        />
      )}
      <TaskBoardGrid {...props} />
    </section>
  );
}

function TaskBoardGrid(props: ViewProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {TASK_STATUSES.map((status) => (
        <TaskStatusColumn
          key={status}
          status={status}
          tasks={props.visibleGrouped[status]}
          members={props.members}
          draggingId={props.draggingId}
          onEdit={props.setEditing}
          onDragStart={props.setDraggingId}
          onDragEnd={() => props.setDraggingId(null)}
          onDrop={(taskId, beforeTaskId) => {
            // Remount on drop can skip dragend; clear dimming here too.
            props.setDraggingId(null);
            void props.onDrop(status, taskId, beforeTaskId);
          }}
        />
      ))}
    </div>
  );
}
