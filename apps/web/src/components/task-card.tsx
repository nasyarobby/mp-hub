import { Bars3Icon, UserGroupIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task } from '@mp/shared';

export const TASK_DRAG_TYPE = 'application/x-mp-task-id';

type Props = {
  task: Task;
  members: ProjectMember[];
  dragging: boolean;
  onEdit: (task: Task) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDropBefore: (taskId: string) => void;
};

export function TaskCard(props: Props) {
  const { task, dragging } = props;
  return (
    <li
      className={dragging ? 'opacity-50' : undefined}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = e.dataTransfer.getData(TASK_DRAG_TYPE);
        if (id && id !== task.id) props.onDropBefore(id);
      }}
    >
      <div
        data-task-card
        className="flex items-stretch overflow-hidden rounded-lg border border-separator bg-surface hover:border-border"
      >
        <TaskDragHandle
          title={task.title}
          onDragStart={props.onDragStart}
          onDragEnd={props.onDragEnd}
          taskId={task.id}
        />
        <TaskCardBody
          task={task}
          members={props.members}
          onEdit={props.onEdit}
        />
      </div>
    </li>
  );
}

function TaskDragHandle(props: {
  taskId: string;
  title: string;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
}) {
  return (
    <button
      type="button"
      draggable
      aria-label={`Drag ${props.title}`}
      className="flex cursor-grab items-center px-2 text-muted active:cursor-grabbing"
      onDragStart={(e) => {
        e.dataTransfer.setData(TASK_DRAG_TYPE, props.taskId);
        e.dataTransfer.effectAllowed = 'move';
        const card = e.currentTarget.closest('[data-task-card]');
        if (card instanceof HTMLElement) {
          const rect = card.getBoundingClientRect();
          e.dataTransfer.setDragImage(
            card,
            e.clientX - rect.left,
            e.clientY - rect.top,
          );
        }
        props.onDragStart(props.taskId);
      }}
      onDragEnd={props.onDragEnd}
    >
      <Bars3Icon className="h-4 w-4" />
    </button>
  );
}

function TaskCardBody(props: {
  task: Task;
  members: ProjectMember[];
  onEdit: (task: Task) => void;
}) {
  return (
    // Native <button> text is omitted from HTML5 drag previews in Chromium.
    <div
      role="button"
      tabIndex={0}
      onClick={() => props.onEdit(props.task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          props.onEdit(props.task);
        }
      }}
      className="min-w-0 flex-1 cursor-pointer px-3 py-2 text-left text-sm"
    >
      <div className="font-medium">{props.task.title}</div>
      <div className="mt-1 flex items-center gap-1 text-xs text-muted">
        <UserGroupIcon className="h-3.5 w-3.5" />
        {formatAssignees(props.task.assigneeIds, props.members)}
      </div>
    </div>
  );
}

function formatAssignees(ids: string[], members: ProjectMember[]): string {
  if (ids.length === 0) return 'Unassigned';
  return ids
    .map((id) => members.find((m) => m.userId === id)?.username ?? id.slice(0, 8))
    .join(', ');
}
