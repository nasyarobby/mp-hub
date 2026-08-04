import { FormEvent, useState } from 'react';
import { Button } from '@heroui/react';
import type { ProjectMember, ProjectRole } from '@mp/shared';
import { PROJECT_ROLES } from '@mp/shared';

export type MemberCandidate = {
  id: string;
  username: string;
  email: string;
};

export type MemberDraft = {
  userId: string;
  username: string;
  email?: string;
  role: ProjectRole;
};

type Props = {
  drafts: MemberDraft[];
  candidates: MemberCandidate[];
  initialMembers: MemberDraft[];
  onChange: (drafts: MemberDraft[]) => void;
  error: string | null;
  busy: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
};

export function ProjectMembersEditForm(props: Props) {
  const [addUserId, setAddUserId] = useState('');
  const [addRole, setAddRole] = useState<ProjectRole>('member');

  function removeMember(userId: string) {
    props.onChange(props.drafts.filter((d) => d.userId !== userId));
  }

  function updateRole(userId: string, role: ProjectRole) {
    props.onChange(
      props.drafts.map((d) => (d.userId === userId ? { ...d, role } : d)),
    );
  }

  function addMember() {
    if (!addUserId) return;
    const candidate = props.candidates.find((c) => c.id === addUserId);
    if (!candidate) return;
    if (props.drafts.some((d) => d.userId === addUserId)) return;
    props.onChange([
      ...props.drafts,
      {
        userId: candidate.id,
        username: candidate.username,
        email: candidate.email,
        role: addRole,
      },
    ]);
    setAddUserId('');
    setAddRole('member');
  }

  const availableCandidates = availableToAdd(
    props.candidates,
    props.drafts,
    props.initialMembers,
  );

  return (
    <form onSubmit={props.onSubmit} className="grid gap-4">
      <ul className="grid gap-2">
        {props.drafts.map((draft) => (
          <li
            key={draft.userId}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-separator bg-surface/80 px-3 py-2 text-sm"
          >
            <span className="min-w-0 flex-1 font-medium">{draft.username}</span>
            <select
              className="rounded-lg border border-separator bg-surface px-2 py-1"
              value={draft.role}
              onChange={(e) =>
                updateRole(draft.userId, e.target.value as ProjectRole)
              }
              disabled={props.busy}
            >
              {PROJECT_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onPress={() => removeMember(draft.userId)}
              isDisabled={props.busy}
            >
              Remove
            </Button>
          </li>
        ))}
        {props.drafts.length === 0 && (
          <p className="text-sm text-muted">No members yet. Add someone below.</p>
        )}
      </ul>

      <div className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">
          Add member
          <select
            className="min-w-[12rem] rounded-lg border border-separator bg-surface px-3 py-2"
            value={addUserId}
            onChange={(e) => setAddUserId(e.target.value)}
            disabled={props.busy || availableCandidates.length === 0}
          >
            <option value="">
              {availableCandidates.length === 0
                ? 'No users available'
                : 'Select user…'}
            </option>
            {availableCandidates.map((c) => (
              <option key={c.id} value={c.id}>
                {c.username} ({c.email})
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Role
          <select
            className="rounded-lg border border-separator bg-surface px-3 py-2"
            value={addRole}
            onChange={(e) => setAddRole(e.target.value as ProjectRole)}
            disabled={props.busy}
          >
            {PROJECT_ROLES.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="secondary"
          onPress={addMember}
          isDisabled={props.busy || !addUserId}
        >
          Add
        </Button>
      </div>

      {props.error && <p className="text-sm text-danger">{props.error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" isDisabled={props.busy}>
          Save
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

export function membersToDrafts(members: ProjectMember[]): MemberDraft[] {
  return members.map((m) => ({
    userId: m.userId,
    username: m.username ?? m.userId,
    email: m.email,
    role: m.role,
  }));
}

export function diffMembers(
  initial: MemberDraft[],
  current: MemberDraft[],
): {
  removed: string[];
  added: { userId: string; role: ProjectRole }[];
  roleChanges: { userId: string; role: ProjectRole }[];
} {
  const initialById = new Map(initial.map((m) => [m.userId, m]));
  const currentById = new Map(current.map((m) => [m.userId, m]));

  const removed = initial
    .filter((m) => !currentById.has(m.userId))
    .map((m) => m.userId);

  const added = current
    .filter((m) => !initialById.has(m.userId))
    .map((m) => ({ userId: m.userId, role: m.role }));

  const roleChanges = current
    .filter((m) => {
      const prev = initialById.get(m.userId);
      return prev && prev.role !== m.role;
    })
    .map((m) => ({ userId: m.userId, role: m.role }));

  return { removed, added, roleChanges };
}

function availableToAdd(
  candidates: MemberCandidate[],
  drafts: MemberDraft[],
  initialMembers: MemberDraft[],
): MemberCandidate[] {
  const draftIds = new Set(drafts.map((d) => d.userId));
  const seen = new Set<string>();
  const out: MemberCandidate[] = [];
  const push = (c: MemberCandidate) => {
    if (draftIds.has(c.id) || seen.has(c.id)) return;
    seen.add(c.id);
    out.push(c);
  };

  for (const m of initialMembers) {
    if (draftIds.has(m.userId)) continue;
    push({ id: m.userId, username: m.username, email: m.email ?? '' });
  }
  for (const c of candidates) {
    push(c);
  }
  return out;
}
