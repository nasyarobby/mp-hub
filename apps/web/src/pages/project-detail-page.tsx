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
  const [boardSync, setBoardSync] = useState(0);
  const canRestore =
    user?.globalRole === 'admin' ||
    user?.globalRole === 'manager' ||
    state.members.some((m) => m.userId === user?.id && m.role === 'staff');
  const canManage = canManageProject(user, state.members);

  if (!state.project) return <p>{state.error ?? 'Loading project…'}</p>;

  return (
    <ProjectDetailView
      projectId={projectId}
      project={state.project}
      error={state.error}
      document={state.document}
      members={state.members}
      versions={state.versions}
      canManage={canManage}
      canRestore={canRestore}
      canDelete={canManage}
      boardRevision={state.dataRevision + boardSync}
      ganttRevision={state.dataRevision + tasksRevision}
      tasksRevision={tasksRevision}
      onPublish={() => void state.load()}
      onBoardChanged={() => setTasksRevision((n) => n + 1)}
      onGanttChanged={() => setBoardSync((n) => n + 1)}
      onRestored={() => state.reloadAfterRestore()}
      onError={state.setError}
    />
  );
}

type DetailViewProps = {
  projectId: string;
  project: Project;
  error: string | null;
  document: string;
  members: ProjectMember[];
  versions: ProjectVersion[];
  canManage: boolean;
  canRestore: boolean;
  canDelete: boolean;
  boardRevision: number;
  ganttRevision: number;
  tasksRevision: number;
  onPublish: () => void;
  onBoardChanged: () => void;
  onGanttChanged: () => void;
  onRestored: () => Promise<void>;
  onError: (error: string | null) => void;
};

function ProjectDetailView(props: DetailViewProps) {
  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-2xl font-semibold">{props.project.title}</h1>
        <p className="text-muted">
          {props.project.slug} · {props.project.status} · latest v
          {props.project.latestVersion}
        </p>
      </header>
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      <ProjectPlanSection
        projectId={props.projectId}
        document={props.document}
        onPublished={props.onPublish}
        onError={props.onError}
      />
      <ProjectMembersSection
        projectId={props.projectId}
        members={props.members}
        canManage={props.canManage}
        tasksRevision={props.tasksRevision}
      />
      <TaskPanel
        projectId={props.projectId}
        members={props.members}
        canDelete={props.canDelete}
        dataRevision={props.boardRevision}
        onTasksChanged={props.onBoardChanged}
      />
      <ProjectTasksGantt
        projectId={props.projectId}
        members={props.members}
        dataRevision={props.ganttRevision}
        canManage={props.canManage}
        onTasksChanged={props.onGanttChanged}
      />
      <ProjectTimeline
        projectId={props.projectId}
        versions={props.versions}
        canRestore={props.canRestore}
        onRestored={props.onRestored}
        onError={props.onError}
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
