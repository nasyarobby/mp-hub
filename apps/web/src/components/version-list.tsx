import type { ProjectVersion } from '@mp/shared';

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
            className="w-full rounded-lg border border-black/10 bg-white/70 px-3 py-2 text-left text-sm hover:border-black/30"
          >
            v{v.version} · {v.gitTag} · {v.publishedAt}
            {v.message ? ` — ${v.message}` : ''}
          </button>
        </li>
      ))}
      {versions.length === 0 && (
        <li className="text-black/55">No published versions yet.</li>
      )}
    </ul>
  );
}
