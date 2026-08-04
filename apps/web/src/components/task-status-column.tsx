import { UserGroupIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task, TaskStatus } from '@mp/shared';

type Props = {
  status: TaskStatus;
  tasks: Task[];
  members: ProjectMember[];
  onEdit: (task: Task) => void;
};

export function TaskStatusColumn({ status, tasks, members, onEdit }: Props) {
  return (
    <div className="rounded-xl border border-black/10 bg-white/60 p-3">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide">
        {status}
      </h3>
      <ul className="grid gap-2">
        {tasks.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              onClick={() => onEdit(task)}
              className="w-full rounded-lg border border-black/10 bg-white px-3 py-2 text-left text-sm hover:border-black/30"
            >
              <div className="font-medium">{task.title}</div>
              <div className="mt-1 flex items-center gap-1 text-xs text-black/55">
                <UserGroupIcon className="h-3.5 w-3.5" />
                {formatAssignees(task.assigneeIds, members)}
              </div>
            </button>
          </li>
        ))}
        {tasks.length === 0 && <li className="text-xs text-black/45">Empty</li>}
      </ul>
    </div>
  );
}

function formatAssignees(ids: string[], members: ProjectMember[]): string {
  if (ids.length === 0) return 'Unassigned';
  return ids
    .map((id) => members.find((m) => m.userId === id)?.username ?? id.slice(0, 8))
    .join(', ');
}
