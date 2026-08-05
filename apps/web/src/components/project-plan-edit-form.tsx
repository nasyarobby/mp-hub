import { FormEvent } from 'react';
import { Button, Input } from '@heroui/react';
import {
  PROJECT_PRIORITIES,
  PROJECT_STATUSES,
  type ProjectDocument,
  type ProjectPriority,
  type ProjectStatus,
} from '@mp/shared';
import { ProjectPlanStringList } from './project-plan-string-list.js';

type Props = {
  doc: ProjectDocument;
  setDoc: (doc: ProjectDocument) => void;
  error: string | null;
  busy: boolean;
  onSubmit: (e: FormEvent) => Promise<void>;
  onCancel: () => void;
};

export function ProjectPlanEditForm(props: Props) {
  const { doc, setDoc } = props;
  const patch = (partial: Partial<ProjectDocument>) =>
    setDoc({ ...doc, ...partial });

  return (
    <form
      onSubmit={(e) => void props.onSubmit(e)}
      className="grid max-w-2xl gap-4"
    >
      <ReadOnlyMeta doc={doc} />
      <FrontmatterFields doc={doc} patch={patch} />
      <ProjectPlanStringList
        label="Labels"
        items={doc.labels}
        onChange={(labels) => patch({ labels })}
        placeholder="Label"
      />
      <BodyFields doc={doc} patch={patch} />
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" isDisabled={props.busy}>
          Save draft
        </Button>
        <Button
          type="button"
          variant="secondary"
          onPress={props.onCancel}
          isDisabled={props.busy}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

function ReadOnlyMeta({ doc }: { doc: ProjectDocument }) {
  return (
    <dl className="grid gap-2 rounded-xl border border-separator bg-default/40 p-3 text-sm sm:grid-cols-3">
      <div>
        <dt className="text-muted">ID</dt>
        <dd className="break-all font-mono text-xs">{doc.id}</dd>
      </div>
      <div>
        <dt className="text-muted">Schema</dt>
        <dd>{doc.schema}</dd>
      </div>
      <div>
        <dt className="text-muted">Created</dt>
        <dd className="text-xs">{doc.createdAt}</dd>
      </div>
    </dl>
  );
}

function FrontmatterFields(props: {
  doc: ProjectDocument;
  patch: (partial: Partial<ProjectDocument>) => void;
}) {
  const { doc, patch } = props;
  return (
    <>
      <label className="grid gap-1 text-sm">
        Title
        <Input
          value={doc.title}
          onChange={(e) => patch({ title: e.target.value })}
          required
        />
      </label>
      <label className="grid gap-1 text-sm">
        Slug
        <Input
          value={doc.slug}
          onChange={(e) => patch({ slug: e.target.value })}
          required
        />
      </label>
      <StatusPriorityFields doc={doc} patch={patch} />
      <ProjectDateFields doc={doc} patch={patch} />
    </>
  );
}

function ProjectDateFields(props: {
  doc: ProjectDocument;
  patch: (partial: Partial<ProjectDocument>) => void;
}) {
  const { doc, patch } = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Start date
        <Input
          type="date"
          value={doc.startDate ?? ''}
          onChange={(e) =>
            patch({ startDate: e.target.value ? e.target.value : null })
          }
        />
      </label>
      <label className="grid gap-1 text-sm">
        End date
        <Input
          type="date"
          value={doc.endDate ?? ''}
          onChange={(e) =>
            patch({ endDate: e.target.value ? e.target.value : null })
          }
        />
      </label>
    </div>
  );
}

function StatusPriorityFields(props: {
  doc: ProjectDocument;
  patch: (partial: Partial<ProjectDocument>) => void;
}) {
  const { doc, patch } = props;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">
        Status
        <select
          className="rounded-lg border border-separator bg-surface px-3 py-2"
          value={doc.status}
          onChange={(e) => patch({ status: e.target.value as ProjectStatus })}
        >
          {PROJECT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Priority
        <select
          className="rounded-lg border border-separator bg-surface px-3 py-2"
          value={doc.priority}
          onChange={(e) =>
            patch({ priority: e.target.value as ProjectPriority })
          }
        >
          {PROJECT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function BodyFields(props: {
  doc: ProjectDocument;
  patch: (partial: Partial<ProjectDocument>) => void;
}) {
  const { doc, patch } = props;
  return (
    <>
      <label className="grid gap-1 text-sm">
        Summary
        <textarea
          className="min-h-24 w-full rounded-xl border border-separator bg-surface/80 p-3 text-sm"
          value={doc.summary}
          onChange={(e) => patch({ summary: e.target.value })}
        />
      </label>
      <ProjectPlanStringList
        label="Goals"
        items={doc.goals}
        onChange={(goals) => patch({ goals })}
        placeholder="Goal"
      />
      <label className="grid gap-1 text-sm">
        Plan
        <textarea
          className="min-h-32 w-full rounded-xl border border-separator bg-surface/80 p-3 font-mono text-sm"
          value={doc.plan}
          onChange={(e) => patch({ plan: e.target.value })}
        />
      </label>
      <label className="grid gap-1 text-sm">
        Notes
        <textarea
          className="min-h-24 w-full rounded-xl border border-separator bg-surface/80 p-3 text-sm"
          value={doc.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </label>
    </>
  );
}
