import { FormEvent } from 'react';
import { Button } from '@heroui/react';
import type { ProjectMember, TaskPriority, TaskStatus } from '@mp/shared';
import { TaskAssigneePicker } from './task-assignee-picker.js';
import { TaskFieldInputs } from './task-field-inputs.js';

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
  members: ProjectMember[];
  assigneeIds: string[];
  setAssigneeIds: (ids: string[]) => void;
  error: string | null;
  onClose: () => void;
  onSubmit: (e: FormEvent) => Promise<void>;
};

export function TaskEditFormView(props: Props) {
  return (
    <form
      onSubmit={(e) => void props.onSubmit(e)}
      className="grid gap-3 rounded-xl border border-separator bg-surface p-4"
    >
      <h3 className="font-medium">Edit task</h3>
      <TaskFieldInputs
        title={props.title}
        setTitle={props.setTitle}
        status={props.status}
        setStatus={props.setStatus}
        priority={props.priority}
        setPriority={props.setPriority}
        due={props.due}
        setDue={props.setDue}
        groupId={props.groupId}
        setGroupId={props.setGroupId}
        groupOptions={props.groupOptions}
        startDate={props.startDate}
        setStartDate={props.setStartDate}
        endDate={props.endDate}
        setEndDate={props.setEndDate}
      />
      <TaskAssigneePicker
        members={props.members}
        assigneeIds={props.assigneeIds}
        onChange={props.setAssigneeIds}
      />
      {props.error && <p className="text-sm text-danger">{props.error}</p>}
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          Save
        </Button>
        <Button type="button" variant="secondary" onPress={props.onClose}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
