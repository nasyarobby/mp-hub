import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@heroui/react';
import { api } from '../lib/api.js';
import { MarkdownView } from './markdown-view.js';

type Props = {
  projectId: string;
  document: string;
  onPublished: () => void;
  onError: (message: string | null) => void;
};

export function ProjectPlanSection(props: Props) {
  const [message, setMessage] = useState('');

  async function publish() {
    props.onError(null);
    try {
      await api(`/api/projects/${props.projectId}/publish`, {
        method: 'POST',
        body: JSON.stringify({ message }),
      });
      setMessage('');
      props.onPublished();
    } catch (err) {
      props.onError(err instanceof Error ? err.message : 'Publish failed');
    }
  }

  return (
    <section className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium">Plan (project.md)</h2>
        <Link
          to={`/projects/${props.projectId}/edit`}
          className="inline-flex items-center rounded-lg border border-separator bg-surface px-3 py-2 text-sm hover:border-border"
        >
          Edit plan
        </Link>
      </div>
      <div className="rounded-xl border border-separator bg-surface/80 p-4">
        <MarkdownView content={props.document} />
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          className="rounded-lg border border-separator bg-surface px-3 py-2 text-sm"
          placeholder="Publish message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <Button variant="primary" onPress={() => void publish()}>
          Publish version
        </Button>
      </div>
    </section>
  );
}
