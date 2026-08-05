import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Project, ProjectMember, ProjectVersion } from '@mp/shared';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.js';
import { TaskPanel } from '../components/task-panel.js';
import { ProjectPlanSection } from '../components/project-plan-section.js';
import { ProjectMembersSection } from '../components/project-members-section.js';
import { ProjectTimeline } from '../components/project-timeline.js';
import { ProjectTasksGantt } from '../components/project-tasks-gantt.js';
import { canManageProject } from '../lib/project-access.js';

export function ProjectDetailPage() {
  const { projectId = '' } = useParams();
  const { user } = useAuth();
  const state = useProjectDetail(projectId);
  const [tasksRevision, setTasksRevision] = useState(0);
  const canRestore =
    user?.globalRole === 'admin' ||
    user?.globalRole === 'manager' ||
    state.members.some((m) => m.userId === user?.id && m.role === 'staff');
  const canManage = canManageProject(user, state.members);

  if (!state.project) return <p>{state.error ?? 'Loading project…'}</p>;

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold">{state.project.title}</h1>
        <p className="text-muted">
          {state.project.slug} · {state.project.status} · latest v
          {state.project.latestVersion}
        </p>
      </header>
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      <ProjectPlanSection
        projectId={projectId}
        document={state.document}
        onPublished={() => void state.load()}
        onError={state.setError}
      />
      <ProjectMembersSection
        projectId={projectId}
        members={state.members}
        canManage={canManage}
        tasksRevision={tasksRevision}
      />
      <TaskPanel
        projectId={projectId}
        members={state.members}
        dataRevision={state.dataRevision}
        onTasksChanged={() => setTasksRevision((n) => n + 1)}
      />
      <ProjectTasksGantt
        projectId={projectId}
        dataRevision={tasksRevision}
        canManage={canManage}
      />
      <ProjectTimeline
        projectId={projectId}
        versions={state.versions}
        canRestore={canRestore}
        onRestored={() => state.reloadAfterRestore()}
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
  const [dataRevision, setDataRevision] = useState(0);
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
    setDataRevision((n) => n + 1);
  }

  async function reloadAfterRestore() {
    setError(null);
    try {
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh project');
      throw err;
    }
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
    dataRevision,
    error,
    setError,
    load,
    reloadAfterRestore,
  };
}
