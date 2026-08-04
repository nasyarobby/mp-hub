import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Project, ProjectMember, ProjectVersion } from '@mp/shared';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { TaskPanel } from '../components/task-panel.js';
import { ProjectPlanSection } from '../components/project-plan-section.js';
import { ProjectTimeline } from '../components/project-timeline.js';

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const { user } = useAuth();
  const state = useProjectDetail(projectId);
  const canRestore =
    user?.globalRole === 'admin' ||
    user?.globalRole === 'manager' ||
    state.members.some((m) => m.userId === user?.id && m.role === 'staff');

  if (!state.project) return <p>{state.error ?? 'Loading project…'}</p>;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold">{state.project.title}</h1>
        <p className="text-black/60">
          {state.project.slug} · {state.project.status} · latest v
          {state.project.latestVersion}
        </p>
      </header>
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
      <ProjectPlanSection
        projectId={projectId}
        document={state.document}
        onDocumentChange={state.setDocument}
        onPublished={() => void state.load()}
        onError={state.setError}
      />
      <TaskPanel projectId={projectId} members={state.members} />
      <ProjectTimeline
        projectId={projectId}
        versions={state.versions}
        canRestore={canRestore}
        onRestored={() => void state.load()}
        onError={state.setError}
      />
    </div>
  );
}

function useProjectDetail(projectId: string) {
  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [document, setDocument] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function load() {
    const [p, m, v, d] = await Promise.all([
      api<Project>(`/api/projects/${projectId}`),
      api<{ items: ProjectMember[] }>(`/api/projects/${projectId}/members`),
      api<{ items: ProjectVersion[] }>(`/api/projects/${projectId}/versions`),
      api<{ content: string }>(`/api/projects/${projectId}/document`),
    ]);
    setProject(p);
    setMembers(m.items);
    setVersions(v.items);
    setDocument(d.content);
  }

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load'),
    );
  }, [projectId]);

  return {
    project,
    members,
    versions,
    document,
    setDocument,
    error,
    setError,
    load,
  };
}
