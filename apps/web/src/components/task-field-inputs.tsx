import { Input } from '@heroui/react';
import type { TaskPriority, TaskStatus } from '@mp/shared';
import { TASK_PRIORITIES, TASK_STATUSES } from '@mp/shared';

type Props = {
  title: string;
  setTitle: (v: string) => void;
  status: TaskStatus;
  setStatus: (v: TaskStatus) => void;
  priority: TaskPriority;
  setPriority: (v: TaskPriority) => void;
  due: string;
  setDue: (v: string) => void;
  groupId: string | null;
  setGroupId: (v: string | null) => void;
  groupOptions: { id: string | null; label: string }[];
  startDate: string;
  setStartDate: (v: string) => void;
  endDate: string;
  setEndDate: (v: string) => void;
};

export function TaskFieldInputs(props: Props) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Title
        <Input
          value={props.title}
          onChange={(e) => props.setTitle(e.target.value)}
          required
        />
      </label>
      <StatusPriorityDue {...props} />
      <GroupAndDates {...props} />
    </>
  );
}

function StatusPriorityDue(props: Props) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Status
        <select
          className="rounded-lg border border-separator bg-surface px-3 py-2"
          value={props.status}
          onChange={(e) => props.setStatus(e.target.value as TaskStatus)}
        >
          {TASK_STATUSES.map((s) => (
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
          value={props.priority}
          onChange={(e) => props.setPriority(e.target.value as TaskPriority)}
        >
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Due
        <Input
          type="date"
          value={props.due}
          onChange={(e) => props.setDue(e.target.value)}
        />
      </label>
    </>
  );
}

function GroupAndDates(props: Props) {
  return (
    <>
      <label className="grid gap-1 text-sm">
        Group
        <select
          className="rounded-lg border border-separator bg-surface px-3 py-2"
          value={props.groupId ?? ''}
          onChange={(e) =>
            props.setGroupId(e.target.value ? e.target.value : null)
          }
        >
          {props.groupOptions.map((opt) => (
            <option
              key={opt.id ?? 'root'}
              value={opt.id ?? ''}
            >
              {opt.label}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Start date
        <Input
          type="date"
          value={props.startDate}
          onChange={(e) => props.setStartDate(e.target.value)}
        />
      </label>
      <label className="grid gap-1 text-sm">
        End date
        <Input
          type="date"
          value={props.endDate}
          onChange={(e) => props.setEndDate(e.target.value)}
        />
      </label>
    </>
  );
}
