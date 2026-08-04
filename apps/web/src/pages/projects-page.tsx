import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@heroui/react';
import type { ProjectListItem, ProjectTaskCounts } from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { ProjectCreateModal } from '../components/project-create-form.js';

export function ProjectsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<ProjectListItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const canCreate =
    user?.globalRole === 'admin' || user?.globalRole === 'manager';

  async function load() {
    try {
      const data = await api<{ items: ProjectListItem[] }>('/api/projects');
      setItems(data.items);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Projects</h1>
          <p className="text-muted">
            Git-backed plans and tasks for your team.
          </p>
        </div>
        {canCreate && (
          <ProjectCreateModal onCreated={() => void load()} />
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      <ProjectList items={items} />
    </div>
  );
}

function ProjectList({ items }: { items: ProjectListItem[] }) {
  if (items.length === 0) {
    return <p className="text-muted">No projects yet.</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((project) => (
        <li key={project.id}>
          <Link to={`/projects/${project.id}`} className="block h-full">
            <Card className="h-full transition-colors hover:border-border">
              <Card.Header>
                <Card.Title>{project.title}</Card.Title>
                <Card.Description>
                  {project.slug} · {project.status} · v{project.latestVersion}
                </Card.Description>
              </Card.Header>
              <Card.Content>
                <TaskCountsSummary counts={project.taskCounts} />
              </Card.Content>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TaskCountsSummary({ counts }: { counts: ProjectTaskCounts }) {
  return (
    <div className="grid gap-2">
      <div className="text-sm font-medium">
        {counts.total} {counts.total === 1 ? 'task' : 'tasks'}
      </div>
      <div className="flex flex-wrap gap-2">
        {TASK_STATUSES.map((status) => (
          <span
            key={status}
            className="rounded-md bg-default px-2 py-0.5 text-xs text-muted"
          >
            {status}: {counts[status]}
          </span>
        ))}
      </div>
    </div>
  );
}
