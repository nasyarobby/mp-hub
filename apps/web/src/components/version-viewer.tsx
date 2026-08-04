import type { ProjectVersion, ProjectVersionBundle } from '@mp/shared';
import { PublishedAt } from './published-at.js';
import { MarkdownView } from './markdown-view.js';

type Props = {
  bundle: ProjectVersionBundle;
  canRestore: boolean;
  busy: boolean;
  onClose: () => void;
  onRestoreDraft: () => void;
  onRestoreAndPublish: () => void;
};

export function VersionViewer({
  bundle,
  canRestore,
  busy,
  onClose,
  onRestoreDraft,
  onRestoreAndPublish,
}: Props) {
  const v = bundle.version;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-backdrop p-4 sm:items-center">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl bg-overlay p-4 text-overlay-foreground shadow-overlay">
        <VersionHeader version={v} onClose={onClose} />
        <VersionMarkdown title="project.md" content={bundle.projectMd} />
        <VersionMarkdown title="tasks.md" content={bundle.tasksMd} />
        {canRestore && (
          <VersionRestoreActions
            busy={busy}
            onRestoreDraft={onRestoreDraft}
            onRestoreAndPublish={onRestoreAndPublish}
          />
        )}
      </div>
    </div>
  );
}

function VersionHeader(props: {
  version: ProjectVersion;
  onClose: () => void;
}) {
  const v = props.version;
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div>
        <h3 className="text-lg font-semibold">Version v{v.version}</h3>
        <p className="text-sm text-muted">
          {v.publishedByUsername ?? v.publishedBy.slice(0, 8)}
          {' · '}
          <PublishedAt iso={v.publishedAt} />
          {v.message ? ` — ${v.message}` : ''}
        </p>
      </div>
      <button
        type="button"
        className="rounded-md border border-separator px-2 py-1 text-sm"
        onClick={props.onClose}
      >
        Close
      </button>
    </div>
  );
}

function VersionMarkdown(props: { title: string; content: string }) {
  return (
    <section className="mb-4 grid gap-1">
      <h4 className="text-sm font-medium">{props.title}</h4>
      <div className="max-h-64 overflow-auto rounded-lg border border-separator bg-default p-3">
        <MarkdownView content={props.content} />
      </div>
    </section>
  );
}

function VersionRestoreActions(props: {
  busy: boolean;
  onRestoreDraft: () => void;
  onRestoreAndPublish: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-t border-separator pt-3">
      <button
        type="button"
        disabled={props.busy}
        className="rounded-md border border-separator px-3 py-2 text-sm disabled:opacity-50"
        onClick={props.onRestoreDraft}
      >
        Restore to draft
      </button>
      <button
        type="button"
        disabled={props.busy}
        className="rounded-md bg-foreground px-3 py-2 text-sm text-background disabled:opacity-50"
        onClick={props.onRestoreAndPublish}
      >
        Restore & publish new version
      </button>
    </div>
  );
}
