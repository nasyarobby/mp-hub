import { useState } from 'react';
import type {
  ProjectVersion,
  ProjectVersionBundle,
  RestoreProjectResult,
} from '@mp/shared';
import { api } from '../lib/api.js';
import { VersionViewer } from './version-viewer.js';
import { VersionList } from './version-list.js';

type Props = {
  projectId: string;
  versions: ProjectVersion[];
  canRestore: boolean;
  onRestored: () => void;
  onError: (message: string | null) => void;
};

export function ProjectTimeline(props: Props) {
  const [bundle, setBundle] = useState<ProjectVersionBundle | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className="grid gap-2">
      <h2 className="text-lg font-medium">Timeline</h2>
      <VersionList
        versions={props.versions}
        onOpen={(version) =>
          void openVersion(props.projectId, version, setBundle, props.onError)
        }
      />
      {bundle && (
        <VersionViewer
          bundle={bundle}
          canRestore={props.canRestore}
          busy={busy}
          onClose={() => setBundle(null)}
          onRestoreDraft={() =>
            void runRestore(props, bundle, false, setBusy, setBundle)
          }
          onRestoreAndPublish={() =>
            void runRestore(props, bundle, true, setBusy, setBundle)
          }
        />
      )}
    </section>
  );
}

async function openVersion(
  projectId: string,
  version: number,
  setBundle: (b: ProjectVersionBundle | null) => void,
  onError: (message: string | null) => void,
) {
  onError(null);
  try {
    const data = await api<ProjectVersionBundle>(
      `/api/projects/${projectId}/versions/${version}`,
    );
    setBundle(data);
  } catch (err) {
    onError(err instanceof Error ? err.message : 'Failed to load version');
  }
}

async function runRestore(
  props: Props,
  bundle: ProjectVersionBundle,
  publish: boolean,
  setBusy: (v: boolean) => void,
  setBundle: (b: ProjectVersionBundle | null) => void,
) {
  setBusy(true);
  props.onError(null);
  try {
    await api<RestoreProjectResult>(`/api/projects/${props.projectId}/restore`, {
      method: 'POST',
      body: JSON.stringify({
        version: bundle.version.version,
        publish,
        message: publish ? `Restore from ${bundle.version.gitTag}` : undefined,
      }),
    });
    setBundle(null);
    props.onRestored();
  } catch (err) {
    props.onError(err instanceof Error ? err.message : 'Restore failed');
  } finally {
    setBusy(false);
  }
}
