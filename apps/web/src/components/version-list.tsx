import type { ProjectVersion } from '@mp/shared';
import { PublishedAt } from './published-at.js';

type Props = {
  versions: ProjectVersion[];
  onOpen: (version: number) => void;
};

export function VersionList({ versions, onOpen }: Props) {
  return (
    <ul className="grid gap-2">
      {versions.map((v) => (
        <li key={v.id}>
          <button
            type="button"
            onClick={() => onOpen(v.version)}
            className="w-full rounded-lg border border-separator bg-surface/70 px-3 py-2 text-left text-sm hover:border-border"
          >
            <span className="font-medium">v{v.version}</span>
            <span className="text-muted">
              {' · '}
              {publisherLabel(v)}
              {' · '}
              <PublishedAt iso={v.publishedAt} />
            </span>
            {v.message ? (
              <span className="block truncate text-muted">— {v.message}</span>
            ) : null}
          </button>
        </li>
      ))}
      {versions.length === 0 && (
        <li className="text-muted">No published versions yet.</li>
      )}
    </ul>
  );
}

function publisherLabel(v: ProjectVersion): string {
  return v.publishedByUsername ?? v.publishedBy.slice(0, 8);
}
