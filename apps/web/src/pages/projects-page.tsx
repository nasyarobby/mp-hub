import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Project } from '@mp/shared';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { ProjectCreateForm } from '../components/project-create-form.js';

export function ProjectsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<Project[]>([]);
  const [error, setError] = useState<string | null>(null);
  const canCreate =
    user?.globalRole === 'admin' || user?.globalRole === 'manager';

  async function load() {
    try {
      const data = await api<{ items: Project[] }>('/api/projects');
      setItems(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Projects</h1>
        <p className="text-black/60">Git-backed plans and tasks for your team.</p>
      </div>
      {canCreate && (
        <ProjectCreateForm onCreated={() => void load()} onError={setError} />
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
      <ProjectList items={items} />
    </div>
  );
}

function ProjectList({ items }: { items: Project[] }) {
  return (
    <ul className="grid gap-3">
      {items.map((project) => (
        <li key={project.id}>
          <Link
            to={`/projects/${project.id}`}
            className="block rounded-xl border border-black/10 bg-white/80 px-4 py-3 hover:border-black/30"
          >
            <div className="font-medium">{project.title}</div>
            <div className="text-sm text-black/55">
              {project.slug} · {project.status} · v{project.latestVersion}
            </div>
          </Link>
        </li>
      ))}
      {items.length === 0 && <li className="text-black/55">No projects yet.</li>}
    </ul>
  );
}
