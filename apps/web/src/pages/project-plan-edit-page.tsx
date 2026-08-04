import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  parseProjectMarkdown,
  serializeProjectMarkdown,
  type ProjectDocument,
} from '@mp/shared';
import { api } from '../lib/api.js';
import { ProjectPlanEditForm } from '../components/project-plan-edit-form.js';

export function ProjectPlanEditPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const form = useProjectPlanEdit(projectId, () =>
    navigate(`/projects/${projectId}`),
  );

  if (!form.doc && !form.error) return <p>Loading plan…</p>;
  if (!form.doc) return <p className="text-danger">{form.error}</p>;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm text-muted">
          <Link to={`/projects/${projectId}`} className="underline">
            ← Back to project
          </Link>
        </p>
        <h1 className="text-2xl font-semibold">Edit plan</h1>
        <p className="text-muted">
          Structured fields for project.md (schema {form.doc.schema})
        </p>
      </header>
      <ProjectPlanEditForm
        doc={form.doc}
        setDoc={form.setDoc}
        error={form.error}
        busy={form.busy}
        onSubmit={form.save}
        onCancel={() => navigate(`/projects/${projectId}`)}
      />
    </div>
  );
}

function useProjectPlanEdit(projectId: string, onSaved: () => void) {
  const [doc, setDoc] = useState<ProjectDocument | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void api<{ content: string }>(`/api/projects/${projectId}/document`)
      .then((d) => setDoc(parseProjectMarkdown(d.content)))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, [projectId]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!doc) return;
    setBusy(true);
    setError(null);
    try {
      const content = serializeProjectMarkdown({
        ...doc,
        updatedAt: new Date().toISOString(),
      });
      await api(`/api/projects/${projectId}/document`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
      setBusy(false);
    }
  }

  return { doc, setDoc, error, busy, save };
}
