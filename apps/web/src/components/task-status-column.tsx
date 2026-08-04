import type { ProjectMember, Task, TaskStatus } from '@mp/shared';
import { TASK_DRAG_TYPE, TaskCard } from './task-card.js';

type Props = {
  status: TaskStatus;
  tasks: Task[];
  members: ProjectMember[];
  draggingId: string | null;
  onEdit: (task: Task) => void;
  onDragStart: (taskId: string) => void;
  onDragEnd: () => void;
  onDrop: (taskId: string, beforeTaskId: string | null) => void;
};

export function TaskStatusColumn({
  status,
  tasks,
  members,
  draggingId,
  onEdit,
  onDragStart,
  onDragEnd,
  onDrop,
}: Props) {
  return (
    <div
      className="rounded-xl border border-separator bg-surface/60 p-3"
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData(TASK_DRAG_TYPE);
        if (id) onDrop(id, null);
      }}
    >
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide">
        {status}
      </h3>
      <ul className="grid min-h-16 gap-2">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            members={members}
            dragging={draggingId === task.id}
            onEdit={onEdit}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDropBefore={(id) => onDrop(id, task.id)}
          />
        ))}
        {tasks.length === 0 && (
          <li className="text-xs text-muted">Drop tasks here</li>
        )}
      </ul>
    </div>
  );
}
