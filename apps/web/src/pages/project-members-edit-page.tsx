import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { ProjectMember } from '@mp/shared';
import { api } from '../lib/api.js';
import {
  diffMembers,
  membersToDrafts,
  ProjectMembersEditForm,
  type MemberCandidate,
  type MemberDraft,
} from '../components/project-members-edit-form.js';

export function ProjectMembersEditPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const form = useProjectMembersEdit(projectId, () =>
    navigate(`/projects/${projectId}`),
  );

  if (!form.ready && !form.error) return <p>Loading members…</p>;
  if (!form.ready) return <p className="text-danger">{form.error}</p>;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-muted">
          <Link to={`/projects/${projectId}`} className="underline">
            ← Back to project
          </Link>
        </p>
        <h1 className="text-2xl font-semibold">Edit members</h1>
        <p className="text-muted">
          Project assignees for task assignment.
        </p>
      </header>
      <ProjectMembersEditForm
        drafts={form.drafts}
        candidates={form.candidates}
        initialMembers={form.initial}
        onChange={form.setDrafts}
        error={form.error}
        busy={form.busy}
        onSubmit={form.save}
        onCancel={() => navigate(`/projects/${projectId}`)}
      />
    </div>
  );
}

function useProjectMembersEdit(projectId: string, onSaved: () => void) {
  const [initial, setInitial] = useState<MemberDraft[]>([]);
  const [drafts, setDrafts] = useState<MemberDraft[]>([]);
  const [candidates, setCandidates] = useState<MemberCandidate[]>([]);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setReady(false);
    setError(null);
    void Promise.all([
      api<{ items: ProjectMember[] }>(`/api/projects/${projectId}/members`),
      api<{ items: MemberCandidate[] }>(
        `/api/projects/${projectId}/member-candidates`,
      ),
    ])
      .then(([membersRes, candidatesRes]) => {
        const next = membersToDrafts(membersRes.items);
        setInitial(next);
        setDrafts(next);
        setCandidates(candidatesRes.items);
        setReady(true);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, [projectId]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { removed, added, roleChanges } = diffMembers(initial, drafts);
    try {
      for (const userId of removed) {
        await api(`/api/projects/${projectId}/members/${userId}`, {
          method: 'DELETE',
        });
      }
      for (const { userId, role } of added) {
        await api(`/api/projects/${projectId}/members`, {
          method: 'POST',
          body: JSON.stringify({ userId, role }),
        });
      }
      for (const { userId, role } of roleChanges) {
        await api(`/api/projects/${projectId}/members/${userId}`, {
          method: 'PATCH',
          body: JSON.stringify({ role }),
        });
      }
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
      setBusy(false);
    }
  }

  return {
    ready,
    initial,
    drafts,
    setDrafts,
    candidates,
    error,
    busy,
    save,
  };
}
