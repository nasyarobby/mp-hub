import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { UserGroupIcon } from '@heroicons/react/24/outline';
import type { ProjectMember, Task } from '@mp/shared';
import { api } from '../lib/api.js';
import { countTasksForAssignee } from '../lib/task-board.js';

type Props = {
  projectId: string;
  members: ProjectMember[];
  canManage: boolean;
  /** Bumped when tasks change so assignee counts stay in sync. */
  tasksRevision?: number;
};

export function ProjectMembersSection(props: Props) {
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    let cancelled = false;
    void api<{ items: Task[] }>(`/api/projects/${props.projectId}/tasks`)
      .then((data) => {
        if (!cancelled) setTasks(data.items);
      })
      .catch(() => {
        if (!cancelled) setTasks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [props.projectId, props.members, props.tasksRevision]);

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserGroupIcon className="h-5 w-5" />
          <h2 className="text-lg font-medium">Members</h2>
        </div>
        {props.canManage && (
          <Link
            to={`/projects/${props.projectId}/members/edit`}
            className="inline-flex items-center rounded-lg border border-separator bg-surface px-3 py-2 text-sm hover:border-border"
          >
            Edit members
          </Link>
        )}
      </div>
      {props.members.length === 0 ? (
        <p className="text-sm text-muted">No members on this project.</p>
      ) : (
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {props.members.map((member) => (
            <MemberCard
              key={member.userId}
              member={member}
              taskCount={countTasksForAssignee(tasks, member.userId)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function MemberCard(props: {
  member: ProjectMember;
  taskCount: number;
}) {
  const { member, taskCount } = props;
  const label = member.username ?? member.userId.slice(0, 12);
  const taskLabel = taskCount === 1 ? '1 task' : `${taskCount} tasks`;

  return (
    <li className="rounded-lg border border-separator bg-surface/80 px-3 py-2 text-sm">
      <p className="font-medium">{label}</p>
      <p className="text-muted">
        {member.role} · {taskLabel}
      </p>
    </li>
  );
}
