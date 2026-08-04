import type { ProjectMember } from '@mp/shared';

type Props = {
  members: ProjectMember[];
  assigneeIds: string[];
  onChange: (ids: string[]) => void;
};

export function TaskAssigneePicker({ members, assigneeIds, onChange }: Props) {
  function toggleAssignee(userId: string) {
    onChange(
      assigneeIds.includes(userId)
        ? assigneeIds.filter((id) => id !== userId)
        : [...assigneeIds, userId],
    );
  }

  return (
    <fieldset className="grid gap-1 text-sm">
      <legend>Assignees</legend>
      {members.map((m) => (
        <label key={m.userId} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={assigneeIds.includes(m.userId)}
            onChange={() => toggleAssignee(m.userId)}
          />
          {m.username} ({m.role})
        </label>
      ))}
      {members.length === 0 && (
        <p className="text-black/55">No members on this project.</p>
      )}
    </fieldset>
  );
}
