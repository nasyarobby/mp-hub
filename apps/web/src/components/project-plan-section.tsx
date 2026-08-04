import { useState } from 'react';
import { Button } from '@heroui/react';
import { api } from '../lib/api.js';

type Props = {
  projectId: string;
  document: string;
  onDocumentChange: (value: string) => void;
  onPublished: () => void;
  onError: (message: string | null) => void;
};

export function ProjectPlanSection(props: Props) {
  const [message, setMessage] = useState('');
  return (
    <section className="grid gap-3">
      <h2 className="text-lg font-medium">Plan (project.md)</h2>
      <textarea
        className="min-h-48 w-full rounded-xl border border-separator bg-surface/80 p-3 font-mono text-sm"
        value={props.document}
        onChange={(e) => props.onDocumentChange(e.target.value)}
      />
      <PlanActions
        projectId={props.projectId}
        document={props.document}
        message={message}
        setMessage={setMessage}
        onPublished={props.onPublished}
        onError={props.onError}
      />
    </section>
  );
}

function PlanActions(props: {
  projectId: string;
  document: string;
  message: string;
  setMessage: (v: string) => void;
  onPublished: () => void;
  onError: (message: string | null) => void;
}) {
  async function saveDocument() {
    props.onError(null);
    try {
      await api(`/api/projects/${props.projectId}/document`, {
        method: 'PUT',
        body: JSON.stringify({ content: props.document }),
      });
    } catch (err) {
      props.onError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  async function publish() {
    props.onError(null);
    try {
      await api(`/api/projects/${props.projectId}/publish`, {
        method: 'POST',
        body: JSON.stringify({ message: props.message }),
      });
      props.setMessage('');
      props.onPublished();
    } catch (err) {
      props.onError(err instanceof Error ? err.message : 'Publish failed');
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button onPress={() => void saveDocument()}>Save draft</Button>
      <input
        className="rounded-lg border border-separator bg-surface px-3 py-2 text-sm"
        placeholder="Publish message"
        value={props.message}
        onChange={(e) => props.setMessage(e.target.value)}
      />
      <Button variant="primary" onPress={() => void publish()}>
        Publish version
      </Button>
    </div>
  );
}
