import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@heroui/react';
import { api } from '../lib/api.js';
import { MarkdownView } from '../components/markdown-view.js';

type EditorMode = 'edit' | 'preview';

export function ProjectTasksEditPage() {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const form = useProjectTasksEdit(projectId, () =>
    navigate(`/projects/${projectId}`),
  );

  if (form.content === null && !form.error) return <p>Loading tasks.md…</p>;
  if (form.content === null) return <p className="text-danger">{form.error}</p>;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            <Link to={`/projects/${projectId}`} className="underline">
              ← Back to project
            </Link>
          </p>
          <h1 className="text-2xl font-semibold">Edit tasks.md</h1>
          <p className="text-muted">
            Raw markdown for the project task board and timeline.
          </p>
        </div>
        <ModeToggle mode={form.mode} onChange={form.setMode} />
      </header>
      <form
        onSubmit={(e) => void form.save(e)}
        className="grid gap-4"
      >
        {form.mode === 'edit' ? (
          <label className="grid gap-1 text-sm">
            Markdown
            <textarea
              className="min-h-[28rem] w-full rounded-xl border border-separator bg-surface/80 p-4 font-mono text-sm leading-relaxed"
              value={form.content}
              onChange={(e) => form.setContent(e.target.value)}
              spellCheck={false}
            />
          </label>
        ) : (
          <div className="min-h-[28rem] rounded-xl border border-separator bg-surface/80 p-4">
            <MarkdownView content={form.content} />
          </div>
        )}
        {form.error && <p className="text-sm text-danger">{form.error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" isDisabled={form.busy}>
            Save draft
          </Button>
          <Button
            type="button"
            variant="secondary"
            onPress={() => navigate(`/projects/${projectId}`)}
            isDisabled={form.busy}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}

function ModeToggle(props: {
  mode: EditorMode;
  onChange: (mode: EditorMode) => void;
}) {
  return (
    <div className="flex rounded-lg border border-separator text-sm">
      <button
        type="button"
        className={`px-3 py-1.5 ${
          props.mode === 'edit'
            ? 'bg-default font-medium'
            : 'text-muted hover:text-foreground'
        }`}
        onClick={() => props.onChange('edit')}
      >
        Edit
      </button>
      <button
        type="button"
        className={`border-l border-separator px-3 py-1.5 ${
          props.mode === 'preview'
            ? 'bg-default font-medium'
            : 'text-muted hover:text-foreground'
        }`}
        onClick={() => props.onChange('preview')}
      >
        Preview
      </button>
    </div>
  );
}

function useProjectTasksEdit(projectId: string, onSaved: () => void) {
  const [content, setContent] = useState<string | null>(null);
  const [mode, setMode] = useState<EditorMode>('edit');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setContent(null);
    setError(null);
    void api<{ content: string }>(`/api/projects/${projectId}/tasks-document`)
      .then((d) => setContent(d.content))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, [projectId]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (content === null) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/tasks-document`, {
        method: 'PUT',
        body: JSON.stringify({ content }),
      });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
      setBusy(false);
    }
  }

  return { content, setContent, mode, setMode, error, busy, save };
}
